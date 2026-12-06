import { useEffect, useState } from 'react';
import api, { API_BASE } from '../api/axios';

const DEFAULT_RESUME_PATH = '/media/resumes/Kesh_Kumar_Full_Stack_Developer.pdf';
const DEFAULT_RESUME_TITLE = 'Kesh Kumar — Full Stack Developer Resume';

export function resolveMediaUrl(filePath) {
  if (!filePath) return null;
  if (/^https?:\/\//i.test(filePath)) return filePath;
  const origin = API_BASE.replace(/\/api\/?$/, '');
  return `${origin}${filePath.startsWith('/') ? '' : '/'}${filePath}`;
}

export function extractPdfFileName(url, fallback = 'Kesh_Kumar_Full_Stack_Developer.pdf') {
  if (!url) return fallback;
  const raw = url.split('?')[0].split('/').pop() || '';
  try {
    const decoded = decodeURIComponent(raw).trim();
    if (!decoded) return fallback;
    return decoded.toLowerCase().endsWith('.pdf') ? decoded : `${decoded}.pdf`;
  } catch {
    return raw || fallback;
  }
}

export function appendDownloadFlag(url) {
  if (!url || !url.includes('/media/')) return url;
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}download=1`;
}

/**
 * Fetches the active primary resume (with guaranteed fallback to the seeded
 * updated PDF resume so Download Resume buttons always work reliably).
 */
export default function usePrimaryResume() {
  const [resume, setResume] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get('/resumes/')
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res.data) ? res.data : [];
        const primary = list.find((r) => r.is_primary) || list[0] || null;
        if (primary) setResume(primary);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const resumeUrl = resolveMediaUrl(resume?.file || DEFAULT_RESUME_PATH);
  const resumeTitle = resume?.title || DEFAULT_RESUME_TITLE;
  const fileName = extractPdfFileName(resumeUrl);

  return { resume, resumeUrl, resumeTitle, fileName };
}
