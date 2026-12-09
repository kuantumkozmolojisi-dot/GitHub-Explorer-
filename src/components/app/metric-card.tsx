"use client";

import { useEffect, useState } from "react";
import { LOCAL_ARCHIVE_CHANGED, readLocalArchive } from "@/lib/research/local-archive";

export function MetricCard({
  label,
  value,
  hint,
  icon,
  source
}: {
  label: string;
  value: string;
  hint: string;
  icon: string;
  source?: "local-archive";
}) {
  const [localCount, setLocalCount] = useState<number | null>(null);

  useEffect(() => {
    if (source !== "local-archive") return;
    const sync = () => setLocalCount(readLocalArchive().length);
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener(LOCAL_ARCHIVE_CHANGED, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(LOCAL_ARCHIVE_CHANGED, sync);
    };
  }, [source]);

  return (
    <article className="metric-card">
      <div className="metric-topline">
        <span className="metric-icon">{icon}</span>
        <span className="metric-hint">{hint}</span>
      </div>
      <div className="metric-value">{source === "local-archive" && localCount !== null ? String(localCount) : value}</div>
      <div className="metric-label">{label}</div>
    </article>
  );
}
