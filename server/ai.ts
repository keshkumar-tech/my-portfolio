import { store, SKILL_CATEGORY_LABELS } from './store.ts';

const CONTACT_PHONE = '+91 9569648077';
const CONTACT_EMAIL = 'skeshkumar918@gmail.com';
const LINKEDIN_DEFAULT = 'https://www.linkedin.com/in/kesh-kumar-831752259/';
const GITHUB_DEFAULT = 'https://github.com/keshkumar-tech';
const INSTAGRAM_DEFAULT = 'https://www.instagram.com/er_kesh_kumar/';
const TWITTER_DEFAULT = 'https://x.com/Keshkumar579070';

const OFF_TOPIC_OR_UNLISTED_WORDS = [
  'favourite food', 'favorite food', 'favourite colour', 'favorite color',
  'favourite color', 'favorite colour', 'favourite movie', 'favorite movie',
  'favourite song', 'favorite song', 'favourite place', 'favorite place',
  'favourite', 'favorite', 'pasandida', 'pasandeeda', 'पसंदीदा',
  'salary', 'ctc', 'expected pay', 'expected salary', 'package', 'hourly rate', 'charges', 'fees', 'price', 'pricing', 'वेतन',
  'how old are you', 'your age', 'your birthday', 'date of birth', 'birthday',
  'umar', 'उम्र', 'जन्मदिन', 'age kya',
  'married', 'marriage', 'wife', 'husband', 'kids', 'children', 'girlfriend', 'boyfriend', 'shaadi',
  'शादी', 'शादीशुदा', 'बच्चे',
  'your hobby', 'your hobbies', 'hobby', 'hobbies', 'shauk',
  'home address', 'street address', 'ghar kahan',
  'religion', 'caste', 'gotra', 'political', 'politics',
];

const SELF_DEFLECTIONS = [
  "i'm an ai", 'i am an ai', "i'm kesh's ai", "i am kesh's ai",
  "i'm an assistant", 'i am an assistant', 'as an ai', 'i am an ai assistant',
  "i'm a chatbot", 'i am a chatbot', 'main ek ai', 'मैं एक ai', 'मैं एक एआई',
  'ai assistant hoon', 'ai असिस्टेंट', 'ai सहायक',
];

function isDevanagari(text: string): boolean {
  return /[\u0900-\u097F]/.test(text || '');
}

function looksLikeHinglish(text: string): boolean {
  const words = new Set((text || '').toLowerCase().match(/[a-z]+/g) || []);
  const hinglish = [
    'aap', 'aapka', 'aapki', 'aapke', 'tum', 'tumhara', 'kya', 'kaun',
    'kaunse', 'kaunsi', 'kaunsa', 'hai', 'hain', 'ho', 'hoga', 'karo',
    'karte', 'karta', 'karti', 'kaise', 'kaisa', 'kaisi', 'kahan', 'kaha',
    'kitna', 'kitne', 'kitni', 'batao', 'bata', 'bataiye', 'chahiye',
    'nahi', 'nahin', 'mera', 'meri', 'mere', 'hum', 'aapko', 'tumhe',
    'kab', 'kyun', 'kyu', 'acha', 'accha', 'theek', 'thik', 'bhai', 'baare',
    'ke', 'mein', 'ko', 'se', 'par', 'pe', 'aur', 'kuch',
  ];
  return hinglish.some((w) => words.has(w));
}

function isPersonalOrUnlistedQuestion(text: string): boolean {
  const low = (text || '').toLowerCase();
  return OFF_TOPIC_OR_UNLISTED_WORDS.some((w) => low.includes(w));
}

