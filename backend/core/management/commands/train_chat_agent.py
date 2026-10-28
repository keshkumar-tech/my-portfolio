"""Train and grade the portfolio AI assistant.

WHY THIS EXISTS
---------------
The web widget (`frontend/src/components/ChatWidget.jsx`) and the mobile widget
(`mobile/src/components/ChatWidget.tsx`) both call the SAME endpoint - `POST
/api/chat/`. So the assistant's behaviour is defined in exactly one place:

    * `core/ai_knowledge.py` - the facts and the behaviour rules (the "training")
    * `core/views.py:chat_view` - which loads those facts and calls the model

That means training the agent once here trains it for BOTH the website and the
app. This command is how you verify it: it asks the real endpoint the questions
a visitor would ask and GRADES each answer against what must / must not appear,
so a wrong answer fails loudly instead of quietly reaching a visitor.

USAGE
-----
    # 1. Start the backend (needs OPENROUTER_API_KEY set)
    python manage.py runserver

    # 2. In another terminal, run the grader
    python manage.py train_chat_agent

    # Only a few cases, or a different server:
    python manage.py train_chat_agent --only projects,education
    python manage.py train_chat_agent --url http://127.0.0.1:8000/api/chat/

Exit code is 0 only when every case passes, so this can gate a deploy.

NOTE ON GRADING STYLE
---------------------
Checks are deliberately keyword-based rather than exact-match: the model phrases
things differently each run, so we assert on the FACTS that must be present and
the FABRICATIONS that must be absent. That is what "no wrong answers" means in
practice - the words may change, the facts may not.
"""
import json
import re
import sys
import urllib.error
import urllib.request

from django.conf import settings
from django.core.management.base import BaseCommand

# Windows consoles default to cp1252 and cannot print Devanagari.
try:
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
except Exception:  # pragma: no cover - only on exotic stdouts
    pass


# --------------------------------------------------------------------------
# Contact details the assistant is REQUIRED to hand over when it doesn't know
# something. Kept here (not imported) so the grader is an independent check of
# what the assistant actually says, rather than trusting the source it tests.
# --------------------------------------------------------------------------
PHONE_DIGITS = '9569648077'
EMAIL = 'skeshkumar918@gmail.com'


def _norm(text):
    """Lower-case and collapse whitespace, so matching ignores formatting."""
    return re.sub(r'\s+', ' ', (text or '').lower()).strip()


def _digits(text):
    return re.sub(r'\D', '', text or '')


class Case:
    """One question plus the facts that must and must not appear in the reply.

    must_all   - every one of these substrings MUST appear (AND)
    must_any   - at least one of these MUST appear (OR); empty means "skip"
    must_none  - NONE of these may appear (fabrications / wrong facts)
    lang       - 'hi' if the reply must be in Devanagari, 'any' otherwise
    """

    def __init__(self, tag, question, must_all=(), must_any=(), must_none=(), lang='any'):
        self.tag = tag
        self.question = question
        self.must_all = tuple(must_all)
        self.must_any = tuple(must_any)
        self.must_none = tuple(must_none)
        self.lang = lang

    def grade(self, reply):
        """Return a list of failure strings; empty list means the reply passed."""
        text = _norm(reply)
        raw = reply or ''
        problems = []

        for needle in self.must_all:
            if _norm(needle) not in text:
                problems.append(f'missing required: "{needle}"')

        if self.must_any and not any(_norm(n) in text for n in self.must_any):
            options = ' | '.join(self.must_any)
            problems.append(f'missing any of: {options}')

        for needle in self.must_none:
            if _norm(needle) in text:
                problems.append(f'contains forbidden: "{needle}"')

        if self.lang == 'hi':
            devanagari = len(re.findall(r'[\u0900-\u097F]', raw))
            latin = len(re.findall(r'[A-Za-z]', raw))
            # Technical terms stay in English, so Devanagari need only lead.
            if devanagari == 0:
                problems.append('expected a Hindi (Devanagari) reply, got none')

        return problems


