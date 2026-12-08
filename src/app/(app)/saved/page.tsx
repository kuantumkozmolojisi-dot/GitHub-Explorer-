"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type SavedRepository = { id: string; repo_full_name: string; repo_url: string; description: string | null; primary_language: string | null; license_spdx: string | null; stars: number; forks: number; created_at: string };
type SavedPayload = { error?: string; repositories?: SavedRepository[] };

function number(value: number) {
  return new Intl.NumberFormat("tr-TR", { notation: value > 9999 ? "compact" : "standard", maximumFractionDigits: 1 }).format(value);
}

function repositoryPath(fullName: string) {
  const [owner, repo] = fullName.split("/");
  return "/repositories/" + encodeURIComponent(owner ?? "") + "/" + encodeURIComponent(repo ?? "");
}

export default function SavedPage() {
  const [items, setItems] = useState<SavedRepository[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/saved", { cache: "no-store", signal: controller.signal });
        const payload = await response.json() as SavedPayload;
        if (!response.ok) throw new Error(payload.error || "Arşiv alınamadı.");
        setItems(payload.repositories ?? []);
      } catch (caught) {
        if (controller.signal.aborted) return;
        setError(caught instanceof Error ? caught.message : "Arşiv alınamadı.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  async function remove(repo: string) {
    const response = await fetch("/api/saved?repo=" + encodeURIComponent(repo), { method: "DELETE" });
    const payload = await response.json() as { error?: string };
    if (!response.ok) { setError(payload.error || "Depo kaldırılamadı."); return; }
    setItems((current) => current.filter((item) => item.repo_full_name !== repo));
  }

  return (
    <div className="page-stack">
      <section className="welcome-row">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> PERSONAL REPOSITORY LIBRARY</div>
          <h1>Kaydedilen depolar</h1>
          <p>İncelemek istediğin GitHub projeleri kişisel araştırma arşivinde.</p>
        </div>
        <Link href="/discover" className="primary-button welcome-cta">⌕ <span>Yeni depo bul</span></Link>
      </section>
      {error ? <div className="error-panel"><span>!</span><div><strong>Arşiv bilgisi alınamadı</strong><p>{error}</p></div></div> : null}
      {loading ? <div className="loading-panel"><span className="large-spinner" /><strong>Arşiv yükleniyor…</strong></div> : null}
      {!loading && !error && items.length === 0 ? (
        <div className="empty-library">
          <div className="empty-library-mark">▣</div>
          <h2>Arşivin henüz boş</h2>
          <p>İlk ilginç projeyi bulduğunda depo detay ekranından kişisel arşive ekleyebilirsin.</p>
          <Link href="/discover" className="secondary-button">GitHub depolarını keşfet <span>→</span></Link>
        </div>
      ) : null}
      {!loading && items.length > 0 ? (
        <div className="saved-repository-list">
          {items.map((item) => (
            <article className="repository-card" key={item.id}>
              <div className="repo-card-top">
                <div className="repo-identity">
                  <div className="saved-repo-avatar">GH</div>
                  <div>
                    <Link href={repositoryPath(item.repo_full_name)}>{item.repo_full_name}</Link>
                    <span>{new Date(item.created_at).toLocaleDateString("tr-TR")} tarihinde kaydedildi</span>
                  </div>
                </div>
                <div className="repo-stats"><span>☆ {number(item.stars)}</span><span>⑂ {number(item.forks)}</span></div>
              </div>
              <p className="repo-description">{item.description || "Açıklama bulunmuyor."}</p>
              <div className="repo-card-bottom">
                <div className="repo-tags">
                  {item.primary_language ? <span className="repo-tag language-tag"><i />{item.primary_language}</span> : null}
                  {item.license_spdx ? <span className="repo-tag">{item.license_spdx}</span> : null}
                </div>
                <div className="repo-actions">
                  <a className="repo-open-link" href={item.repo_url} target="_blank" rel="noreferrer">GitHub ↗</a>
                  <button className="repo-inspect-link" type="button" onClick={() => void remove(item.repo_full_name)}>Arşivden kaldır</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </div>
  );
}