function getContactBlock() {
  const profile = store.profiles.find((p) => p.role === 'admin') || store.profiles[0];
  const phone = profile?.phone || CONTACT_PHONE;
  const email = CONTACT_EMAIL;
  const linkedin = store.links.find((l) => l.icon === 'linkedin')?.url || profile?.linkedin || LINKEDIN_DEFAULT;
  const github = store.links.find((l) => l.icon === 'github')?.url || profile?.github || GITHUB_DEFAULT;
  const instagram = store.links.find((l) => l.icon === 'instagram')?.url || INSTAGRAM_DEFAULT;
  const twitter = store.links.find((l) => l.icon === 'twitter')?.url || TWITTER_DEFAULT;
  const location = profile?.location || 'Faridabad, Haryana';
  return { profile, phone, email, linkedin, github, instagram, twitter, location };
}

function unlistedFallback(userMessage: string): string {
  const { phone, email } = getContactBlock();
  if (isDevanagari(userMessage)) {
    return `यह जानकारी इस पोर्टफोलियो वेबसाइट पर उपलब्ध नहीं है, इसलिए मैं गलत अनुमान नहीं लगाऊँगा। अधिक जानकारी के लिए आप केश कुमार से सीधे **${phone}** (फ़ोन/WhatsApp) या **${email}** पर संपर्क कर सकते हैं।`;
  }
  if (looksLikeHinglish(userMessage)) {
    return `Yeh information website ke portfolio content mein available nahi hai, isliye main galat reply nahi dunga. Aap seedhe Kesh Kumar se **${phone}** (Call/WhatsApp) ya **${email}** par connect kar sakte hain.`;
  }
  return `I don't have that information in the portfolio website content, so I won't guess. You can connect directly with Kesh Kumar at **${phone}** (Call/WhatsApp) or **${email}**.`;
}

