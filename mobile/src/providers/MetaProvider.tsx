import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { vehicleService } from '../services/vehicleService';
import type { MetaFilters } from '../types';

interface MetaContextValue {
  meta: MetaFilters | null;
  refreshMeta: () => Promise<void>;
}

const MetaContext = createContext<MetaContextValue | undefined>(undefined);

export function MetaProvider({ children }: { children: React.ReactNode }) {
  const [meta, setMeta] = useState<MetaFilters | null>(null);

  const refreshMeta = useCallback(async () => {
    try {
      const data = await vehicleService.getMetaFilters();
      setMeta(data);
    } catch {
      // ignore offline
    }
  }, []);

  useEffect(() => {
    refreshMeta();
  }, [refreshMeta]);

  const value = useMemo(() => ({ meta, refreshMeta }), [meta, refreshMeta]);

  return <MetaContext.Provider value={value}>{children}</MetaContext.Provider>;
}

export function useMeta(): MetaContextValue {
  const ctx = useContext(MetaContext);
  if (!ctx) throw new Error('useMeta must be used inside MetaProvider');
  return ctx;
}
