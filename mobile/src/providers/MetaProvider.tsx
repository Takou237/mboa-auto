import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
import { storageService } from '../services/storage';
import { vehicleService } from '../services/vehicleService';
import type { MetaFilters } from '../types';

interface MetaContextValue {
  meta: MetaFilters | null;
  metaLoading: boolean;
  metaError: string | null;
  refreshMeta: () => Promise<void>;
}

const MetaContext = createContext<MetaContextValue | undefined>(undefined);

export function MetaProvider({ children }: { children: React.ReactNode }) {
  const [meta, setMeta] = useState<MetaFilters | null>(null);
  const [metaLoading, setMetaLoading] = useState(true);
  const [metaError, setMetaError] = useState<string | null>(null);
  const metaRef = useRef<MetaFilters | null>(null);
  const metaErrorRef = useRef<string | null>(null);

  const refreshMeta = useCallback(async () => {
    setMetaLoading(true);
    try {
      const data = await vehicleService.getMetaFilters();
      if (data && Array.isArray(data.brands)) {
        metaRef.current = data;
        metaErrorRef.current = null;
        setMeta(data);
        setMetaError(null);
        await storageService.setMetaCache(data);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Connexion au serveur impossible.';
      metaErrorRef.current = msg;
      setMetaError(msg);
    } finally {
      setMetaLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    storageService.getMetaCache().then((cached) => {
      if (mounted && cached && !metaRef.current) {
        metaRef.current = cached;
        setMeta(cached);
      }
    });
    refreshMeta();
    return () => {
      mounted = false;
    };
  }, [refreshMeta]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && (!metaRef.current || metaErrorRef.current)) {
        refreshMeta();
      }
    });
    return () => sub.remove();
  }, [refreshMeta]);

  const value = useMemo(
    () => ({ meta, metaLoading, metaError, refreshMeta }),
    [meta, metaLoading, metaError, refreshMeta],
  );

  return <MetaContext.Provider value={value}>{children}</MetaContext.Provider>;
}

export function useMeta(): MetaContextValue {
  const ctx = useContext(MetaContext);
  if (!ctx) throw new Error('useMeta must be used inside MetaProvider');
  return ctx;
}
