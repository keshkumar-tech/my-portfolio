import random
import zipfile
import os
from io import BytesIO
from django.contrib.auth.models import User
from django.contrib.auth import authenticate
from django.core.mail import send_mail
from django.core.files.base import ContentFile
from django.conf import settings
from django.db.models import Count
from django.utils import timezone
from datetime import timedelta
from rest_framework import viewsets, status, permissions
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.decorators import api_view, permission_classes, action
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework.permissions import IsAuthenticated, AllowAny

from .models import (
    Profile, Project, ProjectFolder, ProjectFile, Certificate, Resume,
    NoteFolder, Note, SocialLink, Experience, Education, Skill, SiteContent, OTP,
    ActivityLog, PersonalDocument, FAQ, ContactMessage
)
from .ai_knowledge import (
    CONTACT_EMAIL,
    CONTACT_PHONE,
    build_knowledge,
    build_system_prompt,
)
from .serializers import (
    ProfileSerializer, ProjectSerializer, ProjectDetailSerializer, ProjectFolderSerializer,
    ProjectFileSerializer, CertificateSerializer, ResumeSerializer, NoteFolderSerializer,
    NoteSerializer, SocialLinkSerializer, ExperienceSerializer, EducationSerializer,
    SkillSerializer, SiteContentSerializer,
    PersonalDocumentSerializer, FAQSerializer, ContactMessageSerializer
)


# ---------- AUTH ----------

@api_view(['POST'])
@permission_classes([AllowAny])
def login_view(request):
    email = request.data.get('email')
    password = request.data.get('password')
    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        return Response({'detail': 'Invalid credentials'}, status=400)
    user = authenticate(username=user.username, password=password)
    if not user:
        return Response({'detail': 'Invalid credentials'}, status=400)
    refresh = RefreshToken.for_user(user)
    profile, _ = Profile.objects.get_or_create(user=user)
    return Response({
        'access': str(refresh.access_token),
        'refresh': str(refresh),
        'user': {'id': user.id, 'email': user.email, 'username': user.username, 'role': profile.role},
    })


def _is_devanagari(text):
    """True when the visitor wrote in Hindi (Devanagari) script."""
    import re
    return bool(re.search(r'[\u0900-\u097F]', text or ''))


def _looks_like_hinglish(text):
    """True when the visitor wrote Hindi words in Roman script.

    Hinglish has no script marker, so this matches the everyday Hindi words
    people actually type ('aap', 'kya', 'hai', 'kaise'...). It is deliberately
    conservative - a false negative just means the model's own language rule
    decides, which is the previous behaviour.
    """
    import re
    words = set(re.findall(r"[a-z]+", (text or '').lower()))
    hinglish = {
        'aap', 'aapka', 'aapki', 'aapke', 'tum', 'tumhara', 'kya', 'kaun',
        'kaunse', 'kaunsi', 'kaunsa', 'hai', 'hain', 'ho', 'hoga', 'karo',
        'karte', 'karta', 'karti', 'kaise', 'kaisa', 'kaisi', 'kahan', 'kaha',
        'kitna', 'kitne', 'kitni', 'batao', 'bata', 'bataiye', 'chahiye',
        'nahi', 'nahin', 'mera', 'meri', 'mere', 'hum', 'aapko', 'tumhe',
        'kab', 'kyun', 'kyu', 'acha', 'accha', 'theek', 'thik', 'bhai',
    }
    return len(words & hinglish) >= 1


# Personal attributes that are NOT in the knowledge base. A visitor asking
# about any of these must get the honest "I don't have that detail" answer with
# the real contact info - never a fabricated fact, and never a deflection about
# the AI itself ("I'm an AI, I don't eat"). Small models handle these badly, so
# the guarantee is enforced here rather than trusted to the prompt.
_PERSONAL_ATTRIBUTE_WORDS = (
    'favourite food', 'favorite food', 'favourite colour', 'favorite color',
    'favourite color', 'favorite colour', 'favourite movie', 'favorite movie',
    'favourite song', 'favorite song', 'favourite place', 'favorite place',
    'favourite', 'favorite', 'pasandida', 'pasandeeda', 'पसंदीदा',
    'salary', 'ctc', 'expected pay', 'expected salary', 'package', 'वेतन',
    'how old are you', 'your age', 'your birthday', 'date of birth', 'birthday',
    'umar', 'उम्र', 'जन्मदिन', 'age kya',
    'married', 'marriage', 'wife', 'husband', 'kids', 'children', 'shaadi',
    'शादी', 'शादीशुदा', 'बच्चे',
    'your hobby', 'your hobbies', 'hobby', 'hobbies', 'shauk',
    'your address', 'home address', 'where do you live', 'ghar kahan',
    'religion', 'caste', 'gotra',
)

# Phrases that mean the assistant is dodging the question by talking about
# itself instead of answering about Kesh.
_SELF_DEFLECTIONS = (
    "i'm an ai", 'i am an ai', "i'm kesh's ai", "i am kesh's ai",
    "i'm an assistant", 'i am an assistant', 'as an ai', 'i am an ai assistant',
    "i'm a chatbot", 'i am a chatbot', 'main ek ai', 'मैं एक ai', 'मैं एक एआई',
    'ai assistant hoon', 'ai असिस्टेंट', 'ai सहायक',
)


def _is_personal_attribute_question(text):
    """True when the visitor is asking about a personal fact we do not store."""
    low = (text or '').lower()
    return any(word in low for word in _PERSONAL_ATTRIBUTE_WORDS)


def _deflects_to_self(reply):
    """True when the reply dodges by describing the AI instead of Kesh."""
    low = (reply or '').lower()
    return any(phrase in low for phrase in _SELF_DEFLECTIONS)


def _has_contact(reply):
    """True when the reply already carries the owner's phone or email."""
    low = reply or ''
    return CONTACT_PHONE.replace(' ', '') in low.replace(' ', '') or CONTACT_EMAIL in low