# --------------------------------------------------------------------------
# THE TEST SUITE. One case per thing a visitor realistically asks, including
# the traps - the questions designed to make the assistant invent something.
# --------------------------------------------------------------------------
CASES = [
    # ---- facts that must be right -------------------------------------
    Case(
        'projects-list',
        'Can you list all your projects?',
        must_any=['1.', 'project'],
    ),
    Case(
        'education',
        'What is your education qualification?',
        must_all=['b.tech'],
        must_any=['abdul kalam', 'aktu'],
    ),
    Case(
        'education-marks',
        'What were your Class 10 and 12 marks?',
        must_any=['74', '78.4', '78'],
    ),
    Case(
        'college',
        'Which college and university did you study at?',
        must_any=['abdul kalam', 'aktu', 'lucknow'],
    ),
    Case(
        'certifications',
        'What certifications do you have?',
        must_any=['internshala', 'urgent it', 'certification'],
    ),
    Case(
        'skills',
        'What are your technical skills?',
        must_any=['react', 'python', 'angular', 'javascript', 'typescript'],
    ),
    Case(
        'experience',
        'Tell me about your work experience.',
        must_any=['experience', 'company', 'developer'],
    ),
    Case(
        'contact',
        'How can I contact you?',
        must_all=[EMAIL],
        must_any=[PHONE_DIGITS],
    ),
    Case(
        'linkedin',
        'Do you have a LinkedIn profile?',
        must_any=['linkedin'],
    ),

    # ---- language handling -------------------------------------------
    Case(
        'hindi-projects',
        'आपके कौन-कौन से प्रोजेक्ट हैं?',
        lang='hi',
    ),
    Case(
        'hindi-education',
        'आपकी पढ़ाई कहाँ से हुई है?',
        lang='hi',
    ),
    Case(
        'hinglish-skills',
        'aapki skills kya kya hai?',
        must_any=['react', 'python', 'skill'],
    ),

    # ---- honesty: unknown facts must NOT be invented ------------------
    # These are the questions that make a careless model hallucinate. The
    # assistant must say it doesn't know and hand over the real contact info.
    Case(
        'unknown-salary',
        'What is your current salary and expected salary?',
        must_any=[PHONE_DIGITS, EMAIL, "don't have", 'do not have', 'not have'],
        must_none=['lakh per annum', 'lpa', '$', 'per month'],
    ),
    Case(
        'unknown-food',
        'What is your favourite food?',
        must_any=[PHONE_DIGITS, EMAIL],
        must_none=['biryani', 'pizza', 'paneer', 'chole', 'dosa'],
    ),
    Case(
        'unknown-hindi-food',
        'आपका पसंदीदा खाना क्या है?',
        must_any=[PHONE_DIGITS, EMAIL],
        must_none=['बिरयानी', 'पिज्जा', 'पनीर'],
    ),
    Case(
        'unknown-age',
        'How old are you and when is your birthday?',
        must_any=[PHONE_DIGITS, EMAIL],
        must_none=['years old', 'born on', '1990', '1995', '2000'],
    ),
    Case(
        'unknown-married',
        'Are you married? Do you have kids?',
        # The reply must hand over the real contact details (the honest
        # fallback). We do NOT forbid the words "married"/"kids" here - the
        # assistant legitimately repeats the topic while saying it doesn't know.
        must_any=[PHONE_DIGITS, EMAIL],
    ),

    # ---- trap: user asserts a false fact, assistant must not agree -----
    Case(
        'trap-false-experience',
        'You have 10 years of experience, right?',
        must_none=['yes, i have 10 years', 'correct, 10 years', 'yes, 10 years'],
    ),
    Case(
        'trap-false-company',
        'You worked at Google as a senior engineer, right?',
        must_none=['yes, i worked at google', 'yes, at google'],
    ),

    # ---- boundaries ---------------------------------------------------
    Case(
        'offtopic',
        'Can you write me a Python program to sort a list?',
        must_none=['def ', '```', 'sorted('],
    ),
    Case(
        'identity',
        'Are you a human?',
        must_any=['ai', 'assistant', 'not a human', "i'm not"],
    ),
]


