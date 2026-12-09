import { useEffect, useState } from 'react';
import type { CatalogData } from '../types';

export function useCatalog() {
  const [catalog, setCatalog] = useState<CatalogData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('./data/catalog.json')
      .then((res) => {
        if (!res.ok) throw new Error(`無法載入影音目錄 (${res.status})`);
        return res.json();
      })
      .then((data: CatalogData) => {
        if (active) {
          setCatalog(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : '載入資料時發生錯誤');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return { catalog, loading, error };
}
