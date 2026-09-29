"use client";

import { useCallback, useEffect, useState } from "react";
import { getStoredSession, hasSupabaseConfig, supabaseRequest } from "@/lib/supabase";

type QueryOptions = { enabled?: boolean; intervalMs?: number };

export function useSupabaseQuery<T>(path: string, fallback: T, options: QueryOptions = {}) {
  const enabled = options.enabled ?? true;
  const intervalMs = options.intervalMs ?? 10000;
  const [data, setData] = useState<T>(fallback);
  const [loading, setLoading] = useState(enabled && hasSupabaseConfig);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!enabled || !hasSupabaseConfig || !path) return;
    setLoading(true);
    try {
      const nextData = await supabaseRequest<T>(path, {}, getStoredSession()?.access_token);
      setData(nextData);
      setError(null);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to load live data.");
    } finally {
      setLoading(false);
    }
  }, [enabled, path]);

  useEffect(() => {
    void refresh();
    if (!enabled || !hasSupabaseConfig || !path) return undefined;
    const timer = window.setInterval(() => void refresh(), intervalMs);
    const onSessionChange = () => void refresh();
    window.addEventListener("supabase-session-changed", onSessionChange);
    return () => { window.clearInterval(timer); window.removeEventListener("supabase-session-changed", onSessionChange); };
  }, [enabled, intervalMs, path, refresh]);

  return { data, loading, error, refresh };
}