def _enforce_personal_fallback(reply, user_message):
    """Guarantee the honest fallback for personal-attribute questions.

    A correct answer here either already gives contact details, or says plainly
    that the detail is unknown. If the model instead fabricated something or
    deflected to "I'm an AI", this replaces the reply with the safe fallback.
    """
    if not _is_personal_attribute_question(user_message):
        return reply
    if _has_contact(reply) and not _deflects_to_self(reply):
        return reply
    if _is_devanagari(user_message):
        return (
            'मेरे पास यह जानकारी नहीं है - आप केश से सीधे '
            f'{CONTACT_PHONE} पर या {CONTACT_EMAIL} पर संपर्क कर सकते हैं।'
        )
    if _looks_like_hinglish(user_message):
        return (
            'Mere paas yeh detail nahi hai - aap Kesh se seedhe '
            f'{CONTACT_PHONE} ya {CONTACT_EMAIL} par contact kar sakte hain.'
        )
    return (
        "I don't have that detail about Kesh - you can reach him directly on "
        f'{CONTACT_PHONE} or at {CONTACT_EMAIL}.'
    )


def _is_english_only(reply):
    """True when a reply has no Hindi/Hinglish content at all.

    Used only as the trigger for the language guard: a reply with any Devanagari
    is accepted outright, and a reply with recognisable Hindi words in Roman
    script counts as Hinglish and is accepted too. Only a purely-English reply
    to a Hindi/Hinglish question is treated as wrong.
    """
    if _is_devanagari(reply):
        return False
    return not _looks_like_hinglish(reply)


def _retry_in_visitor_language(requests, url, headers, models, user_message, english_reply):
    """Translate an English reply into the visitor's language, keeping the facts.

    A small model will happily copy the big English project block verbatim and
    ignore a polite instruction to switch language. So the retry is a FRESH,
    single-purpose conversation: it is handed the English answer and asked only
    to rewrite it - no knowledge block to copy from, nothing else to do. That
    reliably produces a Hindi/Hinglish answer that carries the same facts.

    Walks the same model chain as the main call, so a single model being
    rate-limited or retired does not silently lose the correction.

    Returns the rewritten reply, or '' when every model failed or came back
    English again (in which case the caller keeps the original reply).
    """
    hindi = _is_devanagari(user_message)
    target = 'Hindi (Devanagari script)' if hindi else 'Hinglish (Hindi words in Roman script)'
    rewrite_prompt = (
        f'Rewrite the following answer in {target}.\n'
        'Rules:\n'
        '- Keep every fact exactly the same - do not add, remove or change any detail.\n'
        '- Translate the sentences and labels. Keep proper nouns (project names, '
        'technology names, company names, links, numbers) in English.\n'
        '- Keep the same numbered-list structure if the answer has one.\n'
        '- Reply with ONLY the rewritten answer, nothing else.\n\n'
        f'ANSWER TO REWRITE:\n{english_reply}'
    )
    for model in models:
        try:
            resp = requests.post(
                url,
                headers=headers,
                json={
                    'model': model,
                    'messages': [{'role': 'user', 'content': rewrite_prompt}],
                    'max_tokens': 400,
                    'temperature': 0.3,
                },
                timeout=40,
            )
            if resp.status_code in (429, 502, 503) or resp.status_code >= 500:
                continue
            resp.raise_for_status()
            choices = resp.json().get('choices') or []
            corrected = (choices[0].get('message', {}).get('content') or '').strip() if choices else ''
            # Only accept the retry if it actually fixed the language.
            if corrected and not _is_english_only(corrected):
                return corrected
        except requests.exceptions.RequestException as e:
            print('--- LANGUAGE RETRY FAILED ---', model, str(e))
    return ''


