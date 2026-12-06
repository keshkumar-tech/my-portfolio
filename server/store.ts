import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export type UserRole = 'admin' | 'viewer';

export interface UserRecord {
  id: number;
  username: string;
  email: string;
  passwordHash: string;
}

export interface ProfileRecord {
  id: number;
  user: number;
  role: UserRole;
  full_name: string;
  avatar: string | null;
  tagline: string;
  phone: string;
  location: string;
  github: string;
  linkedin: string;
  years_experience: number;
  clients_satisfied: number;
}

export interface OTPRecord {
  email: string;
  code: string;
  created_at: number;
  used: boolean;
}

export interface ProjectRecord {
  id: number;
  title: string;
  description: string;
  project_type: 'web' | 'app';
  status: 'active' | 'in_progress' | 'completed';
  tech_stack: string;
  thumbnail: string | null;
  zip_file: string | null;
  live_url: string;
  repo_url: string;
  order: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectFolderRecord {
  id: number;
  project: number;
  name: string;
  parent: number | null;
}

export interface ProjectFileRecord {
  id: number;
  project: number;
  folder: number | null;
  filename: string;
  content: string;
  language: string;
  is_binary: boolean;
  uploaded_file: string | null;
  created_at: string;
  updated_at: string;
}

export interface FAQRecord {
  id: number;
  question: string;
  answer: string;
  order: number;
  is_active: boolean;
  created_at: string;
}

export interface ContactMessageRecord {
  id: number;
  name: string;
  phone: string;
  email: string;
  message: string;
  whatsapp_sent: boolean;
  whatsapp_error: string;
  created_at: string;
}

export interface CertificateRecord {
  id: number;
  title: string;
  description: string;
  date: string;
  image: string | null;
  order: number;
}

export interface ResumeRecord {
  id: number;
  title: string;
  file: string;
  is_primary: boolean;
  uploaded_at: string;
}

export interface NoteFolderRecord {
  id: number;
  name: string;
  parent: number | null;
  created_at: string;
}

export interface NoteRecord {
  id: number;
  folder: number | null;
  title: string;
  file: string | null;
  content: string;
  created_at: string;
}

export interface SocialLinkRecord {
  id: number;
  platform: string;
  url: string;
  icon: string;
  order: number;
}

export interface ExperienceRecord {
  id: number;
  company: string;
  role: string;
  start_date: string;
  end_date: string | null;
  is_current: boolean;
  description: string;
  order: number;
}

export interface EducationRecord {
  id: number;
  level: string;
  degree: string;
  institute: string;
  board: string;
  location: string;
  start_year: string;
  end_year: string;
  score: string;
  description: string;
  order: number;
}

export interface SkillRecord {
  id: number;
  name: string;
  category: string;
  icon: string;
  proficiency: number;
  order: number;
}

export interface SiteContentRecord {
  id: number;
  page: string;
  key: string;
  value: string;
}

export interface ActivityLogRecord {
  id: number;
  action: 'added' | 'updated' | 'deleted';
  model_name: string;
  object_id: string;
  label: string;
  detail: string;
  changes: Array<{ field: string; old: string | null; new: string | null }>;
  actor: string;
  created_at: string;
}

export interface PersonalDocumentRecord {
  id: number;
  title: string;
  file: string;
  description: string;
  order: number;
  uploaded_at: string;
}

export interface MediaFile {
  buffer: Buffer;
  mimeType: string;
  filename: string;
}

export const EDUCATION_LEVEL_LABELS: Record<string, string> = {
  graduation: 'Graduation / B.Tech',
  class12: 'Class XII (12th)',
  class10: 'Class X (10th)',
  diploma: 'Diploma',
  postgraduation: 'Post Graduation',
  other: 'Other',
};

export const SKILL_CATEGORY_LABELS: Record<string, string> = {
  language: 'Programming Language',
  frontend: 'Frontend',
  backend: 'Backend',
  database: 'Database',
  tool: 'Tool / Platform',
  other: 'Other',
};

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(hash, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function buildMinimalPdf(title: string, lines: string[]): Buffer {
  const escapePdf = (s: string) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const textOps = [
    'BT',
    '/F1 18 Tf',
    '50 760 Td',
    `(${escapePdf(title)}) Tj`,
    '/F1 11 Tf',
    '0 -26 Td',
    ...lines.flatMap((line) => [`(${escapePdf(line)}) Tj`, '0 -18 Td']),
    'ET',
  ].join('\n');

  const objects: string[] = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
    `4 0 obj << /Length ${Buffer.byteLength(textOps, 'utf8')} >> stream\n${textOps}\nendstream endobj`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj + '\n';
  }
  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
}

function buildCertificateSvg(title: string, issuer: string, date: string, accent: string): Buffer {
  const safe = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#141426"/>
      <stop offset="100%" stop-color="#1e1b3a"/>
    </linearGradient>
    <linearGradient id="bar" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#7C3AED"/>
      <stop offset="100%" stop-color="${accent}"/>
    </linearGradient>
  </defs>
  <rect width="800" height="520" rx="24" fill="url(#bg)"/>
  <rect x="24" y="24" width="752" height="472" rx="18" fill="none" stroke="url(#bar)" stroke-width="3" opacity="0.7"/>
  <rect x="0" y="0" width="800" height="10" fill="url(#bar)"/>
  <text x="400" y="110" text-anchor="middle" fill="${accent}" font-family="sans-serif" font-size="16" font-weight="700" letter-spacing="4">CERTIFICATE OF ACHIEVEMENT</text>
  <text x="400" y="205" text-anchor="middle" fill="#F5F5F7" font-family="sans-serif" font-size="34" font-weight="800">${safe(title)}</text>
  <text x="400" y="265" text-anchor="middle" fill="#9CA3AF" font-family="sans-serif" font-size="20">Awarded to Kesh Kumar</text>
  <text x="400" y="330" text-anchor="middle" fill="#C4B5FD" font-family="sans-serif" font-size="22" font-weight="600">Issued by ${safe(issuer)}</text>
  <text x="400" y="420" text-anchor="middle" fill="#9CA3AF" font-family="monospace" font-size="16">Date: ${safe(date)}</text>
</svg>`;
  return Buffer.from(svg, 'utf8');
}

class InMemoryStore {
  private nextIds: Record<string, number> = {};

  users: UserRecord[] = [];
  profiles: ProfileRecord[] = [];
  otps: OTPRecord[] = [];
  projects: ProjectRecord[] = [];
  projectFolders: ProjectFolderRecord[] = [];
  projectFiles: ProjectFileRecord[] = [];
  faqs: FAQRecord[] = [];
  contactMessages: ContactMessageRecord[] = [];
  certificates: CertificateRecord[] = [];
  resumes: ResumeRecord[] = [];
  noteFolders: NoteFolderRecord[] = [];
  notes: NoteRecord[] = [];
  links: SocialLinkRecord[] = [];
  experience: ExperienceRecord[] = [];
  education: EducationRecord[] = [];
  skills: SkillRecord[] = [];
  siteContent: SiteContentRecord[] = [];
  activityLogs: ActivityLogRecord[] = [];
  documents: PersonalDocumentRecord[] = [];
  media = new Map<string, MediaFile>();

  constructor() {
    this.seed();
  }

  nextId(table: string): number {
    this.nextIds[table] = (this.nextIds[table] || 0) + 1;
    return this.nextIds[table];
  }

  saveMedia(relPath: string, buffer: Buffer, mimeType: string, filename: string): string {
    const clean = relPath.replace(/^\/+/, '');
    this.media.set(clean, { buffer, mimeType, filename });
    return `/media/${clean}`;
  }

  logActivity(entry: Omit<ActivityLogRecord, 'id' | 'created_at'>): void {
    this.activityLogs.unshift({
      id: this.nextId('activity'),
      ...entry,
      created_at: new Date().toISOString(),
    });
    if (this.activityLogs.length > 200) {
      this.activityLogs.length = 200;
    }
  }

  private seed(): void {
    const now = new Date().toISOString();

    // Bundled profile photo from frontend/src/assets/kesh.jpeg
    const keshPhotoPath = path.resolve('frontend/src/assets/kesh.jpeg');
    let avatarUrl: string | null = null;
    if (fs.existsSync(keshPhotoPath)) {
      avatarUrl = this.saveMedia(
        'profile/kesh.jpeg',
        fs.readFileSync(keshPhotoPath),
        'image/jpeg',
        'kesh.jpeg',
      );
    }

    const ctaWorkspacePath = path.resolve('frontend/src/assets/cta_developer_workspace.jpg');
    if (fs.existsSync(ctaWorkspacePath)) {
      this.saveMedia(
        'site/cta-workspace.jpg',
        fs.readFileSync(ctaWorkspacePath),
        'image/jpeg',
        'cta-workspace.jpg',
      );
    }

    // Admin user (matches seed_data.py)
    const adminUser: UserRecord = {
      id: this.nextId('user'),
      username: 'admin',
      email: 'skeshkumar918@gmail.com',
      passwordHash: hashPassword('Admin@123'),
    };
    this.users.push(adminUser);

    this.profiles.push({
      id: this.nextId('profile'),
      user: adminUser.id,
      role: 'admin',
      full_name: 'Kesh Kumar',
      avatar: avatarUrl,
      tagline: 'Full Stack Developer | Angular, React, Python (Django), MySQL',
      phone: '+91 9569648077',
      location: 'Faridabad, Haryana',
      github: 'https://github.com/keshkumar-tech',
      linkedin: 'https://www.linkedin.com/in/kesh-kumar-831752259/',
      years_experience: 2,
      clients_satisfied: 10,
    });

    // Site content synced with the updated resume so all pages stay honest & interview-ready
    const initialSiteContent: Array<[string, string, string]> = [
      ['home', 'hero_name', 'Kesh Kumar'],
      [
        'home',
        'hero_roles',
        'Full Stack Developer,Angular & React Developer,Python (Django) & MySQL,React Native Developer',
      ],
      [
        'home',
        'hero_description',
        'Full Stack Developer with 2 years of hands-on experience (including a 6-month internship) building and maintaining production web and mobile apps using Angular, React, React Native, TypeScript, Python (Django) and MySQL.',
      ],
      [
        'home',
        'about_preview',
        "Full Stack Developer with 2 years of hands-on experience, including a 6-month internship, building and maintaining production web and mobile applications across government, automotive, real estate, healthcare, education and insurance.\n\nCurrently at Vartulz Technologies working across 5 live client projects (Carsauda web and mobile, EBCAS, Workians, IPL QR and Bimabachat) and Python automation for 8 insurer portals, following a 6-month internship at Urgent IT Solution where I built 4 client websites from scratch.",
      ],
      [
        'about',
        'paragraph_1',
        "I'm Kesh Kumar, a Full Stack Developer with 2 years of hands-on experience (including a 6-month internship) building and maintaining production web and mobile applications using Angular, React, React Native, TypeScript, Python (Django), PHP and MySQL.",
      ],
      [
        'about',
        'paragraph_2',
        "At Vartulz Technologies Pvt. Ltd. (Mar 2025 – Present), I work across 5 live client projects — Carsauda (web & mobile, 1.3 lakh+ vehicle listings and 880+ individual users), EBCAS Government Portal, Workians Reality, IPL QR Code System and Bimabachat — validating features with manual and Playwright testing, shipping via GitLab branch workflows, and building Python automation for 8 insurer portals handling 40–50 scheduled downloads daily.",
      ],
      [
        'about',
        'paragraph_3',
        "Previously, during my 6-month internship at Urgent IT Solution (Apr 2024 – Oct 2024), I built 4 client websites from scratch (Novovita Healthcare, Envirowrap, Clean Tree and Colour Tribe) deployed on cPanel, and handled on-page SEO that ranked the company site in the top 3 for 'best website designing company in Noida'. I completed my B.Tech in Computer Science and Engineering from AKTU, Lucknow in 2025 (CGPA: 7.99).",
      ],
      [
        'about',
        'focus_text',
        'Building production features in Angular, React, React Native and Python (Django) with MySQL, improving UI reliability through manual and Playwright testing, and maintaining automated insurer portal workflows.',
      ],
      [
        'experience',
        'closing_text',
        'Two years of hands-on experience (including a 6-month internship) delivering 10+ client projects across government, automotive, real estate, healthcare, education and insurance — combining frontend, backend, automation and testing on real production codebases.',
      ],
      [
        'skills',
        'closing_text',
        'Experienced across the delivery workflow on live projects: building UIs in Angular, React and React Native, integrating REST APIs with Python (Django), PHP and MySQL, automating portal workflows in Python, testing with Postman and Playwright, and deploying via GitLab, cPanel and Render.',
      ],
    ];
    for (const [page, key, value] of initialSiteContent) {
      this.siteContent.push({ id: this.nextId('siteContent'), page, key, value });
    }

    // Skills (accurately synced with the updated resume)
    const skillsSeed: Array<[string, string, number]> = [
      ['Angular', 'frontend', 88],
      ['React', 'frontend', 88],
      ['React Native', 'frontend', 82],
      ['TypeScript', 'language', 86],
      ['JavaScript', 'language', 88],
      ['HTML5', 'frontend', 90],
      ['CSS3', 'frontend', 88],
      ['Responsive Web Design', 'frontend', 88],
      ['Python', 'language', 85],
      ['Django', 'backend', 82],
      ['PHP', 'backend', 80],
      ['REST API Integration', 'backend', 86],
      ['MySQL', 'database', 85],
      ['SQL', 'database', 84],
      ['Python Web Scraping', 'other', 84],
      ['Browser Automation', 'other', 82],
      ['OTP Retrieval', 'other', 82],
      ['Scheduled Jobs', 'other', 80],
      ['API Testing (Postman)', 'tool', 85],
      ['Manual Testing', 'tool', 84],
      ['Playwright', 'tool', 80],
      ['Git', 'tool', 86],
      ['GitHub', 'tool', 86],
      ['GitLab', 'tool', 86],
      ['cPanel', 'tool', 84],
      ['Render', 'tool', 82],
      ['VS Code', 'tool', 90],
      ['PyCharm', 'tool', 84],
      ['On-page SEO', 'other', 82],
      ['Keyword Optimization', 'other', 80],
      ['robots.txt', 'other', 80],
      ['Social Media Optimization', 'other', 78],
    ];
    skillsSeed.forEach(([name, category, proficiency], idx) => {
      this.skills.push({
        id: this.nextId('skill'),
        name,
        category,
        icon: '',
        proficiency,
        order: idx,
      });
    });

    // Experience (exact dates and verifiable facts from updated resume)
    this.experience.push(
      {
        id: this.nextId('experience'),
        company: 'Vartulz Technologies Pvt. Ltd., Faridabad, Haryana (vartulz.com)',
        role: 'Full Stack Developer',
        start_date: '2025-03-01',
        end_date: null,
        is_current: true,
        order: 0,
        description:
          'Work on 5 live client projects (Carsauda web and mobile, EBCAS, Workians, IPL QR, Bimabachat) using Angular, React, React Native, Python and MySQL, building features, integrating APIs and fixing production issues. Validate features with manual and Playwright testing; resolve day-to-day bugs and ship improvements through the team GitLab branch workflow, where a push deploys the update. Built Python automation for 8 insurer portals (login, automated OTP retrieval, scheduled document downloads) that cut each download from 20–30 minutes to 3–5 minutes and now handles 40–50 downloads daily.',
      },
      {
        id: this.nextId('experience'),
        company: 'Urgent IT Solution, Greater Noida, Uttar Pradesh (urgentitsolution.com)',
        role: 'Full Stack Developer Intern',
        start_date: '2024-04-01',
        end_date: '2024-10-31',
        is_current: false,
        order: 1,
        description:
          'Built 4 client websites from scratch with HTML, CSS, JavaScript, PHP and MySQL and deployed them live on cPanel: Novovita Healthcare, Envirowrap, Clean Tree, Colour Tribe. Handled end-to-end SEO for the company website (keyword optimization, robots.txt and on-page fixes), ranking it in the top 3 for "best website designing company in Noida". Managed and optimized company Instagram and social media accounts, designed post templates, and provided bug-fix support for client websites.',
      },
    );

    // Education (exact details from updated resume)
    this.education.push(
      {
        id: this.nextId('education'),
        level: 'graduation',
        degree: 'B.Tech, Computer Science and Engineering',
        institute: 'Dr. A.P.J. Abdul Kalam Technical University',
        board: 'AKTU',
        location: 'Lucknow',
        start_year: '2021',
        end_year: '2025',
        score: 'CGPA: 7.99',
        description: '',
        order: 0,
      },
      {
        id: this.nextId('education'),
        level: 'class12',
        degree: 'Class XII',
        institute: 'Y. S. H. K. Inter College',
        board: '',
        location: 'Chitrakut Gandhi, Farrukhabad',
        start_year: '2020',
        end_year: '2021',
        score: 'Percentage: 78.4%',
        description: '',
        order: 1,
      },
      {
        id: this.nextId('education'),
        level: 'class10',
        degree: 'Class X',
        institute: 'Y. S. H. K. Inter College',
        board: '',
        location: 'Chitrakut Gandhi, Farrukhabad',
        start_year: '2018',
        end_year: '2019',
        score: 'Percentage: 74%',
        description: '',
        order: 2,
      },
    );

    // Projects (preserved intact as requested by the user, with genuine homepage screenshots & live URLs)
    const projectsSeed: Array<{
      title: string;
      description: string;
      status: 'active' | 'in_progress' | 'completed';
      tech_stack: string;
      project_type: 'web' | 'app';
      thumbFile: string | null;
      live_url: string;
      repo_url: string;
    }> = [
      {
        title: 'Novobita Healthcare',
        description: 'Engineered healthcare application modules and responsive user interfaces, improving accessibility for 500+ end users.',
        status: 'completed',
        tech_stack: 'React, REST API, TypeScript',
        project_type: 'web',
        thumbFile: null, // novovitahealthcare.in domain is currently offline (no fake image used)
        live_url: '',
        repo_url: '',
      },
      {
        title: 'Envirowrap',
        description: 'Built responsive business website components, improving cross-device accessibility and reducing page-load issues by ~20%.',
        status: 'completed',
        tech_stack: 'React, Tailwind, REST API',
        project_type: 'web',
        thumbFile: 'envirowrap.jpg',
        live_url: 'https://www.envirowrap.co.in/',
        repo_url: '',
      },
      {
        title: 'Clean Tree',
        description: 'Designed interactive web pages and integrated backend functionalities, enhancing overall user experience.',
        status: 'completed',
        tech_stack: 'JavaScript, PHP, MySQL',
        project_type: 'web',
        thumbFile: 'clean-tree.jpg',
        live_url: 'https://www.cleantree.co.in/',
        repo_url: '',
      },
      {
        title: 'Colour Tribe',
        description: 'Implemented modern UI components and responsive layouts, boosting usability engagement by ~15%.',
        status: 'completed',
        tech_stack: 'Angular, Bootstrap',
        project_type: 'web',
        thumbFile: 'colour-tribe.jpg',
        live_url: 'https://colourtribe.in/',
        repo_url: '',
      },
      {
        title: 'Carsauda',
        description: 'Delivered dynamic web pages with API integrations, streamlining database operations for faster response times.',
        status: 'completed',
        tech_stack: 'React, Node.js, MySQL',
        project_type: 'web',
        thumbFile: 'carsauda.jpg',
        live_url: 'https://carsauda.com/',
        repo_url: '',
      },
      {
        title: 'EBCAS Government Portal',
        description: 'Contributed to government portal enhancement through frontend development, improving accessibility for citizen users.',
        status: 'completed',
        tech_stack: 'Angular, TypeScript',
        project_type: 'web',
        thumbFile: 'ebcas.jpg',
        live_url: 'https://ebcas.gov.in/',
        repo_url: '',
      },
      {
        title: 'Workians Reality',
        description: 'Developed responsive real-estate website modules, optimizing user experience across devices.',
        status: 'completed',
        tech_stack: 'React, Tailwind',
        project_type: 'web',
        thumbFile: 'workians.jpg',
        live_url: 'https://workians.com/',
        repo_url: '',
      },
      {
        title: 'Bimabachat Automation',
        description: 'Automated core business operations, reducing manual effort by ~30%.',
        status: 'completed',
        tech_stack: 'Python, Node.js',
        project_type: 'web',
        thumbFile: 'bimabachat.jpg',
        live_url: 'https://bimabachat.in/',
        repo_url: '',
      },
      {
        title: 'Web Scraping Solutions',
        description: 'Created Python-based data extraction and processing tools, cutting manual data-collection time significantly.',
        status: 'completed',
        tech_stack: 'Python, BeautifulSoup',
        project_type: 'web',
        thumbFile: null, // Backend Python automation script without a separate public homepage
        live_url: '',
        repo_url: '',
      },
      {
        title: 'IPL QR Code System',
        description: 'Configured QR-code-based workflow solutions with backend and database integration for seamless event tracking.',
        status: 'in_progress',
        tech_stack: 'Node.js, MySQL, REST API',
        project_type: 'web',
        thumbFile: 'ipl-qr.jpg',
        live_url: 'https://iplqr.mykumpany.com/pages',
        repo_url: '',
      },
      {
        title: 'Vartulz Technologies Website',
        description: 'Maintained and optimized corporate website performance using modern web technologies.',
        status: 'active',
        tech_stack: 'React, Tailwind, SEO',
        project_type: 'web',
        thumbFile: 'vartulz.jpg',
        live_url: 'https://vartulz.com/',
        repo_url: '',
      },
      {
        title: 'Portfolio Mobile App',
        description: 'Cross-platform React Native companion app for this portfolio — projects, skills and admin CRUD on the go.',
        status: 'in_progress',
        tech_stack: 'React Native, Expo, TypeScript',
        project_type: 'app',
        thumbFile: 'portfolio-mobile.jpg',
        live_url: 'https://my-portfolio-keshkumar-tech.vercel.app',
        repo_url: 'https://github.com/keshkumar-tech/my-portfolio',
      },
    ];

    const projectShotsDir = path.resolve('public/assets/projects');
    projectsSeed.forEach((p, idx) => {
      let thumbUrl: string | null = null;
      if (p.thumbFile) {
        const shotPath = path.join(projectShotsDir, p.thumbFile);
        if (fs.existsSync(shotPath)) {
          thumbUrl = this.saveMedia(
            `projects/${p.thumbFile}`,
            fs.readFileSync(shotPath),
            'image/jpeg',
            p.thumbFile,
          );
        }
      }
      this.projects.push({
        id: this.nextId('project'),
        title: p.title,
        description: p.description,
        project_type: p.project_type,
        status: p.status,
        tech_stack: p.tech_stack,
        thumbnail: thumbUrl,
        zip_file: null,
        live_url: p.live_url,
        repo_url: p.repo_url,
        order: idx,
        created_at: now,
        updated_at: now,
      });
    });

    // Seed sample code files for first project so Code Viewer has immediate interactive files
    const firstProj = this.projects[0];
    if (firstProj) {
      const srcFolder: ProjectFolderRecord = {
        id: this.nextId('projectFolder'),
        project: firstProj.id,
        name: 'src',
        parent: null,
      };
      this.projectFolders.push(srcFolder);
      this.projectFiles.push(
        {
          id: this.nextId('projectFile'),
          project: firstProj.id,
          folder: null,
          filename: 'README.md',
          content: `# ${firstProj.title}\n\n${firstProj.description}\n\n## Tech Stack\n${firstProj.tech_stack}\n`,
          language: 'markdown',
          is_binary: false,
          uploaded_file: null,
          created_at: now,
          updated_at: now,
        },
        {
          id: this.nextId('projectFile'),
          project: firstProj.id,
          folder: srcFolder.id,
          filename: 'App.tsx',
          content: `import React from 'react';\n\nexport function HealthcareDashboard() {\n  return (\n    <main className="p-6">\n      <h1>Novobita Healthcare Portal</h1>\n      <p>Accessible modules serving 500+ patients and clinicians.</p>\n    </main>\n  );\n}\n`,
          language: 'tsx',
          is_binary: false,
          uploaded_file: null,
          created_at: now,
          updated_at: now,
        },
      );
    }

    // Social links
    this.links.push(
      {
        id: this.nextId('link'),
        platform: 'LinkedIn',
        url: 'https://www.linkedin.com/in/kesh-kumar-831752259/',
        icon: 'linkedin',
        order: 1,
      },
      {
        id: this.nextId('link'),
        platform: 'GitHub',
        url: 'https://github.com/keshkumar-tech',
        icon: 'github',
        order: 2,
      },
      {
        id: this.nextId('link'),
        platform: 'Instagram',
        url: 'https://www.instagram.com/er_kesh_kumar/',
        icon: 'instagram',
        order: 3,
      },
      {
        id: this.nextId('link'),
        platform: 'Twitter / X',
        url: 'https://x.com/Keshkumar579070',
        icon: 'twitter',
        order: 4,
      },
    );

    // Resume (serve the actual uploaded updated PDF resume when present)
    const uploadedResumePath = path.resolve(
      'public/assets/aistudio/Kesh_Kumar_Full_Stack_Developer-current_95229779.pdf',
    );
    const resumePdf = fs.existsSync(uploadedResumePath)
      ? fs.readFileSync(uploadedResumePath)
      : buildMinimalPdf('Kesh Kumar - Full Stack Developer', [
          'Phone: +91 9569648077 | Email: skeshkumar918@gmail.com',
          'Location: Faridabad, Haryana',
          'LinkedIn: https://www.linkedin.com/in/kesh-kumar-831752259/',
          '',
          'EXPERIENCE',
          'Full Stack Developer @ Vartulz Technologies Pvt. Ltd. (Mar 2025 - Present)',
          'Full Stack Developer Intern @ Urgent IT Solution (Apr 2024 - Oct 2024)',
          '',
          'EDUCATION',
          'B.Tech, Computer Science and Engineering - AKTU, Lucknow (2021 - 2025) | CGPA: 7.99',
          'Class XII - Y. S. H. K. Inter College, Farrukhabad (2020 - 2021) | 78.4%',
          'Class X - Y. S. H. K. Inter College, Farrukhabad (2018 - 2019) | 74%',
          '',
          'SKILLS',
          'Angular, React, React Native, TypeScript, JavaScript, Python, Django, PHP, MySQL, Playwright, Postman',
        ]);
    const resumeUrl = this.saveMedia(
      'resumes/Kesh_Kumar_Full_Stack_Developer.pdf',
      resumePdf,
      'application/pdf',
      'Kesh_Kumar_Full_Stack_Developer.pdf',
    );
    this.resumes.push({
      id: this.nextId('resume'),
      title: 'Kesh Kumar - Full Stack Developer Resume',
      file: resumeUrl,
      is_primary: true,
      uploaded_at: now,
    });

    // FAQs (honest, aligned strictly with Kesh Kumar's actual stack and resume)
    const faqsSeed: Array<[string, string]> = [
      ['What services do you offer?', 'I build and maintain production web and mobile applications — frontends in Angular and React, cross-platform apps in React Native, backend integrations in Python (Django) and PHP with MySQL, Python portal automation, Playwright/manual testing, and on-page SEO.'],
      ['What technologies do you work with?', 'Frontend: Angular, React, React Native, TypeScript, JavaScript, HTML5 and CSS3. Backend & Database: Python, Django, PHP, REST API integration, MySQL and SQL. Automation & Testing: Python web scraping, browser automation, Playwright, Postman, GitLab, cPanel and Render.'],
      ['Do you build mobile apps as well?', 'Yes. I have worked on the live Carsauda React Native mobile app (Google Play) and built the Concept Builder Classes Android app end to end using React Native, Django and MySQL hosted on Render.'],
      ['What kind of automation have you built?', 'At Vartulz Technologies I built Python automation for 8 insurer portals (Bajaj Allianz, Zurich Kotak, HDFC, Tata AIG, GoDigit, Future Generali, ICICI and Niva Bupa) covering login, automated OTP retrieval from mail servers and scheduled document downloads, reducing download times from 20–30 minutes to 3–5 minutes for 40–50 daily downloads.'],
      ['How much hands-on experience do you have?', 'I have 2 years of hands-on experience, including a 6-month internship at Urgent IT Solution (Apr 2024 – Oct 2024) and my current Full Stack Developer role at Vartulz Technologies Pvt. Ltd. (Mar 2025 – Present), delivering 10+ client projects.'],
      ['Can you work with existing production codebases?', 'Yes. Most of my day-to-day work involves joining live client repositories, fixing production issues, integrating APIs, validating features with manual and Playwright testing, and shipping updates via GitLab branch workflows.'],
      ['Do you handle testing and deployment as well?', 'Yes. I validate endpoints with Postman, run manual and Playwright browser checks, and deploy through GitLab branch workflows, cPanel and Render.'],
      ['Do you also work on SEO?', 'Yes. During my internship at Urgent IT Solution, I handled end-to-end on-page SEO (keyword optimization, robots.txt and on-page fixes), helping rank the company website in the top 3 for "best website designing company in Noida".'],
      ['How do we get started?', 'Send me a message through the contact form or WhatsApp (+91 9569648077) or email me at skeshkumar918@gmail.com and I will reply promptly.'],
      ['What is your educational background?', 'I completed my B.Tech in Computer Science and Engineering from Dr. A.P.J. Abdul Kalam Technical University, Lucknow (2021–2025) with a 7.99 CGPA.'],
    ];
    faqsSeed.forEach(([question, answer], idx) => {
      this.faqs.push({
        id: this.nextId('faq'),
        question,
        answer,
        order: idx,
        is_active: true,
        created_at: now,
      });
    });

    // Certificates (with clean SVG previews)
    const certsSeed: Array<[string, string, string, string]> = [
      ['Web Development Certification', 'Internshala', '2023-01-01', '#8B5CF6'],
      ['HR Certification', 'YE Foundation', '2023-06-01', '#EC4899'],
      ['Frontend Development', 'Urgent IT Solution', '2024-01-01', '#22D3EE'],
    ];
    certsSeed.forEach(([title, description, date, color], idx) => {
      const svg = buildCertificateSvg(title, description, date, color);
      const image = this.saveMedia(`certificates/cert_${idx + 1}.svg`, svg, 'image/svg+xml', `cert_${idx + 1}.svg`);
      this.certificates.push({
        id: this.nextId('certificate'),
        title,
        description,
        date,
        image,
        order: idx,
      });
    });

    // Starter NoteFolder & Note
    const notesFolder: NoteFolderRecord = {
      id: this.nextId('noteFolder'),
      name: 'Architecture Notes',
      parent: null,
      created_at: now,
    };
    this.noteFolders.push(notesFolder);
    const noteContent = '# Portfolio Architecture\n\n- React + Vite + Tailwind CSS v4 frontend\n- Node.js + Express REST API\n- Role-based Admin & Viewer access\n';
    const noteFileUrl = this.saveMedia('notes/architecture.md', Buffer.from(noteContent, 'utf8'), 'text/markdown', 'architecture.md');
    this.notes.push({
      id: this.nextId('note'),
      folder: notesFolder.id,
      title: 'architecture.md',
      file: noteFileUrl,
      content: noteContent,
      created_at: now,
    });

    // Initial activity log entry
    this.logActivity({
      action: 'added',
      model_name: 'project',
      object_id: String(firstProj?.id || 1),
      label: firstProj?.title || 'Portfolio',
      detail: 'Portfolio initialized with resume & project data',
      changes: [],
      actor: 'Kesh Kumar',
    });
  }
}

export const store = new InMemoryStore();
