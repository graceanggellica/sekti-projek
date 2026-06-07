"use client";

import { useMemo } from "react";

import { Stack, SimpleGrid, Alert, Text } from "@mantine/core";
import { IconAlertCircle } from "@tabler/icons-react";
import UserActivityChart from "@/components/dosen-dashboard/UserActivityChart";
import XapiTopItemsChart from "@/components/dosen-dashboard/XapiTopItemsChart";
import XapiSummaryCards from "@/components/dosen-dashboard/XapiSummaryCards";
import { useXapiOverview } from "@/hooks/dosenDashboard/useXapiOverview";

export default function AnalyticsPage() {
  const filters = useMemo(() => ({ days: 14 }), []);
  const { data, loading, error } = useXapiOverview(filters);

  const activityData =
    data.activityTrend?.map((item) => ({
      date: item.date,
      count: item.count,
    })) ?? [];

  const timeDescription = data.timeRange ? `Interaksi dalam ${data.timeRange.days} hari terakhir` : "Interaksi dalam 14 hari terakhir";

  const formatVerb = (url) => {
    if (!url) return "Lainnya";
    const parts = url.split("/");
    const last = parts[parts.length - 1];
    return last.charAt(0).toUpperCase() + last.slice(1).replace(/-/g, " ");
  };

  const formatObject = (url) => {
    if (!url) return "Lainnya";
    try {
      if (url.startsWith("http")) {
        const u = new URL(url);
        let p = u.pathname;
        if (p.startsWith("/auth/dashboard/workspace")) return "Tugas Coding";
        if (p.startsWith("/auth/dashboard/course")) return "Materi / Kuis";
        if (p.startsWith("/auth/dashboard")) return "Halaman Dashboard Utama";
        if (p.startsWith("/profile")) return "Halaman Profil";
        if (u.hash) p += ` ${u.hash}`;
        return p === "/" ? "Beranda" : p;
      }
      return url.length > 40 ? url.substring(0, 40) + "..." : url;
    } catch {
      return url.length > 40 ? url.substring(0, 40) + "..." : url;
    }
  };

  const verbChartData = (data.topVerbs || []).map((item) => ({
    label: formatVerb(item.id),
    value: item.count,
  }));

  const objectChartData = (data.topObjects || []).map((item) => ({
    label: formatObject(item.id),
    value: item.count,
  }));

  return (
    <Stack gap="md">
      {error ? (
        <Alert icon={<IconAlertCircle size={16} />} color="red" title="Gagal memuat analitik">
          {error}
        </Alert>
      ) : null}

      <UserActivityChart data={activityData} loading={loading} description={timeDescription} />

      <XapiSummaryCards resultSummary={data.resultSummary} durationSummary={data.durationSummary} />

      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="lg">
        <XapiTopItemsChart data={verbChartData} loading={loading} title="Top Verb xAPI" description="Jenis interaksi (klik, mulai, selesai, dll)" color="#0D9488" />
        <XapiTopItemsChart data={objectChartData} loading={loading} title="Top Object xAPI" description="Halaman atau fitur yang sering dikunjungi" color="#14B8A6" />
      </SimpleGrid>

      {!loading && !error && activityData.length === 0 ? (
        <Text size="sm" c="dimmed">
          Tidak ditemukan aktivitas xAPI pada periode ini.
        </Text>
      ) : null}
    </Stack>
  );
}