export function buildKnowledge(): string {
  const { profile, phone, email, linkedin, github, instagram, twitter, location } = getContactBlock();
  const lines: string[] = [];

  lines.push(`NAME: ${profile?.full_name || 'Kesh Kumar'}`);
  lines.push(`ROLE: ${profile?.tagline || 'Full Stack Developer | Angular, React, Python (Django), MySQL'}`);
  lines.push(`LOCATION: ${location}`);

  const siteMap: Record<string, string> = {};
  for (const sc of store.siteContent) {
    siteMap[`${sc.page}.${sc.key}`] = sc.value;
  }

  if (siteMap['home.hero_description']) {
    lines.push(`SUMMARY: ${siteMap['home.hero_description']}`);
  }
  if (siteMap['home.about_preview']) {
    lines.push(`OVERVIEW: ${siteMap['home.about_preview']}`);
  }
  if (siteMap['about.paragraph_1'] || siteMap['about.paragraph_2'] || siteMap['about.paragraph_3']) {
    lines.push(
      'ABOUT DETAILS:',
      siteMap['about.paragraph_1'] || '',
      siteMap['about.paragraph_2'] || '',
      siteMap['about.paragraph_3'] || '',
    );
  }
  if (siteMap['about.focus_text']) {
    lines.push(`CURRENT FOCUS: ${siteMap['about.focus_text']}`);
  }

  if (profile?.years_experience) {
    lines.push(`YEARS OF EXPERIENCE: ${profile.years_experience} years (including 6-month internship)`);
  }
  if (profile?.clients_satisfied) {
    lines.push(`CLIENT PROJECTS DELIVERED: ${profile.clients_satisfied}+`);
  }

  lines.push('', 'CONTACT & SOCIAL LINKS:');
  lines.push(`- Phone / WhatsApp: ${phone}`);
  lines.push(`- Email: ${email}`);
  lines.push(`- LinkedIn: ${linkedin}`);
  lines.push(`- GitHub: ${github}`);
  lines.push(`- Instagram: ${instagram}`);
  lines.push(`- Twitter / X: ${twitter}`);
  for (const l of store.links) {
    if (!['linkedin', 'github', 'instagram', 'twitter'].includes(l.icon)) {
      lines.push(`- ${l.platform}: ${l.url}`);
    }
  }

  const primaryResume = store.resumes.find((r) => r.is_primary) || store.resumes[0];
  if (primaryResume) {
    lines.push(`- Resume PDF: ${primaryResume.title} (available via the "Download Resume" button on the site and app)`);
  }

  if (store.skills.length) {
    const groups: Record<string, string[]> = {};
    for (const s of [...store.skills].sort((a, b) => a.order - b.order)) {
      const cat = SKILL_CATEGORY_LABELS[s.category] || s.category;
      (groups[cat] ||= []).push(`${s.name} (${s.proficiency}%)`);
    }
    lines.push('', 'SKILLS (by category):');
    for (const [cat, names] of Object.entries(groups)) {
      lines.push(`- ${cat}: ${names.join(', ')}`);
    }
    if (siteMap['skills.closing_text']) lines.push(`- Summary: ${siteMap['skills.closing_text']}`);
  }

  lines.push('', 'WORK EXPERIENCE:');
  for (const e of [...store.experience].sort((a, b) => a.order - b.order)) {
    lines.push(`- ${e.role} at ${e.company} (${e.start_date} to ${e.is_current ? 'Present' : e.end_date || 'N/A'})`);
    if (e.description) lines.push(`  Details: ${e.description}`);
  }
  if (siteMap['experience.closing_text']) lines.push(`Experience summary: ${siteMap['experience.closing_text']}`);

  lines.push('', `PROJECTS (${store.projects.length} total):`);
  [...store.projects]
    .sort((a, b) => a.order - b.order)
    .forEach((p, idx) => {
      lines.push(`${idx + 1}. ${p.title} [${p.project_type.toUpperCase()} | ${p.status}]`);
      if (p.description) lines.push(`   Description: ${p.description}`);
      if (p.tech_stack) lines.push(`   Tech stack: ${p.tech_stack}`);
      if (p.live_url) lines.push(`   Live URL: ${p.live_url}`);
      if (p.repo_url) lines.push(`   Repo URL: ${p.repo_url}`);
    });

  lines.push('', 'EDUCATION:');
  for (const ed of [...store.education].sort((a, b) => a.order - b.order)) {
    const period = [ed.start_year, ed.end_year].filter(Boolean).join(' - ');
    lines.push('- ' + [ed.degree, ed.institute, ed.location, period, ed.score].filter(Boolean).join(' | '));
  }

  lines.push('', 'CERTIFICATIONS & ACHIEVEMENTS:');
  for (const c of store.certificates) {
    lines.push(`- ${c.title}${c.date ? ` (${c.date})` : ''}${c.description ? ` - Issued by ${c.description}` : ''}`);
  }

  const activeFaqs = store.faqs.filter((f) => f.is_active);
  if (activeFaqs.length) {
    lines.push('', 'FREQUENTLY ASKED QUESTIONS:');
    for (const f of activeFaqs) {
      lines.push(`- Q: ${f.question}`);
      lines.push(`  A: ${f.answer}`);
    }
  }

  return lines.join('\n');
}

function findMentionedProject(query: string) {
  const q = query.toLowerCase();
  const sorted = [...store.projects].sort((a, b) => a.order - b.order);
  for (const p of sorted) {
    const tokens = p.title
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 3 && !['website', 'portal', 'system', 'technologies', 'solutions', 'reality', 'mobile', 'app'].includes(t));
    if (tokens.some((tok) => q.includes(tok))) {
      return p;
    }
  }
  return null;
}

function findMentionedSkills(query: string) {
  const q = query.toLowerCase();
  return store.skills.filter((s) => {
    const name = s.name.toLowerCase();
    if (q.includes(name)) return true;
    const parts = name.split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
    return parts.length === 1 && new RegExp(`\\b${parts[0]}\\b`, 'i').test(q);
  });
}