@api_view(['POST'])
@permission_classes([AllowAny])
def chat_view(request):
    import requests

    user_message = (request.data.get('message') or '').strip()
    history = request.data.get('history') or []
    if not user_message:
        return Response({'detail': 'Message is required'}, status=400)
    if len(user_message) > 1000:
        return Response({'detail': 'Message is too long'}, status=400)

    api_key = getattr(settings, 'OPENROUTER_API_KEY', '')
    if not api_key:
        return Response(
            {'detail': "The AI agent isn't configured yet. Set OPENROUTER_API_KEY in the backend to enable it."},
            status=503,
        )

    # Everything the assistant may state is assembled here - database rows plus
    # the CV facts (education, certifications, achievements) that have no model.
    # The owner-curated FAQs and site blurbs are folded in too, so the assistant
    # answers the exact questions visitors ask, in the owner's own words.
    site_content = [
        (f'{row.page}.{row.key}', row.value)
        for row in SiteContent.objects.all()
        if (row.value or '').strip()
    ]
    knowledge = build_knowledge(
        profile=Profile.objects.select_related('user').first(),
        skills=list(Skill.objects.order_by('order')),
        experience=Experience.objects.order_by('order', '-start_date'),
        projects=Project.objects.order_by('order', '-created_at'),
        certificates=Certificate.objects.order_by('order', '-date'),
        faqs=list(FAQ.objects.filter(is_active=True).order_by('order', 'id')),
        site_content=site_content,
        education=list(Education.objects.order_by('order', '-id')),
    )
    system_prompt = build_system_prompt(knowledge)

    # OpenRouter speaks the OpenAI chat format: the system prompt is just the
    # first message, and roles are 'user' / 'assistant'.
    messages = [{'role': 'system', 'content': system_prompt}]
    messages += [
        {'role': m['role'], 'content': m.get('content')}
        for m in history
        if m.get('role') in ('user', 'assistant') and m.get('content')
    ]
    # The final user turn is sent explicitly rather than read from history, so a
    # stale client can never drop or reorder it.
    messages.append({'role': 'user', 'content': user_message})

    headers = {
        'Authorization': f'Bearer {api_key}',
        'Content-Type': 'application/json',
        # Optional attribution on OpenRouter's dashboard.
        'HTTP-Referer': getattr(settings, 'OPENROUTER_SITE_URL', ''),
        'X-Title': getattr(settings, 'OPENROUTER_SITE_NAME', 'Portfolio AI Assistant'),
    }
    payload_common = {'messages': messages, 'max_tokens': 400, 'temperature': 0.7}

    # If the visitor wrote in Hindi or Hinglish, the reply must not come back as
    # plain English - that was the one recurring wrong answer, and a small model
    # sometimes copies the (English) project list verbatim despite the prompt.
    # We detect it here and retry once with a firm correction, so the language
    # rule holds no matter which model in the chain answers.
    wants_indian_language = _is_devanagari(user_message) or _looks_like_hinglish(user_message)

    # Try each configured model until one answers. Free tiers share an upstream
    # pool and answer 429/503 when busy, so a fallback chain keeps the widget
    # working instead of surfacing an error for a single overloaded provider.
    url = getattr(settings, 'OPENROUTER_URL', 'https://openrouter.ai/api/v1/chat/completions')
    models = getattr(settings, 'OPENROUTER_MODELS', []) or []
    last_error = ''

    for model in models:
        try:
            resp = requests.post(
                url,
                headers=headers,
                json={**payload_common, 'model': model},
                timeout=40,
            )
            if resp.status_code in (429, 502, 503) or resp.status_code >= 500:
                # Transient / rate-limited: remember why (the body carries the
                # reason, e.g. the daily free-tier cap) and try the next model.
                last_error = f'{model} -> {resp.status_code} {resp.text[:300]}'
                print('--- OPENROUTER RATE/ERROR ---', model, resp.status_code, resp.text[:300])
                continue
            resp.raise_for_status()
            data = resp.json()
            choices = data.get('choices') or []
            reply = (choices[0].get('message', {}).get('content') or '').strip() if choices else ''
            if reply:
                # Language guard: a Hindi/Hinglish question answered entirely in
                # English is a wrong answer. Ask the same model once more with an
                # explicit correction before accepting it.
                if wants_indian_language and _is_english_only(reply):
                    corrected = _retry_in_visitor_language(
                        requests, url, headers, models, user_message, reply
                    )
                    if corrected:
                        reply = corrected
                # Personal-attribute guard: never let a fabricated or self-
                # deflecting answer reach the visitor.
                reply = _enforce_personal_fallback(reply, user_message)
                return Response({'reply': reply})
            # Empty completion (some reasoning models do this) - try the next.
            last_error = f'{model} -> empty reply'
        except requests.exceptions.RequestException as e:
            body = e.response.text if getattr(e, 'response', None) is not None else ''
            print('--- OPENROUTER ERROR ---', model, str(e), body, sep='\n')
            last_error = f'{model} -> {e}'

    print('--- OPENROUTER: ALL MODELS FAILED ---', last_error)

    # Distinguish "the daily free-tier cap is spent" from a transient hiccup, so
    # the visitor gets an actionable message instead of a vague one, and is
    # pointed at the contact details rather than left at a dead end.
    if 'free-models-per-day' in last_error or 'per-day' in last_error:
        return Response(
            {
                'detail': (
                    "I've reached my daily AI message limit, so I can't answer "
                    f"right now. Please reach Kesh directly on {CONTACT_PHONE} "
                    f"or {CONTACT_EMAIL}."
                )
            },
            status=429,
        )

    return Response(
        {
            'detail': (
                'The AI agent is busy right now. Please try again in a moment, or '
                f'reach Kesh on {CONTACT_PHONE} or {CONTACT_EMAIL}.'
            )
        },
        status=502,
    )


# ---------- CONTACT ----------

def _send_whatsapp(message):
    """Deliver `message` to the owner's WhatsApp.

    Returns True when a provider accepted it. Two providers are supported so a
    free personal setup works out of the box, while a proper Twilio account can
    be swapped in for production:

      1. CallMeBot - a free personal-number API (needs an apikey obtained by
         messaging their bot once, see settings for instructions).
      2. Twilio WhatsApp - the official route.

    Neither is required: with nothing configured this returns False and the
    caller still stores the message + offers a tap-to-send link, so a contact
    form submission is never silently lost.
    """
    import requests
    number = getattr(settings, 'WHATSAPP_NUMBER', '')
    if not number:
        return False, 'No WhatsApp number configured'
    text = (message or '').strip()
    if not text:
        return False, 'Nothing to send'

    # --- 1. CallMeBot ---
    # Note on the response: CallMeBot replies with HTTP 200 even when it rejects
    # the request, and puts the real outcome in the body. Checking only the
    # status code would report a false success, so the body is inspected too.
    apikey = getattr(settings, 'WHATSAPP_CALLMEBOT_APIKEY', '')
    if apikey:
        try:
            resp = requests.get(
                'https://api.callmebot.com/whatsapp.php',
                params={'phone': '+' + number.lstrip('+'), 'text': text, 'apikey': apikey},
                timeout=20,
            )
            body = (resp.text or '').strip()
            print('--- CALLMEBOT RESPONSE ---', resp.status_code, body[:200])
            if resp.status_code != 200:
                return False, f'CallMeBot HTTP {resp.status_code}: {body[:120]}'
            low = body.lower()
            # Explicit failure markers CallMeBot uses.
            if any(bad in low for bad in ('error', 'invalid', 'not allowed', 'exceeded')):
                return False, f'CallMeBot rejected: {body[:150]}'
            # A successful send echoes the message text back.
            return True, ''
        except requests.exceptions.RequestException as e:
            return False, f'CallMeBot error: {e}'

    # --- 2. Twilio WhatsApp ---
    sid = getattr(settings, 'TWILIO_ACCOUNT_SID', '')
    token = getattr(settings, 'TWILIO_AUTH_TOKEN', '')
    sender = getattr(settings, 'TWILIO_WHATSAPP_FROM', '')
    if sid and token and sender:
        try:
            resp = requests.post(
                f'https://api.twilio.com/2010-04-01/Accounts/{sid}/Messages.json',
                auth=(sid, token),
                data={
                    'From': sender if sender.startswith('whatsapp:') else 'whatsapp:' + sender,
                    'To': 'whatsapp:+' + number.lstrip('+'),
                    'Body': text,
                },
                timeout=20,
            )
            if resp.status_code in (200, 201):
                return True, ''
            return False, f'Twilio {resp.status_code}: {resp.text[:120]}'
        except requests.exceptions.RequestException as e:
            return False, f'Twilio error: {e}'

    return False, 'No WhatsApp provider configured (set WHATSAPP_CALLMEBOT_APIKEY or Twilio creds)'