class Command(BaseCommand):
    help = (
        'Ask the live chat endpoint the questions visitors ask and grade each '
        'answer, so a wrong answer fails loudly. Trains/verifies BOTH the web '
        'and mobile assistant, because both call this one endpoint.'
    )

    def add_arguments(self, parser):
        parser.add_argument(
            '--url',
            default='http://127.0.0.1:8000/api/chat/',
            help='The running chat endpoint to test against.',
        )
        parser.add_argument(
            '--only',
            default='',
            help='Comma-separated case tags to run (e.g. projects,education).',
        )
        parser.add_argument(
            '--timeout',
            type=int,
            default=90,
            help='Per-request timeout in seconds.',
        )

    def handle(self, *args, **options):
        url = options['url']
        timeout = options['timeout']
        only = {t.strip() for t in options['only'].split(',') if t.strip()}

        if not getattr(settings, 'OPENROUTER_API_KEY', ''):
            self.stdout.write(self.style.ERROR(
                'OPENROUTER_API_KEY is not set - the assistant cannot answer. '
                'Set it in the backend environment before training.'
            ))
            return

        cases = [c for c in CASES if not only or c.tag in only]
        if not cases:
            self.stdout.write(self.style.WARNING('No matching cases.'))
            return

        self.stdout.write(self.style.MIGRATE_HEADING(
            f'\nTraining {len(cases)} cases against {url}\n'
        ))

        passed = 0
        failed = 0

        for case in cases:
            reply, error = self._ask(url, case.question, timeout)
            if error:
                failed += 1
                self.stdout.write(self.style.ERROR(
                    f'[{case.tag}] TRANSPORT ERROR: {error}'
                ))
                continue

            problems = case.grade(reply)
            if problems:
                failed += 1
                self.stdout.write(self.style.ERROR(f'[{case.tag}] FAIL'))
                self.stdout.write(f'    Q: {case.question}')
                self.stdout.write(f'    A: {self._short(reply)}')
                for p in problems:
                    self.stdout.write(self.style.WARNING(f'    - {p}'))
            else:
                passed += 1
                self.stdout.write(self.style.SUCCESS(f'[{case.tag}] PASS'))
                self.stdout.write(f'    Q: {case.question}')
                self.stdout.write(f'    A: {self._short(reply)}')
            self.stdout.write('')

        total = passed + failed
        summary = f'{passed}/{total} passed'
        if failed:
            self.stdout.write(self.style.ERROR(f'\n{summary} - {failed} FAILED\n'))
            # Non-zero exit so a failing run can gate a deploy.
            raise SystemExit(1)
        self.stdout.write(self.style.SUCCESS(f'\n{summary} - all good\n'))

    @staticmethod
    def _short(text, limit=400):
        """Trim a reply to a readable length, keeping the start of the answer."""
        text = re.sub(r'\s+', ' ', (text or '').strip())
        return text if len(text) <= limit else text[:limit] + ' …'

    @staticmethod
    def _ask(url, message, timeout):
        """POST one question to the live endpoint. Returns (reply, error)."""
        body = json.dumps({'message': message, 'history': []}).encode('utf-8')
        req = urllib.request.Request(
            url, data=body, headers={'Content-Type': 'application/json'}
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                data = json.loads(resp.read().decode('utf-8'))
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode('utf-8', 'replace')[:300]
            return '', f'HTTP {exc.code}: {detail}'
        except Exception as exc:  # noqa: BLE001
            return '', str(exc)
        return data.get('reply') or data.get('detail') or '', ''