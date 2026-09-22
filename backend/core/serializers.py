from rest_framework import serializers
from django.conf import settings
from django.contrib.auth.models import User
from .models import (
    Profile, Project, ProjectFolder, ProjectFile, Certificate, Resume,
    NoteFolder, Note, SocialLink, Experience, Skill, SiteContent,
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
    class Meta:
        model = Note
        fields = '__all__'


class NoteFolderSerializer(serializers.ModelSerializer):
    notes = NoteSerializer(many=True, read_only=True)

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


class SkillSerializer(serializers.ModelSerializer):
    class Meta:
        model = Skill
        fields = '__all__'


class SiteContentSerializer(serializers.ModelSerializer):
    class Meta:
        model = SiteContent
        fields = '__all__'
