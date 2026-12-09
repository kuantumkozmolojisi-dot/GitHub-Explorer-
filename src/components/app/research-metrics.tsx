"use client";

import { useCallback, useEffect, useState } from "react";
import { MetricCard } from "@/components/app/metric-card";
import { LOCAL_ARCHIVE_CHANGED, readLocalArchive } from "@/lib/research/local-archive";

type CatalogStats = {
  totalCount?: number;
  technicalCount?: number;
  translatedReadmeCount?: number;
};

export function ResearchMetrics() {
  const [stats, setStats] = useState<CatalogStats>({});
  const [localCount, setLocalCount] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/catalog?limit=1", { cache: "no-store" });
      if (!response.ok) return;
      const payload = await response.json() as CatalogStats;
      setStats(payload);
    } catch {
      // The dashboard keeps its last known values if the catalog is briefly unavailable.
    }
  }, []);

  useEffect(() => {
    const syncLocal = () => setLocalCount(readLocalArchive().length);
    const initial = window.setTimeout(() => {
      syncLocal();
      void load();
    }, 0);
    const interval = window.setInterval(() => void load(), 20000);
    window.addEventListener("focus", load);
    window.addEventListener("storage", syncLocal);
    window.addEventListener(LOCAL_ARCHIVE_CHANGED, syncLocal);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
      window.removeEventListener("focus", load);
      window.removeEventListener("storage", syncLocal);
      window.removeEventListener(LOCAL_ARCHIVE_CHANGED, syncLocal);
    };
  }, [load]);

  const format = (value: number | undefined) => new Intl.NumberFormat("tr-TR").format(value ?? 0);

  return (
    <section className="metric-grid" aria-label="Araştırma kataloğu istatistikleri">
      <MetricCard label="Ortak katalog" value={format(stats.totalCount)} hint="Tüm kullanıcıların keşifleri" icon="▦" />
      <MetricCard label="Teknik profili kayıtlı" value={format(stats.technicalCount)} hint="Kaynak dosyaları incelendi" icon="⌘" />
      <MetricCard label="Türkçe README" value={format(stats.translatedReadmeCount)} hint="Çevrilip ortak kataloğa kaydedildi" icon="文" />
      <MetricCard label="Bu cihazda kaydedilen" value={localCount === null ? "…" : format(localCount)} hint="Yalnızca bu tarayıcı" icon="▣" />
    </section>
  );
}
