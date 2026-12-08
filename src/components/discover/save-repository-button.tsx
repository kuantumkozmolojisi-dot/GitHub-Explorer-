"use client";

import { useEffect, useState } from "react";

type SaveProps = {
  repository: {
    full_name: string; html_url: string; description: string | null; language: string | null;
    stargazers_count: number; forks_count: number; license: { spdx_id: string | null } | null;
  };
};

export function SaveRepositoryButton({ repository }: SaveProps) {
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function loadSavedState() {
      try {
        const response = await fetch("/api/saved", { cache: "no-store", signal: controller.signal });
        if (!response.ok) return;
        const payload = await response.json() as { repositories?: Array<{ repo_full_name: string }> };
        setSaved((payload.repositories ?? []).some((item) => item.repo_full_name.toLowerCase() === repository.full_name.toLowerCase()));
      } catch {
        // The detail view remains usable when the optional archive database is not configured.
      }
    }
    void loadSavedState();
    return () => controller.abort();
  }, [repository.full_name]);

  async function toggle() {
    setBusy(true); setMessage("");
    try {
      const response = saved
        ? await fetch(`/api/saved?repo=${encodeURIComponent(repository.full_name)}`, { method: "DELETE" })
        : await fetch("/api/saved", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
            repo_full_name: repository.full_name, repo_url: repository.html_url, description: repository.description,
            primary_language: repository.language, license_spdx: repository.license?.spdx_id ?? null,
            stars: repository.stargazers_count, forks: repository.forks_count
          }) });
      const payload = await response.json() as { error?: string };
      if (!response.ok) throw new Error(payload.error || "Arşiv işlemi tamamlanamadı.");
      setSaved(!saved);
      setMessage(saved ? "Arşivden kaldırıldı." : "Kişisel arşive eklendi.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "İşlem başarısız."); }
    finally { setBusy(false); }
  }

  return <div className="save-repository-control"><button type="button" className={saved ? "secondary-button" : "primary-button"} onClick={() => void toggle()} disabled={busy}>{busy ? "Kaydediliyor…" : saved ? "✓ Kaydedildi · Kaldır" : "＋ Arşive kaydet"}</button>{message ? <small role="status">{message}</small> : null}</div>;
}
