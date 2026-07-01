import { useEffect, useMemo, useState } from "react";

const DEFAULT_RESPONSE = {
  timeRange: null,
  activityTrend: [],
  topVerbs: [],
  topObjects: [],
  resultSummary: null,
  durationSummary: null,
};

function buildQuery(params = {}) {
  const search = new URLSearchParams();
  if (params.days) search.set("days", String(params.days));
  if (params.className) search.set("class", params.className);
  if (params.week) search.set("week", params.week);
  if (params.verb) search.set("verb", params.verb);
  const query = search.toString();
  return query ? `/api/dosen-dashboard/xapi/overview?${query}` : "/api/dosen-dashboard/xapi/overview";
}

export function useXapiOverview(filters = {}) {
  const [data, setData] = useState(DEFAULT_RESPONSE);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const queryKey = useMemo(() => JSON.stringify(filters ?? {}), [filters]);
  const endpoint = useMemo(() => buildQuery(filters), [queryKey]);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(endpoint, { signal: controller.signal });
        if (!response.ok) {
          const payload = await response.json().catch(() => ({}));
          throw new Error(payload.error || "Gagal memuat analitik xAPI");
        }
        const payload = await response.json();
        setData({
          timeRange: payload.timeRange ?? null,
          activityTrend: payload.activityTrend ?? [],
          topVerbs: payload.topVerbs ?? [],
          topObjects: payload.topObjects ?? [],
          resultSummary: payload.resultSummary ?? null,
          durationSummary: payload.durationSummary ?? null,
        });
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Gagal memuat analitik xAPI");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    load();

    return () => controller.abort();
  }, [endpoint]);

  return { data, loading, error };
}

