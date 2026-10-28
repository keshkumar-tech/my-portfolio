from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from core.models import Profile, Project, Skill, Experience, Education, SocialLink, Certificate, Resume, FAQ
import datetime


class Command(BaseCommand):
    help = "Seed the database with admin user and Kesh Kumar's real resume content"

    def handle(self, *args, **kwargs):
        # --- Admin user ---
        if not User.objects.filter(username='admin').exists():
            user = User.objects.create_superuser('admin', 'skeshkumar918@gmail.com', 'Admin@123')
        else:
            user = User.objects.get(username='admin')
            user.email = 'skeshkumar918@gmail.com'
            user.save()

        profile, _ = Profile.objects.get_or_create(user=user)
        profile.full_name = 'Kesh Kumar'
        profile.tagline = 'Full Stack Developer'
        profile.phone = '+91 9569648077'
        profile.location = 'Sarai Khwaja, Faridabad, Haryana 121003'
        profile.linkedin = 'https://www.linkedin.com/in/kesh-kumar-831752259/'
        profile.years_experience = 2
        profile.clients_satisfied = 10
        profile.save()
        self.stdout.write(self.style.SUCCESS('Admin login -> email: skeshkumar918@gmail.com / password: Admin@123'))

        # --- Skills ---
        if not Skill.objects.exists():
            skills = [
                ('HTML5', 'frontend'), ('CSS3', 'frontend'), ('JavaScript (ES6+)', 'language'),
                ('TypeScript', 'language'), ('Angular', 'frontend'), ('React.js', 'frontend'),
                ('PHP', 'backend'), ('Node.js', 'backend'), ('Express.js', 'backend'),
                ('Python', 'language'), ('MySQL', 'database'), ('REST API Development', 'backend'),
                ('Bootstrap', 'frontend'), ('Tailwind CSS', 'frontend'),
                ('Git', 'tool'), ('GitHub', 'tool'), ('GitLab', 'tool'), ('VS Code', 'tool'),
                ('SEO / SEM / SMM', 'other'), ('Google Analytics', 'tool'), ('Google Ads', 'tool'),
            ]
            for i, (name, cat) in enumerate(skills):
                Skill.objects.create(name=name, category=cat, proficiency=85, order=i)
            self.stdout.write(self.style.SUCCESS('Seeded real skills'))

        # --- Experience ---
        if not Experience.objects.exists():
            Experience.objects.create(
                company='Vartulz Technologies Pvt. Ltd. (Faridabad)', role='Full Stack Developer',
                start_date=datetime.date(2025, 3, 1), is_current=True, order=0,
                description=('Developed and maintained modern web applications using Angular, React, TypeScript '
                             'and Node.js, delivering responsive UIs and REST API integrations across 5+ '
                             'production projects. Enhanced application quality and efficiency by ~25% through '
                             'performance optimization, automation, code reviews, testing and debugging. '
                             'Streamlined deployment workflows using GitLab-based CI/CD.'),
            )
            Experience.objects.create(
                company='Urgent IT Solution (Greater Noida)', role='Full Stack Developer Intern',
                start_date=datetime.date(2024, 4, 1), end_date=datetime.date(2024, 9, 30), order=1,
                description=('Built and maintained responsive web applications using HTML, CSS, JavaScript, PHP '
                             'and MySQL across 4+ client projects, including REST API integration and application '
                             'support. Cut reported production issues by ~15% through deployment and bug-fix '
                             'support. Executed SEO/SEM/SMM initiatives including Google Ads, Search Console, '
                             'Analytics and Google Business Profile optimization.'),
            )
            self.stdout.write(self.style.SUCCESS('Seeded real experience'))

        # --- Education (from the CV, so the new Education page is not empty) ---
        if not Education.objects.exists():
            education = [
                dict(level='graduation', degree='B.Tech',
                     institute='Dr. A.P.J. Abdul Kalam Technical University',
                     location='Lucknow', start_year='2021', end_year='2025',
                     score='CGPA: 7.99', order=0),
                dict(level='class12', degree='Class XII',
                     institute='Y.S.H.K. Inter College', location='Faridabad',
                     start_year='2020', end_year='2021', score='Percentage: 78.4%', order=1),
                dict(level='class10', degree='Class X',
                     institute='Y.S.H.K. Inter College', location='Faridabad',
                     start_year='2018', end_year='2019', score='Percentage: 74%', order=2),
            ]
            for row in education:
                Education.objects.create(**row)
            self.stdout.write(self.style.SUCCESS('Seeded education history'))

        # --- Projects ---
        if not Project.objects.exists():
            projects = [
                ('Novobita Healthcare', 'Engineered healthcare application modules and responsive user interfaces, improving accessibility for 500+ end users.', 'completed', 'React, REST API, TypeScript'),
                ('Envirowrap', 'Built responsive business website components, improving cross-device accessibility and reducing page-load issues by ~20%.', 'completed', 'React, Tailwind, REST API'),
                ('Clean Tree', 'Designed interactive web pages and integrated backend functionalities, enhancing overall user experience.', 'completed', 'JavaScript, PHP, MySQL'),
                ('Colour Tribe', 'Implemented modern UI components and responsive layouts, boosting usability engagement by ~15%.', 'completed', 'Angular, Bootstrap'),
                ('Carsauda', 'Delivered dynamic web pages with API integrations, streamlining database operations for faster response times.', 'completed', 'React, Node.js, MySQL'),
                ('EBCAS Government Portal', 'Contributed to government portal enhancement through frontend development, improving accessibility for citizen users.', 'completed', 'Angular, TypeScript'),
                ('Workians Reality', 'Developed responsive real-estate website modules, optimizing user experience across devices.', 'completed', 'React, Tailwind'),
                ('Bimabachat Automation', 'Automated core business operations, reducing manual effort by ~30%.', 'completed', 'Python, Node.js'),
                ('Web Scraping Solutions', 'Created Python-based data extraction and processing tools, cutting manual data-collection time significantly.', 'completed', 'Python, BeautifulSoup'),
                ('IPL QR Code System', 'Configured QR-code-based workflow solutions with backend and database integration for seamless event tracking.', 'in_progress', 'Node.js, MySQL, REST API'),
                ('Vartulz Technologies Website', 'Maintained and optimized corporate website performance using modern web technologies.', 'active', 'React, Tailwind, SEO'),
            ]
            # Every seeded entry above is a website; add one mobile app so the
            # "App Projects" tab is not empty on a fresh database.
            projects = [(t, d, s, tech, 'web') for (t, d, s, tech) in projects]
            projects.append((
                'Portfolio Mobile App',
                'Cross-platform React Native companion app for this portfolio — projects, skills and admin CRUD on the go.',
                'in_progress', 'React Native, Expo, TypeScript', 'app',
            ))
            for i, (title, desc, status, tech, project_type) in enumerate(projects):
                Project.objects.create(title=title, description=desc, status=status,
                                       tech_stack=tech, project_type=project_type, order=i)
            self.stdout.write(self.style.SUCCESS('Seeded real projects'))

        # --- Links ---
        if not SocialLink.objects.exists():
            SocialLink.objects.create(platform='LinkedIn', url='https://www.linkedin.com/in/kesh-kumar-831752259/', order=1)
            SocialLink.objects.create(platform='GitHub', url='https://github.com/', order=2)
            self.stdout.write(self.style.SUCCESS('Seeded real links'))

        # --- Resume ---
        if not Resume.objects.exists():
            import os
            from django.core.files import File
            path = 'media/resumes/Kesh_Resume.pdf'
            if os.path.exists(path):
                with open(path, 'rb') as f:
                    resume = Resume(title='Kesh Kumar - Resume', is_primary=True)
                    resume.file.save('Kesh_Resume.pdf', File(f), save=True)
                self.stdout.write(self.style.SUCCESS('Seeded resume file'))

        # --- FAQs (10 starter questions shown on the home page) ---
        if not FAQ.objects.exists():
            faqs = [
                ('What services do you offer?',
                 'I build complete web products end to end — responsive frontends in React, '
                 'REST APIs and business logic in Django/Node.js, database design, third-party '
                 'integrations, deployment and ongoing maintenance.'),
                ('What technologies do you work with?',
                 'On the frontend: React, JavaScript/TypeScript, Tailwind CSS and Angular. On '
                 'the backend: Django, Django REST Framework, Node.js and PHP. Databases: '
                 'MySQL, PostgreSQL and SQLite. I also use Git, Docker and Python tooling day to day.'),
                ('Do you build mobile apps as well?',
                 'Yes. Alongside websites I build cross-platform mobile apps with React Native and '
                 'Expo, sharing patterns and components with the web version wherever it makes sense.'),
                ('How long does a typical project take?',
                 'A focused landing page or portfolio takes about 1-2 weeks. A full web application '
                 'with authentication, dashboards and an admin panel usually runs 4-8 weeks, depending '
                 'on scope. You get a clear timeline before we start.'),
                ('How much does a project cost?',
                 'Pricing depends on scope, features and timeline. After a short discovery call I send '
                 'a fixed quote broken down by milestone, so there are no surprise costs later.'),
                ('Can you work with my existing codebase?',
                 'Absolutely. I regularly join existing projects, read through the current architecture, '
                 'and then add features or fix issues without rewriting what already works.'),
                ('Do you provide support after launch?',
                 'Yes. Every project includes a post-launch support window for bug fixes, and I offer '
                 'ongoing maintenance plans for updates, monitoring and new features.'),
                ('Will my website be responsive and SEO friendly?',
                 'Every build is mobile-first and tested across screen sizes. I also follow SEO best '
                 'practices — semantic markup, fast load times, meta tags, and sitemaps where relevant.'),
                ('How do we get started?',
                 'Send me a message through the contact form or WhatsApp with a short description of '
                 'what you need. I reply within a day and we can arrange a call to go over the details.'),
                ('What do you need from me to begin?',
                 'A clear idea of the goal, any reference designs or sites you like, and your content '
                 '(text, images, logo). If you do not have all of it yet, we can shape it together.'),
            ]
            for i, (q, a) in enumerate(faqs):
                FAQ.objects.create(question=q, answer=a, order=i)
            self.stdout.write(self.style.SUCCESS('Seeded 10 FAQs'))

        # --- Certificates ---
        if not Certificate.objects.exists():
            Certificate.objects.create(title='Web Development Certification', description='Internshala', date=datetime.date(2023, 1, 1), image='certificates/placeholder.png', order=0)
            Certificate.objects.create(title='HR Certification', description='YE Foundation', date=datetime.date(2023, 6, 1), image='certificates/placeholder.png', order=1)
            Certificate.objects.create(title='Frontend Development', description='Urgent IT Solution', date=datetime.date(2024, 1, 1), image='certificates/placeholder.png', order=2)
            self.stdout.write(self.style.WARNING('Seeded certificate records (upload real images from Admin > Certificates)'))