@api_view(['POST'])
@permission_classes([AllowAny])
def contact_view(request):
    """Public Contact form.

    Saves the message, then mirrors it to the owner's WhatsApp so they are
    notified on their phone immediately. A WhatsApp failure never fails the
    request - the message is already stored, and the response reports
    `whatsapp_sent` so the UI can offer a direct tap-to-send fallback.
    """
    name = (request.data.get('name') or '').strip()
    phone = (request.data.get('phone') or '').strip()
    message = (request.data.get('message') or '').strip()

    if not name or not phone or not message:
        return Response({'detail': 'Name, phone number and message are all required.'}, status=400)
    if len(message) > 4000:
        return Response({'detail': 'That message is too long (4000 characters max).'}, status=400)

    record = ContactMessage.objects.create(name=name, phone=phone, message=message)

    # The visitor's number goes in the text as well, so the owner can reply
    # straight from the WhatsApp notification without opening the dashboard.
    text = (
        f"New portfolio enquiry\n\n"
        f"Name: {name}\n"
        f"Phone: {phone}\n\n"
        f"{message}"
    )
    sent, err = _send_whatsapp(text)
    if sent:
        record.whatsapp_sent = True
        record.save(update_fields=['whatsapp_sent'])
    else:
        record.whatsapp_error = (err or '')[:255]
        record.save(update_fields=['whatsapp_error'])
        # Logged to the server console so a misconfigured provider is visible
        # during development rather than silently swallowed.
        print('--- WHATSAPP NOT SENT ---', err)

    number = getattr(settings, 'WHATSAPP_NUMBER', '')
    wa_link = ''
    if number:
        from urllib.parse import quote
        wa_link = f"https://wa.me/{number}?text={quote(text)}"

    return Response({
        'detail': 'Thanks! Your message has been received.',
        'whatsapp_sent': sent,
        'whatsapp_link': wa_link,
    }, status=201)

@api_view(['POST'])
@permission_classes([AllowAny])
def forgot_password_request(request):
    email = request.data.get('email')
    if not User.objects.filter(email=email).exists():
        return Response({'detail': 'No account with this email'}, status=404)
    code = f"{random.randint(100000, 999999)}"
    OTP.objects.create(email=email, code=code)
    send_mail(
        'Your Password Reset Code',
        f'Your verification code is: {code} (valid 10 minutes)',
        settings.DEFAULT_FROM_EMAIL,
        [email],
        fail_silently=True,
    )
    return Response({'detail': 'Verification code sent to email'})


