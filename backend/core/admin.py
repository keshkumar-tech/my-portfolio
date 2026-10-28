from django.contrib import admin
from .models import (
    Profile, Project, ProjectFolder, ProjectFile, Certificate, Resume,
    NoteFolder, Note, SocialLink, Experience, Education, Skill, SiteContent, OTP,
    FAQ, ContactMessage
)

@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ('title', 'project_type', 'status', 'order')
    list_filter = ('project_type', 'status')
    search_fields = ('title', 'description', 'tech_stack')

admin.site.register(Profile)
admin.site.register(ProjectFolder)
admin.site.register(ProjectFile)
@admin.register(FAQ)
class FAQAdmin(admin.ModelAdmin):
    list_display = ('question', 'order', 'is_active')
    list_filter = ('is_active',)
    search_fields = ('question', 'answer')

@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ('name', 'phone', 'whatsapp_sent', 'created_at')
    list_filter = ('whatsapp_sent',)
    search_fields = ('name', 'phone', 'email', 'message')
    readonly_fields = ('name', 'phone', 'email', 'message', 'whatsapp_sent',
                       'whatsapp_error', 'created_at')

admin.site.register(Certificate)
admin.site.register(Resume)
admin.site.register(NoteFolder)
admin.site.register(Note)
admin.site.register(SocialLink)
admin.site.register(Experience)

@admin.register(Education)
class EducationAdmin(admin.ModelAdmin):
    list_display = ('degree', 'institute', 'start_year', 'end_year', 'score', 'order')
    list_filter = ('level',)
    search_fields = ('degree', 'institute', 'board')

admin.site.register(Skill)
admin.site.register(SiteContent)
admin.site.register(OTP)
