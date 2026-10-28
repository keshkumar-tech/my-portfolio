from django.db import models
from django.contrib.auth.models import User


class Profile(models.Model):
    ROLE_CHOICES = (
        ('admin', 'Admin (full access)'),
        ('viewer', 'Viewer (read-only)'),
    )
    role = models.CharField(max_length=10, choices=ROLE_CHOICES, default='admin')
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    full_name = models.CharField(max_length=150, blank=True)
    avatar = models.ImageField(upload_to='profile/', blank=True, null=True)
    tagline = models.CharField(max_length=200, blank=True)
    phone = models.CharField(max_length=30, blank=True)
    location = models.CharField(max_length=150, blank=True)
    github = models.URLField(blank=True)
    linkedin = models.URLField(blank=True)
    years_experience = models.PositiveIntegerField(default=0)
    clients_satisfied = models.PositiveIntegerField(default=0)

    def __str__(self):
        return self.full_name or self.user.username


class OTP(models.Model):
    email = models.EmailField()
    code = models.CharField(max_length=6)
    created_at = models.DateTimeField(auto_now_add=True)
    used = models.BooleanField(default=False)


class Project(models.Model):
    STATUS_CHOICES = (
        ('active', 'Active'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
    )
    # A project is either a website/web-app or a mobile app. The public site and
    # the admin list both filter on this, so the two kinds never get mixed.
    TYPE_CHOICES = (
        ('web', 'Web Project'),
        ('app', 'App Project'),
    )
    title = models.CharField(max_length=200)
    description = models.TextField()
    project_type = models.CharField(max_length=10, choices=TYPE_CHOICES, default='web')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active')
    tech_stack = models.CharField(max_length=300, blank=True, help_text="Comma separated")
    thumbnail = models.ImageField(upload_to='projects/thumbnails/', blank=True, null=True)
    zip_file = models.FileField(upload_to='projects/zips/', blank=True, null=True)
    live_url = models.URLField(blank=True)
    repo_url = models.URLField(blank=True)
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['order', '-created_at']

    def __str__(self):
        return self.title


class ProjectFolder(models.Model):
    """A folder inside a project's code viewer (for organizing files)."""
    project = models.ForeignKey(Project, related_name='folders', on_delete=models.CASCADE)
    name = models.CharField(max_length=150)
    parent = models.ForeignKey('self', null=True, blank=True, related_name='children', on_delete=models.CASCADE)

    def __str__(self):
        return self.name


class ProjectFile(models.Model):
    """A code/text file belonging to a project, editable in the Code Viewer."""
    project = models.ForeignKey(Project, related_name='files', on_delete=models.CASCADE)
    folder = models.ForeignKey(ProjectFolder, null=True, blank=True, related_name='files', on_delete=models.CASCADE)
    filename = models.CharField(max_length=255)
    content = models.TextField(blank=True)
    language = models.CharField(max_length=50, default='javascript')
    is_binary = models.BooleanField(default=False)
    uploaded_file = models.FileField(upload_to='projects/files/', blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.project.title} / {self.filename}"


class FAQ(models.Model):
    """A frequently-asked question shown as an animated accordion on the home
    page. Managed from the admin (Frontend Content -> FAQs), so the owner can
    add, edit, reorder and remove questions without touching code."""
    question = models.CharField(max_length=300)
    answer = models.TextField()
    order = models.PositiveIntegerField(default=0, help_text="Lower numbers appear first")
    is_active = models.BooleanField(default=True, help_text="Hide without deleting")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['order', 'id']
        verbose_name = 'FAQ'
        verbose_name_plural = 'FAQs'

    def __str__(self):
        return self.question
class ContactMessage(models.Model):
    """A message submitted through the public Contact form. Stored so nothing is
    lost, and mirrored to WhatsApp by the contact view so the owner is notified
    on their phone immediately."""
    name = models.CharField(max_length=150)
    # The visitor's own phone number, so the enquiry can be answered directly on
    # WhatsApp. Optional and kept free-form because people type it in many
    # shapes (+91 98..., 098..., 98...).
    phone = models.CharField(max_length=30, blank=True)
    # Kept for backwards compatibility with older rows submitted while the form
    # asked for an email address. No longer collected from the public form.
    email = models.EmailField(blank=True)
    message = models.TextField()
    whatsapp_sent = models.BooleanField(default=False)
    whatsapp_error = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        contact = self.phone or self.email or 'no contact'
        return f"{self.name} ({contact})"

class Certificate(models.Model):
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    date = models.DateField()
    image = models.FileField(upload_to='certificates/', help_text='Upload an image or a PDF (PDF is auto-converted to an image)')
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', '-date']

    def __str__(self):
        return self.title


class Resume(models.Model):
    title = models.CharField(max_length=150)
    file = models.FileField(upload_to='resumes/')
    is_primary = models.BooleanField(default=False)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title


class NoteFolder(models.Model):
    name = models.CharField(max_length=150)
    parent = models.ForeignKey('self', null=True, blank=True, related_name='children', on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class Note(models.Model):
    folder = models.ForeignKey(NoteFolder, related_name='notes', null=True, blank=True, on_delete=models.CASCADE)
    title = models.CharField(max_length=200)
    file = models.FileField(upload_to='notes/', blank=True, null=True)
    content = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title


class SocialLink(models.Model):
    platform = models.CharField(max_length=100)  # e.g. LinkedIn, GitHub, YouTube, Instagram, Custom
    url = models.URLField()
    icon = models.CharField(max_length=50, blank=True, help_text="lucide/react-icon name")
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order']

    def __str__(self):
        return self.platform


class Experience(models.Model):
    company = models.CharField(max_length=200)
    role = models.CharField(max_length=200)
    start_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)
    is_current = models.BooleanField(default=False)
    description = models.TextField()
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', '-start_date']

    def __str__(self):
        return f"{self.role} @ {self.company}"


class Education(models.Model):
    """One row per qualification (B.Tech, Class XII, Class X, ...).

    Kept in the database rather than hard-coded so the owner can add, edit,
    reorder and remove entries from the admin panel (web + mobile). The public
    Education page and the AI assistant both read from here."""
    LEVEL_CHOICES = (
        ('graduation', 'Graduation / B.Tech'),
        ('class12', 'Class XII (12th)'),
        ('class10', 'Class X (10th)'),
        ('diploma', 'Diploma'),
        ('postgraduation', 'Post Graduation'),
        ('other', 'Other'),
    )
    level = models.CharField(max_length=20, choices=LEVEL_CHOICES, default='other')
    degree = models.CharField(max_length=200, help_text="e.g. B.Tech, Class XII")
    institute = models.CharField(max_length=255, help_text="School / college / university name")
    board = models.CharField(max_length=200, blank=True, help_text="Board / affiliation (optional)")
    location = models.CharField(max_length=200, blank=True)
    # Free-form so both "2021 - 2025" and "2020 - 2021" work without a date picker.
    start_year = models.CharField(max_length=20, blank=True, help_text="e.g. 2021")
    end_year = models.CharField(max_length=20, blank=True, help_text="e.g. 2025")
    score = models.CharField(max_length=100, blank=True, help_text="CGPA / percentage")
    description = models.TextField(blank=True, help_text="Optional extra detail")
    order = models.PositiveIntegerField(default=0, help_text="Lower numbers appear first")

    class Meta:
        ordering = ['order', '-id']
        verbose_name = 'Education'
        verbose_name_plural = 'Education'

    def __str__(self):
        return f"{self.degree} - {self.institute}"


class Skill(models.Model):
    CATEGORY_CHOICES = (
        ('language', 'Programming Language'),
        ('frontend', 'Frontend'),
        ('backend', 'Backend'),
        ('database', 'Database'),
        ('tool', 'Tool / Platform'),
        ('other', 'Other'),
    )
    name = models.CharField(max_length=100)
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default='other')
    icon = models.CharField(max_length=50, blank=True)
    proficiency = models.PositiveIntegerField(default=80, help_text="0-100")
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order']

    def __str__(self):
        return self.name


