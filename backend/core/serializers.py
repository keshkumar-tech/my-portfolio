from rest_framework import serializers
from django.conf import settings
from django.contrib.auth.models import User
from .models import (
    Profile, Project, ProjectFolder, ProjectFile, Certificate, Resume,
    NoteFolder, Note, SocialLink, Experience, Education, Skill, SiteContent,
    PersonalDocument, FAQ, ContactMessage
)


class ProfileSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source='user.email', read_only=True)

    class Meta:
        model = Profile
        fields = '__all__'


class ProjectFileSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProjectFile
        fields = '__all__'


class ProjectFolderSerializer(serializers.ModelSerializer):
    files = ProjectFileSerializer(many=True, read_only=True)

    class Meta:
        model = ProjectFolder
        fields = '__all__'


class ProjectSerializer(serializers.ModelSerializer):
    class Meta:
        model = Project
        fields = '__all__'


class ProjectDetailSerializer(serializers.ModelSerializer):
    folders = ProjectFolderSerializer(many=True, read_only=True)
    files = ProjectFileSerializer(many=True, read_only=True)

    class Meta:
        model = Project
        fields = '__all__'


class FAQSerializer(serializers.ModelSerializer):
    class Meta:
        model = FAQ
        fields = '__all__'

class ContactMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ['id', 'name', 'phone', 'email', 'message',
                  'whatsapp_sent', 'whatsapp_error', 'created_at']
        read_only_fields = ['whatsapp_sent', 'whatsapp_error', 'created_at']

class CertificateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Certificate
        fields = '__all__'

    def _convert_pdf_to_image(self, validated_data):
        """If the uploaded 'image' file is actually a PDF, render its first
        page to a PNG and swap it in, so certificates always display as images."""
        upload = validated_data.get('image')
        if upload and hasattr(upload, 'name') and upload.name.lower().endswith('.pdf'):
            import pymupdf
            from django.core.files.base import ContentFile
            import os
            data = upload.read()
            doc = pymupdf.open(stream=data, filetype='pdf')
            page = doc[0]
            pix = page.get_pixmap(matrix=pymupdf.Matrix(2, 2))
            png_bytes = pix.tobytes('png')
            doc.close()
            new_name = os.path.splitext(upload.name)[0] + '.png'
            validated_data['image'] = ContentFile(png_bytes, name=new_name)
        return validated_data

    def create(self, validated_data):
        validated_data = self._convert_pdf_to_image(validated_data)
        return super().create(validated_data)

    def update(self, instance, validated_data):
        validated_data = self._convert_pdf_to_image(validated_data)
        return super().update(instance, validated_data)


class ResumeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Resume
        fields = '__all__'

class PersonalDocumentSerializer(serializers.ModelSerializer):
    # Adds two read-only conveniences the UI uses to pick a card layout:
    # `file_url` (absolute URL) and `file_type` ('image' | 'pdf' | 'other').
    file_url = serializers.SerializerMethodField()
    preview_url = serializers.SerializerMethodField()
    file_type = serializers.SerializerMethodField()

    class Meta:
        model = PersonalDocument
        fields = ['id', 'title', 'description', 'file', 'file_url',
                  'preview_url', 'file_type', 'order', 'uploaded_at']
        extra_kwargs = {'file': {'required': True}}

    def get_file_url(self, obj):
        if not obj.file:
            return None
        request = self.context.get('request')
        url = obj.file.url
        return request.build_absolute_uri(url) if request else url
    def get_preview_url(self, obj):
        # URL that serves the file inline for in-browser viewing.
        #
        # The Documents page renders PDFs inside an <iframe>, which only works
        # when the response is sent inline with X-Frame-Options allowing our own
        # origin - see the media_preview view.
        if not obj.file:
            return None
        request = self.context.get('request')
        name = str(obj.file.name).replace('\\', '/')
        # obj.file.name is normally 'documents/xyz.pdf'; strip the media prefix
        # if a custom storage backend already includes it.
        if name.startswith('media/'):
            name = name[len('media/'):]
        url = f'{settings.MEDIA_URL}preview/{name}'
        return request.build_absolute_uri(url) if request else url
    def get_file_type(self, obj):
        name = (obj.file.name or '').lower()
        if name.endswith(('.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.svg', '.avif')):
            return 'image'
        if name.endswith('.pdf'):
            return 'pdf'
        return 'other'


class NoteSerializer(serializers.ModelSerializer):
    # The Development Notes page loads the list only to build a file tree: it
    # needs the title, folder and the `file` URL (the editor fetches the body
    # from that URL on demand - see openFile() in Notes.jsx). Inlining `content`
    # for 40k notes bloated the response to ~4 MB of pure duplication, so it is
    # dropped from `list` only. `retrieve` keeps the full record.
    _LIST_EXCLUDED = ('content',)

    class Meta:
        model = Note
        fields = '__all__'

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        view = self.context.get('view')
        if view is not None and getattr(view, 'action', None) == 'list':
            for field_name in self._LIST_EXCLUDED:
                self.fields.pop(field_name, None)


class NoteFolderSerializer(serializers.ModelSerializer):
    # NOTE: the nested `notes` list was removed on purpose. The Development Notes
    # page fetches folders and notes as two independent lists (`/note-folders/`
    # and `/notes/`) and builds the tree client-side, so embedding every note in
    # every folder only duplicated the payload. With 9k folders and 40k notes it
    # also made `GET /api/note-folders/` effectively hang: Django issued one
    # query per folder (no prefetch) and serialized the whole note set each time.
    # `note_count` gives the UI the same information for free via an annotation.
    note_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = NoteFolder
        fields = '__all__'


class SocialLinkSerializer(serializers.ModelSerializer):
    class Meta:
        model = SocialLink
        fields = '__all__'


class ExperienceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Experience
        fields = '__all__'


class EducationSerializer(serializers.ModelSerializer):
    # `level_display` gives the UI the human label ('Class XII (12th)') without
    # having to duplicate the choice map on the frontend and mobile client.
    level_display = serializers.CharField(source='get_level_display', read_only=True)

    class Meta:
        model = Education
        fields = '__all__'


class SkillSerializer(serializers.ModelSerializer):
    class Meta:
        model = Skill
        fields = '__all__'


class SiteContentSerializer(serializers.ModelSerializer):
    class Meta:
        model = SiteContent
        fields = '__all__'