@api_view(['POST'])
@permission_classes([AllowAny])
def forgot_password_reset(request):
    email = request.data.get('email')
    code = request.data.get('code')
    new_password = request.data.get('new_password')
    otp = OTP.objects.filter(email=email, code=code, used=False).order_by('-created_at').first()
    if not otp:
        return Response({'detail': 'Invalid code'}, status=400)
    if timezone.now() - otp.created_at > timedelta(minutes=10):
        return Response({'detail': 'Code expired'}, status=400)
    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        return Response({'detail': 'No such user'}, status=404)
    user.set_password(new_password)
    user.save()
    otp.used = True
    otp.save()
    return Response({'detail': 'Password reset successful'})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def me_view(request):
    profile, _ = Profile.objects.get_or_create(user=request.user)
    return Response(ProfileSerializer(profile).data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def change_password_view(request):
    current_password = request.data.get('current_password')
    new_password = request.data.get('new_password')
    if not new_password or len(new_password) < 6:
        return Response({'detail': 'New password must be at least 6 characters'}, status=400)
    if not request.user.check_password(current_password):
        return Response({'detail': 'Current password is incorrect'}, status=400)
    request.user.set_password(new_password)
    request.user.save()
    return Response({'detail': 'Password updated successfully'})



@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def team_view(request):
    """List all admin/viewer accounts, or create a new one. Only admin-role
    users may call this (viewers can't manage access, obviously)."""
    profile = getattr(request.user, 'profile', None)
    if not profile or profile.role != 'admin':
        return Response({'detail': 'Only admins can manage access.'}, status=403)

    if request.method == 'GET':
        profiles = Profile.objects.select_related('user').all()
        return Response([
            {'id': p.id, 'email': p.user.email, 'full_name': p.full_name, 'role': p.role, 'user_id': p.user.id}
            for p in profiles
        ])

    email = request.data.get('email', '').strip().lower()
    password = request.data.get('password', '')
    full_name = request.data.get('full_name', '')
    role = request.data.get('role', 'viewer')
    if role not in ('admin', 'viewer'):
        role = 'viewer'
    if not email or not password:
        return Response({'detail': 'Email and password are required'}, status=400)
    if User.objects.filter(email=email).exists():
        return Response({'detail': 'An account with this email already exists'}, status=400)
    if len(password) < 6:
        return Response({'detail': 'Password must be at least 6 characters'}, status=400)

    username = email.split('@')[0] + '_' + str(random.randint(1000, 9999))
    user = User.objects.create_user(username=username, email=email, password=password)
    new_profile = Profile.objects.create(user=user, full_name=full_name, role=role)
    return Response({'id': new_profile.id, 'email': email, 'full_name': full_name, 'role': role, 'user_id': user.id}, status=201)


@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def team_delete_view(request, user_id):
    profile = getattr(request.user, 'profile', None)
    if not profile or profile.role != 'admin':
        return Response({'detail': 'Only admins can manage access.'}, status=403)
    if request.user.id == user_id:
        return Response({'detail': "You can't remove your own account."}, status=400)
    try:
        target = User.objects.get(id=user_id)
    except User.DoesNotExist:
        return Response({'detail': 'User not found'}, status=404)
    target.delete()
    return Response({'detail': 'Account removed'})

# ---------- VIEWSETS ----------





class IsAdminRole(permissions.BasePermission):
    """Allows write access only to authenticated users whose Profile.role == 'admin'.
    Viewer-role users can authenticate and read everything, but never write."""
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        profile = getattr(request.user, 'profile', None)
        return bool(profile and profile.role == 'admin')

class BaseAdminViewSet(viewsets.ModelViewSet):
    """Public read (GET) for everyone. Write (POST/PUT/PATCH/DELETE) requires
    an authenticated user with role='admin' — viewer-role accounts are
    blocked at the API level regardless of what the frontend shows."""
    def get_permissions(self):
        if self.request.method in permissions.SAFE_METHODS:
            return [AllowAny()]
        return [IsAdminRole()]

    # ---- Activity logging ------------------------------------------------
    # Logical name used in the activity feed (e.g. Project -> 'project').
    activity_type = None
    def _activity_actor(self):
        user = getattr(self.request, 'user', None)
        if user and getattr(user, 'is_authenticated', False):
            return user.get_full_name() or user.email or user.username
        return 'System'

    def _log_activity(self, action, instance, changes=None, label=None, detail=None):
        # Best-effort write to the ActivityLog. Never blocks the API response.
        try:
            ActivityLog.objects.create(
                action=action,
                model_name=self.activity_type or instance.__class__.__name__.lower(),
                object_id=str(getattr(instance, 'pk', '') or ''),
                label=(label or _activity_label(instance))[:255],
                detail=(detail or _activity_detail(instance))[:255],
                changes=changes or [],
                actor=self._activity_actor(),
            )
        except Exception:
            pass
    def perform_create(self, serializer):
        instance = serializer.save()
        changes = [
            {'field': _field_label(f.name), 'old': None, 'new': _short_value(v)}
            for f, v in _instance_field_values(instance)
            if _short_value(v) not in ('', '—')
        ]
        self._log_activity('added', instance, changes=changes,
                           detail='Added · ' + _activity_detail(instance))

    def perform_update(self, serializer):
        before = _snapshot(serializer.instance)
        instance = serializer.save()
        after = _snapshot(instance)
        changes = []
        for name, old in before.items():
            new = after.get(name)
            if old != new:
                changes.append({
                    'field': _field_label(name),
                    'old': _short_value(old),
                    'new': _short_value(new),
                })
        detail = ('Edited %d field(s)' % len(changes)) if changes else 'No field changes'
        self._log_activity('updated', instance, changes=changes, detail=detail)

    def perform_destroy(self, instance):
        label = _activity_label(instance)
        detail = _activity_detail(instance)
        pk = getattr(instance, 'pk', '')
        instance.delete()
        try:
            ActivityLog.objects.create(
                action='deleted',
                model_name=self.activity_type or instance.__class__.__name__.lower(),
                object_id=str(pk or ''),
                label=label[:255],
                detail=('Removed · ' + detail)[:255],
                changes=[],
                actor=self._activity_actor(),
            )
        except Exception:
            pass
# ---- Human-friendly activity helpers ------------------------------------

_TRACKED_FIELDS = {'updated_at', 'created_at', 'uploaded_at'}
_FIELD_NAMES = {
    'zip_file': 'ZIP file', 'thumbnail': 'thumbnail', 'is_primary': 'primary',
    'project_type': 'project type',
    'live_url': 'live URL', 'repo_url': 'repo URL', 'tech_stack': 'tech stack',
    'full_name': 'full name', 'is_binary': 'binary', 'uploaded_file': 'file',
    'parent': 'parent folder', 'folder': 'folder', 'is_current': 'current',
}


def _field_label(name):
    spaced = name.replace(chr(95), chr(32))
    return _FIELD_NAMES.get(name, spaced.strip().capitalize())


def _short_value(value):
    if value is None or value == '':
        return '—'
    if hasattr(value, 'name'):  # FileField / ImageField
        raw = os.path.basename(value.name or '')
        return raw or '—'
    if isinstance(value, bool):
        return 'Yes' if value else 'No'
    text = str(value).replace(chr(10), chr(32)).strip()
    return (text[:120] + '…') if len(text) > 120 else text

def _snapshot(instance):
    # Mutable field values of a saved instance (excludes auto timestamps).
    data = {}
    for field in instance._meta.concrete_fields:
        if field.name in _TRACKED_FIELDS or field.primary_key:
            continue
        data[field.name] = getattr(instance, field.name, None)
    return data

def _instance_field_values(instance):
    # Label/value pairs for the fields worth listing when an item is created.
    pairs = []
    for field in instance._meta.concrete_fields:
        if field.name in _TRACKED_FIELDS or field.primary_key:
            continue
        if field.name in ('image', 'file', 'uploaded_file'):
            continue
        pairs.append((field, getattr(instance, field.name, None)))
    return pairs

def _activity_label(instance):
    # Best-effort human title for any model.
    for attr in ('title', 'name', 'filename', 'platform', 'key'):
        val = getattr(instance, attr, None)
        if val:
            return str(val)
    return str(instance)


def _activity_detail(instance):
    # Short context line describing where the item lives.
    cls = instance.__class__.__name__
    if cls == 'ProjectFile':
        project = getattr(instance, 'project', None)
        return f"{_activity_label(instance)} · in {project.title}" if project else _activity_label(instance)
    if cls == 'ProjectFolder':
        project = getattr(instance, 'project', None)
        return f"Folder · {project.title}" if project else 'Project folder'
    if cls == 'Project':
        return f"{instance.get_project_type_display()} · {instance.get_status_display()}"
    if cls == 'NoteFolder':
        parent = getattr(instance, 'parent', None)
        return f"Folder · in {parent.name}" if parent else 'Note folder'
    if cls == 'Note':
        folder = getattr(instance, 'folder', None)
        return f"Note · in {folder.name}" if folder else 'Development note'
    if cls == 'Resume':
        return 'Resume · Primary' if getattr(instance, 'is_primary', False) else 'Resume'
    labels = {
        'Certificate': 'Certificate', 'SocialLink': 'Social link',
        'Experience': 'Experience', 'Education': 'Education', 'Skill': 'Skill',
        'SiteContent': 'Site content', 'Profile': 'Profile',
        'FAQ': 'FAQ', 'ContactMessage': 'Contact message',
    }
    return labels.get(cls, cls)

LANGUAGE_MAP = {
    '.js': 'javascript', '.jsx': 'jsx', '.ts': 'typescript', '.tsx': 'tsx',
    '.py': 'python', '.html': 'markup', '.htm': 'markup', '.css': 'css',
    '.scss': 'scss', '.json': 'json', '.md': 'markdown', '.yml': 'yaml',
    '.yaml': 'yaml', '.xml': 'markup', '.sql': 'sql', '.sh': 'bash',
    '.php': 'php', '.java': 'java', '.c': 'c', '.cpp': 'cpp', '.txt': 'text',
    '.env': 'bash', '.gitignore': 'text', '.svg': 'markup',
}
BINARY_EXTENSIONS = {
    '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.pdf', '.zip',
    '.woff', '.woff2', '.ttf', '.eot', '.mp4', '.mp3', '.exe', '.dll',
    '.so', '.pyc', '.class', '.jar', '.bin', '.db', '.sqlite3',
}


class ProjectViewSet(BaseAdminViewSet):
    queryset = Project.objects.all()
    serializer_class = ProjectSerializer
    activity_type = 'project'

    def get_queryset(self):
        qs = super().get_queryset()
        # ?type=web | app  -> the Web / App tabs on the public site and in admin.
        project_type = self.request.query_params.get('type')
        if project_type in ('web', 'app'):
            qs = qs.filter(project_type=project_type)
        return qs
    def get_serializer_class(self):
        if self.action == 'retrieve':
            return ProjectDetailSerializer
        return ProjectSerializer

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def extract_zip(self, request, pk=None):
        """Extract this project's uploaded zip_file into ProjectFolder/ProjectFile
        records so every file and folder (any extension) shows in the Code Viewer."""
        project = self.get_object()
        if not project.zip_file:
            return Response({'detail': 'No zip file uploaded for this project'}, status=400)

        # Clear previously extracted tree so re-uploading a zip refreshes it
        ProjectFile.objects.filter(project=project).delete()
        ProjectFolder.objects.filter(project=project).delete()

        project.zip_file.open('rb')
        data = project.zip_file.read()
        project.zip_file.close()

        folder_cache = {}  # relative folder path -> ProjectFolder instance

        def get_folder(rel_path):
            """rel_path like 'src/components' -> returns (creating as needed) the leaf ProjectFolder."""
            if not rel_path or rel_path == '.':
                return None
            if rel_path in folder_cache:
                return folder_cache[rel_path]
            parent_path, _, name = rel_path.rpartition('/')
            parent = get_folder(parent_path) if parent_path else None
            folder = ProjectFolder.objects.create(project=project, name=name, parent=parent)
            folder_cache[rel_path] = folder
            return folder

        created_count = 0
        with zipfile.ZipFile(BytesIO(data)) as zf:
            names = [n for n in zf.namelist() if not n.endswith('/')]
            # Strip a common top-level wrapper folder (e.g. "my-project/") if present
            top_levels = set(n.split('/')[0] for n in names if '/' in n)
            prefix = ''
            if len(top_levels) == 1 and all('/' in n for n in names):
                prefix = list(top_levels)[0] + '/'

            for name in names:
                rel = name[len(prefix):] if prefix and name.startswith(prefix) else name
                if not rel or rel.startswith('__MACOSX') or '/.git/' in rel:
                    continue
                folder_path, _, filename = rel.rpartition('/')
                folder = get_folder(folder_path) if folder_path else None
                ext = os.path.splitext(filename)[1].lower()
                raw = zf.read(name)

                pf = ProjectFile(project=project, folder=folder, filename=filename,
                                  language=LANGUAGE_MAP.get(ext, 'text'))

                if ext in BINARY_EXTENSIONS:
                    pf.is_binary = True
                    pf.save()
                    pf.uploaded_file.save(filename, ContentFile(raw), save=True)
                else:
                    try:
                        pf.content = raw.decode('utf-8')
                        pf.is_binary = False
                    except UnicodeDecodeError:
                        pf.is_binary = True
                        pf.save()
                        pf.uploaded_file.save(filename, ContentFile(raw), save=True)
                        created_count += 1
                        continue
                    pf.save()
                created_count += 1

        return Response({'detail': f'Extracted {created_count} files', 'files_count': created_count})


class ProjectFolderViewSet(BaseAdminViewSet):
    queryset = ProjectFolder.objects.all()
    serializer_class = ProjectFolderSerializer
    activity_type = 'folder'

    def get_queryset(self):
        qs = super().get_queryset()
        project_id = self.request.query_params.get('project')
        if project_id:
            qs = qs.filter(project_id=project_id)
        return qs


class ProjectFileViewSet(BaseAdminViewSet):
    queryset = ProjectFile.objects.all()
    serializer_class = ProjectFileSerializer
    activity_type = 'file'

    def get_queryset(self):
        qs = super().get_queryset()
        project_id = self.request.query_params.get('project')
        if project_id:
            qs = qs.filter(project_id=project_id)
        return qs


class FAQViewSet(BaseAdminViewSet):
    queryset = FAQ.objects.all()
    serializer_class = FAQSerializer
    activity_type = 'faq'

    def get_queryset(self):
        qs = super().get_queryset()
        # The public site only wants visible FAQs; admin passes ?all=1 to see
        # (and re-enable) the hidden ones too.
        if not self.request.query_params.get('all'):
            qs = qs.filter(is_active=True)
        return qs
class CertificateViewSet(BaseAdminViewSet):
    queryset = Certificate.objects.all()
    serializer_class = CertificateSerializer
    activity_type = 'certificate'


class ResumeViewSet(BaseAdminViewSet):
    queryset = Resume.objects.all()
    serializer_class = ResumeSerializer
    activity_type = 'resume'

class PersonalDocumentViewSet(BaseAdminViewSet):
    # Admin-only, end to end. Unlike every other resource in this API,
    # personal documents are NOT public-readable: a viewer (or an anonymous
    # visitor) gets 403 for list/retrieve as well as for writes, so the files
    # themselves can never be fetched. The UI shows a friendly message instead.
    queryset = PersonalDocument.objects.all()
    serializer_class = PersonalDocumentSerializer
    activity_type = 'document'

    # Accept multipart uploads AND json. Without the multipart parser a
    # PATCH carrying a replacement image/PDF is rejected with 415, which is
    # what stopped the file (as opposed to the title) from being updated.
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_permissions(self):
        # Same bar for reads and writes — admin role only.
        return [IsAdminRole()]

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx['request'] = self.request
        return ctx
    def perform_create(self, serializer):
        instance = serializer.save()
        self._log_activity('added', instance,
                           detail='Document · ' + (instance.description or 'uploaded'))

    def perform_update(self, serializer):
        instance = serializer.save()
        self._log_activity('updated', instance, detail='Document · edited')


class NoteFolderViewSet(BaseAdminViewSet):
    queryset = NoteFolder.objects.all()
    serializer_class = NoteFolderSerializer
    activity_type = 'note_folder'

    def get_queryset(self):
        # `note_count` replaces the old nested-notes list, which forced a query
        # per folder and serialized every note in the database on each request.
        qs = super().get_queryset().annotate(note_count=Count('notes'))
        parent = self.request.query_params.get('parent')
        if parent == 'null':
            qs = qs.filter(parent__isnull=True)
        elif parent:
            qs = qs.filter(parent_id=parent)
        return qs


class NoteViewSet(BaseAdminViewSet):
    queryset = Note.objects.all()
    serializer_class = NoteSerializer
    activity_type = 'note'

    def get_queryset(self):
        # select_related('folder') avoids a query per note when the tree is built.
        qs = super().get_queryset().select_related('folder')
        folder = self.request.query_params.get('folder')
        if folder == 'null':
            qs = qs.filter(folder__isnull=True)
        elif folder:
            qs = qs.filter(folder_id=folder)
        return qs

    @action(detail=True, methods=['post'], permission_classes=[IsAuthenticated])
    def extract_zip(self, request, pk=None):
        """Extract this note's uploaded ZIP file into a nested folder/note
        tree (any file type, subfolders included), placed under the same
        parent folder this note was uploaded into."""
        note = self.get_object()
        if not note.file or not note.file.name.lower().endswith('.zip'):
            return Response({'detail': 'This note does not have a ZIP file'}, status=400)

        parent_folder = note.folder
        note.file.open('rb')
        data = note.file.read()
        note.file.close()

        folder_cache = {}

        def get_folder(rel_path):
            if not rel_path or rel_path == '.':
                return parent_folder
            if rel_path in folder_cache:
                return folder_cache[rel_path]
            parent_path, _, name = rel_path.rpartition('/')
            parent = get_folder(parent_path) if parent_path else parent_folder
            folder = NoteFolder.objects.create(name=name, parent=parent)
            folder_cache[rel_path] = folder
            return folder

        created_count = 0
        with zipfile.ZipFile(BytesIO(data)) as zf:
            names = [n for n in zf.namelist() if not n.endswith('/')]
            top_levels = set(n.split('/')[0] for n in names if '/' in n)
            prefix = ''
            if len(top_levels) == 1 and all('/' in n for n in names):
                prefix = list(top_levels)[0] + '/'

            for name in names:
                rel = name[len(prefix):] if prefix and name.startswith(prefix) else name
                if not rel or rel.startswith('__MACOSX') or '/.git/' in rel:
                    continue
                folder_path, _, filename = rel.rpartition('/')
                folder = get_folder(folder_path) if folder_path else parent_folder
                raw = zf.read(name)

                new_note = Note(folder=folder, title=filename)
                new_note.save()
                new_note.file.save(filename, ContentFile(raw), save=True)
                created_count += 1

        note.delete()  # remove the original zip entry now that it's extracted
        return Response({'detail': f'Extracted {created_count} files', 'files_count': created_count})


class SocialLinkViewSet(BaseAdminViewSet):
    queryset = SocialLink.objects.all()
    serializer_class = SocialLinkSerializer
    activity_type = 'link'


class ExperienceViewSet(BaseAdminViewSet):
    queryset = Experience.objects.all()
    serializer_class = ExperienceSerializer
    activity_type = 'experience'


class EducationViewSet(BaseAdminViewSet):
    """Public read, admin write. Powers the public Education page and the AI
    assistant's EDUCATION facts (previously hard-coded in ai_knowledge.py)."""
    queryset = Education.objects.all()
    serializer_class = EducationSerializer
    activity_type = 'education'


class SkillViewSet(BaseAdminViewSet):
    queryset = Skill.objects.all()
    serializer_class = SkillSerializer
    activity_type = 'skill'


class SiteContentViewSet(BaseAdminViewSet):
    queryset = SiteContent.objects.all()
    serializer_class = SiteContentSerializer
    activity_type = 'content'

    def get_queryset(self):
        qs = super().get_queryset()
        page = self.request.query_params.get('page')
        if page:
            qs = qs.filter(page=page)
        return qs


class ProfileViewSet(BaseAdminViewSet):
    queryset = Profile.objects.all()
    serializer_class = ProfileSerializer
    activity_type = 'profile'

    def get_queryset(self):
        """Scope the list to the caller's own profile.

        The admin UI calls GET /api/profile/ and reads the first row, so when
        this returned every account the page could bind to a stranger's profile
        (one with no avatar) and appear to have lost the picture the user just
        uploaded. Anonymous visitors - the public site, which has no auth - get
        the owner's profile (the first admin), because that is the one the
        portfolio is meant to display.
        """
        qs = super().get_queryset()
        user = getattr(self.request, 'user', None)
        if user and getattr(user, 'is_authenticated', False):
            own = qs.filter(user=user)
            if own.exists():
                return own
            # Authenticated but profile-less (e.g. a fresh superuser): fall back
            # to the owner's profile rather than 404-ing the whole page.
        return qs.filter(role='admin').order_by('id')


@api_view(['GET'])
@permission_classes([AllowAny])
def dashboard_stats(request):
    # ---- Core counts ----
    total_projects = Project.objects.count()
    active = Project.objects.filter(status='active').count()
    in_progress = Project.objects.filter(status='in_progress').count()
    completed = Project.objects.filter(status='completed').count()
    total_web_projects = Project.objects.filter(project_type='web').count()
    total_app_projects = Project.objects.filter(project_type='app').count()

    total_files = ProjectFile.objects.count()
    total_faqs = FAQ.objects.count()
    faqs_hidden = FAQ.objects.filter(is_active=False).count()
    total_messages = ContactMessage.objects.count()
    total_notes = Note.objects.count()
    total_note_folders = NoteFolder.objects.count()
    total_links = SocialLink.objects.count()
    total_skills = Skill.objects.count()
    total_certificates = Certificate.objects.count()
    total_resumes = Resume.objects.count()
    total_experience = Experience.objects.count()
    total_accounts = Profile.objects.count()
    total_viewers = Profile.objects.filter(role='viewer').count()
    total_admins = Profile.objects.filter(role='admin').count()

    # ---- Projects with no files / no zip (needs attention) ----
    projects_missing_zip = Project.objects.filter(zip_file__isnull=True).count()
    projects_missing_thumb = Project.objects.filter(thumbnail__isnull=True).count()

    # ---- Recent activity feed (real create/update/delete log, newest first) ----
    recent_activity = [
        {
            'type': log.model_name,
            'action': log.action,
            'label': log.label,
            'detail': log.detail,
            'changes': log.changes or [],
            'actor': log.actor,
            'timestamp': timezone.localtime(log.created_at).isoformat(),
            'relative': _humanize_delta(timezone.now() - log.created_at),
        }
        for log in ActivityLog.objects.order_by('-created_at')[:60]
    ]

    # ---- Top projects by file count ----
    top_projects = []
    for p in Project.objects.all():
        top_projects.append({
            'id': p.id,
            'title': p.title,
            'files': p.files.count(),
            'status': p.get_status_display(),
            'project_type': p.get_project_type_display(),
            'has_zip': bool(p.zip_file),
        })
    top_projects.sort(key=lambda x: x['files'], reverse=True)
    top_projects = top_projects[:6]

    # ---- Tech stack frequency ----
    tech_counts = {}
    for p in Project.objects.all():
        for tech in (p.tech_stack or '').split(','):
            tech = tech.strip()
            if tech:
                tech_counts[tech] = tech_counts.get(tech, 0) + 1
    tech_stack = sorted(
        [{'name': k, 'count': v} for k, v in tech_counts.items()],
        key=lambda x: x['count'], reverse=True,
    )[:8]

    # ---- Skills by category ----
    cat_labels = dict(Skill.CATEGORY_CHOICES)
    skill_cats = {}
    for s in Skill.objects.all():
        label = cat_labels.get(s.category, s.category)
        skill_cats[label] = skill_cats.get(label, 0) + 1
    skills_by_category = sorted(
        [{'name': k, 'count': v} for k, v in skill_cats.items()],
        key=lambda x: x['count'], reverse=True,
    )

    return Response({
        # existing keys kept for backward-compat
        'total_projects': total_projects,
        'total_web_projects': total_web_projects,
        'total_app_projects': total_app_projects,
        'active_projects': active,
        'in_progress_projects': in_progress,
        'completed_projects': completed,
        'total_files': total_files,
        'by_status': [
            {'status': 'Active', 'count': active},
            {'status': 'In Progress', 'count': in_progress},
            {'status': 'Completed', 'count': completed},
        ],
        # new rich payload
        'total_notes': total_notes,
        'total_faqs': total_faqs,
        'faqs_hidden': faqs_hidden,
        'total_messages': total_messages,
        'total_note_folders': total_note_folders,
        'total_links': total_links,
        'total_skills': total_skills,
        'total_certificates': total_certificates,
        'total_resumes': total_resumes,
        'total_experience': total_experience,
        'total_accounts': total_accounts,
        'total_viewers': total_viewers,
        'total_admins': total_admins,
        'projects_missing_zip': projects_missing_zip,
        'projects_missing_thumb': projects_missing_thumb,
        'recent_activity': recent_activity,
        'top_projects': top_projects,
        'tech_stack': tech_stack,
        'skills_by_category': skills_by_category,
        'completion_rate': round((completed / total_projects) * 100) if total_projects else 0,
    })


def _humanize_delta(delta):
    # Turn a timedelta into a short human string like '5m ago'.
    seconds = int(delta.total_seconds())
    if seconds < 60:
        return 'just now'
    minutes = seconds // 60
    if minutes < 60:
        return f'{minutes}m ago'
    hours = minutes // 60
    if hours < 24:
        return f'{hours}h ago'
    days = hours // 24
    if days < 30:
        return f'{days}d ago'
    months = days // 30
    if months < 12:
        return f'{months}mo ago'
    return f'{months // 12}y ago'
from django.http import FileResponse, Http404


def media_preview(request, path):
    """Serve an uploaded file so the browser *renders* it inline.

    The default media handler lets Django send `Content-Disposition: attachment`
    for some storage backends, which makes Chrome download the PDF instead of
    displaying it inside the `<iframe>` used by the document viewer. This view
    always responds inline and keeps the correct content type, so PDFs open in
    the browser's built-in viewer and images render directly.
    """
    # Normalise and confine the requested path inside MEDIA_ROOT (no traversal).
    safe_path = os.path.normpath(str(path)).replace('\\', '/').lstrip('/')
    if safe_path.startswith('..'):
        raise Http404('Not found')

    full_path = os.path.join(str(settings.MEDIA_ROOT), safe_path)
    if not os.path.isfile(full_path):
        raise Http404('Not found')

    response = FileResponse(open(full_path, 'rb'))
    response['Content-Disposition'] = f'inline; filename="{os.path.basename(safe_path)}"'
    # The framing headers that make this embeddable are applied by
    # core.middleware.MediaFrameHeadersMiddleware, which runs after Django's
    # XFrameOptionsMiddleware and can therefore override it.
    return response