class SiteContent(models.Model):
    """
    Generic editable key-value content blocks so the admin ("Frontend code update"
    tab) can edit any text on the public site without touching code.
    e.g. key='home_hero_title', value='Hi, I am John Doe'
    """
    page = models.CharField(max_length=50)   # home, about, contact, skills, experience, projects, achievements
    key = models.CharField(max_length=100)
    value = models.TextField(blank=True)

    class Meta:
        unique_together = ('page', 'key')

    def __str__(self):
        return f"{self.page}.{self.key}"



class ActivityLog(models.Model):
    """Records every create / update / delete performed through the admin API so
    the Dashboard "Recent Activity" feed can show *what* actually happened
    (a file was added, a field changed, an item was removed) instead of just
    a timestamp."""

    ACTION_CHOICES = (
        ('added', 'Added'),
        ('updated', 'Updated'),
        ('deleted', 'Deleted'),
    )

    action = models.CharField(max_length=20, choices=ACTION_CHOICES)
    model_name = models.CharField(max_length=50)        # logical type, e.g. 'project'
    object_id = models.CharField(max_length=50, blank=True)
    label = models.CharField(max_length=255, blank=True)  # human title of the item
    detail = models.CharField(max_length=255, blank=True)  # short context line
    changes = models.JSONField(default=list, blank=True)   # list of {field, old, new}
    actor = models.CharField(max_length=255, blank=True)   # who did it
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.action} {self.model_name} · {self.label}"



class PersonalDocument(models.Model):
    """A personal document (marksheet, Aadhaar card, passbook, ...) that only
    the super admin may see. Images and PDFs are both supported. Because these
    are sensitive, the API is locked down so a viewer can never read them —
    they only ever get a friendly 'no authority' message in the UI."""

    title = models.CharField(max_length=200)
    file = models.FileField(upload_to='documents/')
    description = models.CharField(max_length=255, blank=True)
    order = models.PositiveIntegerField(default=0)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['order', '-uploaded_at']

    def __str__(self):
        return self.title
