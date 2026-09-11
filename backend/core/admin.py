from django.contrib import admin
from .models import (
    Profile, Project, ProjectFolder, ProjectFile, Certificate, Resume,
    NoteFolder, Note, SocialLink, Experience, Skill, SiteContent, OTP
)

admin.site.register(Profile)
admin.site.register(Project)
admin.site.register(ProjectFolder)
admin.site.register(ProjectFile)
admin.site.register(Certificate)
admin.site.register(Resume)
admin.site.register(NoteFolder)
admin.site.register(Note)
admin.site.register(SocialLink)
admin.site.register(Experience)
admin.site.register(Skill)
admin.site.register(SiteContent)
admin.site.register(OTP)