function localKnowledgeAnswer(userMessage: string): string {
  if (isPersonalOrUnlistedQuestion(userMessage)) {
    return unlistedFallback(userMessage);
  }

  const q = (userMessage || '').toLowerCase().trim();
  const { profile, phone, email, linkedin, github, instagram, twitter, location } = getContactBlock();
  const hindi = isDevanagari(userMessage);
  const hinglish = looksLikeHinglish(userMessage);

  // 1. Specific project lookup first (so asking about "Carsauda" or "EBCAS" gives exact facts)
  const matchedProject = findMentionedProject(q);
  if (matchedProject) {
    const parts = [
      `**${matchedProject.title}** (${matchedProject.project_type === 'app' ? 'App' : 'Web'} · ${matchedProject.status.replace('_', ' ')})`,
      matchedProject.description,
      `Tech stack: **${matchedProject.tech_stack}**`,
    ];
    if (matchedProject.live_url) parts.push(`Live link: ${matchedProject.live_url}`);
    if (matchedProject.repo_url) parts.push(`Repository: ${matchedProject.repo_url}`);
    return parts.join('\n');
  }

  // 2. Social media / Instagram / Twitter / X / LinkedIn / GitHub
  if (/(instagram|insta|twitter|\bx\.com\b|\bx\b|social|follow|linkedin|github)/.test(q)) {
    const matchedLinks: string[] = [];
    if (/(instagram|insta)/.test(q) && instagram) matchedLinks.push(`- Instagram: ${instagram}`);
    if (/(twitter|\bx\.com\b|\bx\b)/.test(q) && twitter) matchedLinks.push(`- Twitter / X: ${twitter}`);
    if (/linkedin/.test(q) && linkedin) matchedLinks.push(`- LinkedIn: ${linkedin}`);
    if (/github/.test(q) && github) matchedLinks.push(`- GitHub: ${github}`);

    if (matchedLinks.length === 1) {
      return hinglish
        ? `Kesh Kumar ka profile link yeh hai:\n${matchedLinks[0]}`
        : hindi
          ? `केश कुमार का प्रोफ़ाइल लिंक:\n${matchedLinks[0]}`
          : `You can connect with Kesh Kumar here:\n${matchedLinks[0]}`;
    }
    if (matchedLinks.length > 1) {
      return hinglish
        ? `Kesh Kumar ke profile links yeh hain:\n${matchedLinks.join('\n')}`
        : hindi
          ? `केश कुमार के प्रोफ़ाइल लिंक:\n${matchedLinks.join('\n')}`
          : `Here are Kesh Kumar's requested social links:\n${matchedLinks.join('\n')}`;
    }
    return `Here are Kesh Kumar's verified social & developer profiles:\n- LinkedIn: ${linkedin}\n- GitHub: ${github}\n- Instagram: ${instagram}\n- Twitter / X: ${twitter}`;
  }

  // 3. Resume / CV download question
  if (/(resume|cv|biodata)/.test(q)) {
    const resTitle = (store.resumes.find((r) => r.is_primary) || store.resumes[0])?.title || 'Kesh Kumar - Full Stack Developer Resume';
    return hinglish
      ? `Aap website ya mobile app par **Download Resume** button par click karke **${resTitle}** (PDF) download kar sakte hain. Direct connect karne ke liye ${phone} ya ${email} par contact karein.`
      : `You can download **${resTitle}** (PDF) directly using the **Download Resume** button on the Home, About, or Footer sections. For anything else, reach Kesh at ${phone} or ${email}.`;
  }

  // 4. Direct FAQ overlap match (require strong overlap so random queries don't misfire)
  const stopWords = new Set(['what', 'your', 'with', 'work', 'have', 'this', 'that', 'from', 'does', 'when', 'where', 'about', 'kesh']);
  for (const f of store.faqs.filter((item) => item.is_active)) {
    const keywords = f.question
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 3 && !stopWords.has(w));
    const hits = keywords.filter((kw) => q.includes(kw)).length;
    if (hits >= 2 || (keywords.length === 1 && hits === 1 && q.includes(keywords[0]))) {
      return f.answer;
    }
  }

  // 5. Greeting
  if (/^(hi+|hello+|hey+|namaste|hola|good\s+(morning|afternoon|evening))[!.\s]*$/i.test(q)) {
    if (hindi) return `नमस्ते! मैं ${profile?.full_name || 'Kesh Kumar'} के पोर्टफोलियो से जुड़ी जानकारी देने के लिए हूँ। आप उनके प्रोजेक्ट्स, स्किल्स, अनुभव, शिक्षा, सर्टिफिकेट्स या संपर्क विवरण के बारे में पूछ सकते हैं।`;
    if (hinglish) return `Namaste! Main ${profile?.full_name || 'Kesh Kumar'} ki website ke content ke base par help karta hoon. Aap unke projects, skills, experience, education, certificates ya contact info ke baare mein pooch sakte hain.`;
    return `Hi! I answer questions based on ${profile?.full_name || 'Kesh Kumar'}'s portfolio content — feel free to ask about his projects, skills, work experience, education, certificates, or contact details.`;
  }

  // 6. Specific skill mentions
  const matchedSkills = findMentionedSkills(q);
  if (matchedSkills.length > 0) {
    const summary = matchedSkills.map((s) => `**${s.name}** (${s.proficiency}%)`).join(', ');
    return hinglish
      ? `Haan, Kesh ke portfolio skills mein ${summary} shamil hai.`
      : `Yes, Kesh's portfolio includes ${summary}. Feel free to check the Skills page for the complete stack (${store.skills.length} skills listed).`;
  }

  // 7. General Projects query
  if (/(project|portfolio|built|work|kaam|banaya|app|website)/.test(q)) {
    const list = [...store.projects]
      .sort((a, b) => a.order - b.order)
      .slice(0, 6)
      .map((p, i) => `${i + 1}. **${p.title}** (${p.tech_stack}) — ${p.description}`)
      .join('\n');
    if (hinglish) {
      return `Kesh ne ${store.projects.length} projects deliver kiye hain. Kuch pramukh projects yeh hain:\n${list}`;
    }
    if (hindi) {
      return `केश ने ${store.projects.length} प्रोजेक्ट्स पर काम किया है। मुख्य प्रोजेक्ट्स:\n${list}`;
    }
    return `Kesh has ${store.projects.length} projects listed on his portfolio across healthcare, automotive, government, real estate, insurance automation, and mobile:\n${list}`;
  }

  // 8. General Skills query
  if (/(skill|tech|stack|language|framework|tool|automation|testing|seo)/.test(q)) {
    const names = store.skills.map((s) => s.name).join(', ');
    if (hinglish) return `Kesh ki portfolio skills yeh hain: ${names}.`;
    return `Kesh works across these listed skills: ${names}.`;
  }

  // 9. Experience query
  if (/(experience|job|company|vartulz|urgent|career|role|intern|months|years)/.test(q)) {
    const items = store.experience
      .map((e, i) => `${i + 1}. **${e.role}** at **${e.company}** (${e.start_date} – ${e.is_current ? 'Present' : e.end_date}) — ${e.description}`)
      .join('\n');
    return `Kesh has ${profile?.years_experience || 2} years of hands-on experience (including a 6-month internship):\n${items}`;
  }

  // 10. Education query
  if (/(education|degree|college|btech|b\.tech|school|cgpa|study|aktu|10th|12th|marks|percentage)/.test(q)) {
    const items = store.education
      .map((ed, i) => `${i + 1}. **${ed.degree}** — ${ed.institute} (${ed.start_year}–${ed.end_year}, ${ed.score})`)
      .join('\n');
    return `Here is Kesh's education background:\n${items}`;
  }

  // 11. Certifications / Achievements query
  if (/(certif|achiev|award|internshala|ye foundation)/.test(q)) {
    const items = store.certificates
      .map((c, i) => `${i + 1}. **${c.title}** — ${c.description} (${c.date})`)
      .join('\n');
    return `Kesh's certificates & achievements include:\n${items}`;
  }

  // 12. Contact / location / connect query
  if (/(contact|phone|email|whatsapp|call|reach|hire|number|location|where|connect|talk)/.test(q)) {
    return hinglish
      ? `Aap ${profile?.full_name || 'Kesh Kumar'} se directly connect kar sakte hain:\n- Phone / WhatsApp: **${phone}**\n- Email: **${email}**\n- Location: ${location}\n- LinkedIn: ${linkedin}\n- Instagram: ${instagram}\n- Twitter / X: ${twitter}`
      : `You can connect with ${profile?.full_name || 'Kesh Kumar'} directly:\n- Phone / WhatsApp: **${phone}**\n- Email: **${email}**\n- Location: ${location}\n- LinkedIn: ${linkedin}\n- Instagram: ${instagram}\n- Twitter / X: ${twitter}`;
  }

  // 13. Who / About query
  if (/(who|about|name|kesh|intro|summary|batao)/.test(q)) {
    return `${profile?.full_name || 'Kesh Kumar'} is a **Full Stack Developer** based in ${location} with 2 years of hands-on experience (including a 6-month internship) and 10+ client projects delivered across Angular, React, React Native, Python (Django) and MySQL.`;
  }

  // 14. Anything else NOT covered by the portfolio knowledge base -> never guess, provide contact details
  return unlistedFallback(userMessage);
}

