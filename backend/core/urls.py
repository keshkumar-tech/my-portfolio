from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from . import views

router = DefaultRouter()
router.register('projects', views.ProjectViewSet)
router.register('project-folders', views.ProjectFolderViewSet)
router.register('project-files', views.ProjectFileViewSet)
router.register('certificates', views.CertificateViewSet)
router.register('faqs', views.FAQViewSet, basename='faqs')
router.register('resumes', views.ResumeViewSet)
router.register('documents', views.PersonalDocumentViewSet, basename='documents')
router.register('note-folders', views.NoteFolderViewSet)
router.register('notes', views.NoteViewSet)
router.register('links', views.SocialLinkViewSet)
router.register('experience', views.ExperienceViewSet)
router.register('education', views.EducationViewSet)
router.register('skills', views.SkillViewSet)
router.register('site-content', views.SiteContentViewSet)
router.register('profile', views.ProfileViewSet)

urlpatterns = [
    path('auth/login/', views.login_view),
    path('auth/refresh/', TokenRefreshView.as_view()),
    path('auth/forgot-password/', views.forgot_password_request),
    path('auth/reset-password/', views.forgot_password_reset),
    path('auth/me/', views.me_view),
    path('auth/change-password/', views.change_password_view),
    path('dashboard/stats/', views.dashboard_stats),
    path('team/', views.team_view),
    path('team/<int:user_id>/', views.team_delete_view),
    path('chat/', views.chat_view),
    path('contact/', views.contact_view),
    path('', include(router.urls)),
]
