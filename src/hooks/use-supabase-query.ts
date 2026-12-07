"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getStoredSession, hasSupabaseConfig, supabaseRequest } from "@/lib/supabase";

type QueryOptions = { enabled?: boolean; intervalMs?: number };

export function useSupabaseQuery<T>(path: string, fallback: T, options: QueryOptions = {}) {
  const enabled = options.enabled ?? true;
  const intervalMs = options.intervalMs ?? 10000;
  const canQuery = Boolean(enabled && hasSupabaseConfig && path);
  const [data, setData] = useState<T>(fallback);
  const [loading, setLoading] = useState<boolean>(canQuery);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    if (!canQuery) {
      if (mountedRef.current) setLoading(false);
      return;
    }
    if (mountedRef.current) setLoading(true);
    try {
      const nextData = await supabaseRequest<T>(path, {}, getStoredSession()?.access_token);
      if (mountedRef.current) {
        setData(nextData);
        setError(null);
      }
    } catch (requestError) {
      if (mountedRef.current) {
        setError(requestError instanceof Error ? requestError.message : "Unable to load live data.");
      }
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [canQuery, path]);

  useEffect(() => {
    void refresh();
    if (!canQuery) return undefined;
    const timer = window.setInterval(() => void refresh(), intervalMs);
    const onSessionChange = () => void refresh();
    window.addEventListener("supabase-session-changed", onSessionChange);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("supabase-session-changed", onSessionChange);
    };
  }, [canQuery, intervalMs, refresh]);

  return { data, loading, error, refresh, refetch: refresh };
}