export async function generateChatReply(
  userMessage: string,
  history: Array<{ role: string; content: string }>,
): Promise<string> {
  if (isPersonalOrUnlistedQuestion(userMessage)) {
    return unlistedFallback(userMessage);
  }

  const apiKey = (process.env.OPENROUTER_API_KEY || '').trim();
  if (!apiKey) {
    return localKnowledgeAnswer(userMessage);
  }

  const { phone, email, linkedin, instagram, twitter } = getContactBlock();
  const knowledge = buildKnowledge();
  const systemPrompt = `You are the portfolio assistant on Kesh Kumar's personal website and mobile app.
STRICT RULES:
1. Answer ONLY using facts explicitly stated in the PORTFOLIO KNOWLEDGE BASE below. Never guess, invent, assume, or add outside knowledge.
2. Do NOT answer general trivia, coding tutorials, or questions about facts missing from the knowledge base (such as personal life, salary expectations, or unlisted skills).
3. Whenever requested information is NOT present in the knowledge base, politely state that the information is not listed in the portfolio and share Kesh's contact details so the visitor can connect directly:
   - Phone / WhatsApp: ${phone}
   - Email: ${email}
   - Instagram: ${instagram}
   - Twitter / X: ${twitter}
   - LinkedIn: ${linkedin}
4. Reply concisely and accurately in the same language as the visitor (English, Hindi, or Hinglish).

PORTFOLIO KNOWLEDGE BASE:
${knowledge}`;

  const messages = [
    { role: 'system', content: systemPrompt },
    ...history
      .filter((m) => (m.role === 'user' || m.role === 'assistant') && m.content)
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content })),
    { role: 'user', content: userMessage },
  ];

  const models = [
    'nvidia/nemotron-3-super-120b-a12b:free',
    'qwen/qwen3.8-27b:free',
    'google/gemma-4-31b-it:free',
    'google/gemini-2.5-flash',
  ];

  for (const model of models) {
    try {
      const resp = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'X-Title': process.env.OPENROUTER_SITE_NAME || 'Portfolio AI Assistant',
        },
        body: JSON.stringify({ model, messages, max_tokens: 400, temperature: 0.15 }),
        signal: AbortSignal.timeout(15000),
      });
      if (!resp.ok) continue;
      const data = (await resp.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const reply = (data.choices?.[0]?.message?.content || '').trim();
      if (reply) {
        const low = reply.toLowerCase();
        if (isPersonalOrUnlistedQuestion(userMessage) && SELF_DEFLECTIONS.some((p) => low.includes(p))) {
          return unlistedFallback(userMessage);
        }
        return reply;
      }
    } catch {
      // Try next fallback model
    }
  }

  return localKnowledgeAnswer(userMessage);
}
