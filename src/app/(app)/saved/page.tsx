"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  LOCAL_ARCHIVE_CHANGED,
  readLocalArchive,
  removeLocalRepository,
  type LocalSavedRepository
} from "@/lib/research/local-archive";

function number(value: number) {
  return new Intl.NumberFormat("tr-TR", { notation: value > 9999 ? "compact" : "standard", maximumFractionDigits: 1 }).format(value);
}

function repositoryPath(fullName: string) {
  const [owner, repo] = fullName.split("/");
  return "/repositories/" + encodeURIComponent(owner ?? "") + "/" + encodeURIComponent(repo ?? "");
}

export default function SavedPage() {
  const [items, setItems] = useState<LocalSavedRepository[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const sync = () => {
      setItems(readLocalArchive());
      setLoading(false);
    };
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener(LOCAL_ARCHIVE_CHANGED, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(LOCAL_ARCHIVE_CHANGED, sync);
    };
  }, []);

  function remove(repo: string) {
    try {
      removeLocalRepository(repo);
      setItems(readLocalArchive());
      setError("");
    } catch {
      setError("Kayıt tarayıcı depolamasından kaldırılamadı.");
    }
  }

  return (
    <div className="page-stack">
      <section className="welcome-row">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> THIS DEVICE · REPOSITORY LIBRARY</div>
          <h1>Kaydedilen depolar</h1>
          <p>Giriş yapmadan, bu tarayıcıda sakladığın GitHub projeleri.</p>
        </div>
        <Link href="/discover" className="primary-button welcome-cta">⌕ <span>Yeni depo bul</span></Link>
      </section>
      {error ? <div className="error-panel"><span>!</span><div><strong>Arşiv işlemi tamamlanamadı</strong><p>{error}</p></div></div> : null}
      {loading ? <div className="loading-panel"><span className="large-spinner" /><strong>Arşiv yükleniyor…</strong></div> : null}
      {!loading && !error && items.length === 0 ? (
        <div className="empty-library">
          <div className="empty-library-mark">▣</div>
          <h2>Arşivin henüz boş</h2>
          <p>Bir deponun teknik inceleme ekranında “Bu cihaza kaydet” seçeneğini kullan. Kayıtlar yalnızca bu tarayıcıda tutulur.</p>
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
                  <Link className="repo-inspect-link" href={repositoryPath(item.repo_full_name)}>Teknik incele →</Link>
                  <a className="repo-open-link" href={item.repo_url} target="_blank" rel="noreferrer">GitHub ↗</a>
                  <button className="repo-inspect-link" type="button" onClick={() => remove(item.repo_full_name)}>Arşivden kaldır</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : null}
      <p className="side-disclaimer">Not: Yerel arşiv tarayıcı verisiyle sınırlıdır; farklı cihazlara veya tarayıcılara otomatik eşitlenmez.</p>
    </div>
  );
}
