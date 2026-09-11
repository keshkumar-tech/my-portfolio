import { useEffect, useState } from 'react';
import api from '../api/axios';

export default function useSiteContent(page, defaults) {
  const [content, setContent] = useState(defaults);

  useEffect(() => {
    api.get(`/site-content/?page=${page}`).then((r) => {
      const map = { ...defaults };
      r.data.forEach((c) => {
        if (c.value) map[c.key] = c.value;
      });
      setContent(map);
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  return content;
}