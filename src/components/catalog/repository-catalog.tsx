"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type CatalogRepository = {
  github_id: number;
  full_name: string;
  owner: string;
  repo_name: string;
  html_url: string;
  description: string | null;
  primary_language: string | null;
  stars: number;
  forks: number;
  watchers: number;
  open_issues: number;
  topics: string[];
  license_spdx: string | null;
  archived: boolean;
  is_fork: boolean;
  pushed_at: string | null;
  search_count: number;
  last_seen_at: string;
  technical_updated_at: string | null;
  readme_translated_at: string | null;
  owner_avatar_url?: string;
};

type CatalogPayload = {
  repositories?: CatalogRepository[];
  totalCount?: number;
  technicalCount?: number;
  translatedReadmeCount?: number;
  error?: string;
};

function number(value: number) {
  return new Intl.NumberFormat("tr-TR", { notation: value > 9999 ? "compact" : "standard", maximumFractionDigits: 1 }).format(value);
}

function date(value: string | null) {
  if (!value) return "Tarih yok";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "Tarih yok" : parsed.toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" });
}

function detailPath(fullName: string) {
  const [owner, repo] = fullName.split("/");
  return "/repositories/" + encodeURIComponent(owner ?? "") + "/" + encodeURIComponent(repo ?? "");
}

export function RepositoryCatalog() {
  const [items, setItems] = useState<CatalogRepository[]>([]);
  const [total, setTotal] = useState(0);
  const [technicalCount, setTechnicalCount] = useState(0);
  const [translatedReadmeCount, setTranslatedReadmeCount] = useState(0);
  const [query, setQuery] = useState("");
  const [queryDraft, setQueryDraft] = useState("");
  const [language, setLanguage] = useState("");
  const [sort, setSort] = useState("last_seen_at");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        q: query,
        language,
        sort,
        page: String(page),
        limit: "20"
      });
      const response = await fetch("/api/catalog?" + params.toString(), { cache: "no-store" });
      const payload = await response.json() as CatalogPayload & { lastUpdatedAt?: string | null };
      if (!response.ok) throw new Error(payload.error || "Katalog alınamadı.");
      setItems(payload.repositories ?? []);
      setTotal(payload.totalCount ?? 0);
      setTechnicalCount(payload.technicalCount ?? 0);
      setTranslatedReadmeCount(payload.translatedReadmeCount ?? 0);
      setLastUpdated(payload.lastUpdatedAt ?? null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Katalog alınamadı.");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [query, language, sort, page]);

  useEffect(() => {
    const initial = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(initial);
  }, [load]);

  useEffect(() => {
    const debounce = window.setTimeout(() => {
      setQuery(queryDraft);
      setPage(1);
    }, 350);
    return () => window.clearTimeout(debounce);
  }, [queryDraft]);

  useEffect(() => {
    const refresh = () => void load(true);
    const interval = window.setInterval(refresh, 20000);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
    };
  }, [load]);

  const languages = Array.from(new Set(items.map((item) => item.primary_language).filter((x): x is string => Boolean(x)))).sort();
  const maxPages = Math.max(1, Math.ceil(total / 20));

  return (
    <div className="page-stack">
      <section className="welcome-row">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> SHARED REPOSITORY INTELLIGENCE</div>
          <h1>Canlı repo kataloğu</h1>
          <p>Aramalarda keşfedilen GitHub projeleri burada ortak araştırma kütüphanesine eklenir.</p>
        </div>
        <Link href="/discover" className="primary-button welcome-cta">⌕ <span>Yeni repo keşfet</span></Link>
      </section>

      <section className="metric-grid" aria-label="Katalog istatistikleri">
        <article className="metric-card">
          <div className="metric-topline"><span className="metric-icon">▦</span><span className="metric-hint">Ortak veritabanı</span></div>
          <div className="metric-value">{number(total)}</div>
          <div className="metric-label">Katalogdaki depo</div>
        </article>
        <article className="metric-card">
          <div className="metric-topline"><span className="metric-icon">⌘</span><span className="metric-hint">Kaynak dosyalarından</span></div>
          <div className="metric-value">{number(technicalCount)}</div>
          <div className="metric-label">Teknik profili kayıtlı</div>
        </article>
        <article className="metric-card">
          <div className="metric-topline"><span className="metric-icon">文</span><span className="metric-hint">Gemini çevirisi</span></div>
          <div className="metric-value">{number(translatedReadmeCount)}</div>
          <div className="metric-label">Türkçe README hazır</div>
        </article>
      </section>

      <section className="focus-section">
        <div className="section-heading-row">
          <div><div className="section-kicker">ARAŞTIRMA ARŞİVİ</div><h2>Keşfedilen depolar</h2></div>
          <span className="muted-meta">{lastUpdated ? "Son kayıt: " + date(lastUpdated) : "Henüz kayıt yok"}</span>
        </div>

        <div className="catalog-toolbar">
          <input value={queryDraft} onChange={(event) => setQueryDraft(event.target.value)} placeholder="Sahip/depo adı ara" aria-label="Katalogda depo ara" />
          <select value={language} onChange={(event) => { setLanguage(event.target.value); setPage(1); }} aria-label="Programlama dili">
            <option value="">Tüm diller</option>
            {languages.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <select value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }} aria-label="Katalog sıralaması">
            <option value="last_seen_at">Son keşfedilen</option>
            <option value="stars">En çok yıldız</option>
            <option value="search_count">En sık bulunan</option>
            <option value="pushed_at">Son push tarihi</option>
          </select>
        </div>

        {error ? <div className="error-panel"><span>!</span><div><strong>Katalog yüklenemedi</strong><p>{error}</p><button type="button" className="repo-inspect-link" onClick={() => void load()}>Yeniden dene</button></div></div> : null}
        {loading ? <div className="loading-panel"><span className="large-spinner" /><strong>Ortak katalog yükleniyor…</strong></div> : null}
        {!loading && !error && items.length === 0 ? (
          <div className="empty-library">
            <div className="empty-library-mark">▦</div>
            <h2>Henüz ortak kayda alınmış repo yok</h2>
            <p>Depo keşif ekranında bir arama yaptığında sonuçlar otomatik olarak buraya eklenecek.</p>
            <Link href="/discover" className="secondary-button">İlk aramayı yap <span>→</span></Link>
          </div>
        ) : null}
        {!loading && items.length > 0 ? (
          <div className="repository-list">
            {items.map((item) => (
              <article className="repository-card" key={item.github_id}>
                <div className="repo-card-top">
                  <div className="repo-identity">
                    <div className="saved-repo-avatar">GH</div>
                    <div><Link href={detailPath(item.full_name)}>{item.full_name}</Link><span>Son keşif: {date(item.last_seen_at)} · {number(item.search_count)} kez bulundu</span></div>
                  </div>
                  <div className="repo-stats"><span>☆ {number(item.stars)}</span><span>⑂ {number(item.forks)}</span></div>
                </div>
                <p className="repo-description">{item.description || "Açıklama eklenmemiş."}</p>
                <div className="repo-card-bottom">
                  <div className="repo-tags">
                    {item.primary_language ? <span className="repo-tag language-tag"><i />{item.primary_language}</span> : null}
                    {item.license_spdx ? <span className="repo-tag">{item.license_spdx}</span> : null}
                    {item.archived ? <span className="repo-tag archived-tag">Arşivlenmiş</span> : null}
                    {item.technical_updated_at ? <span className="repo-tag">Teknik analiz kayıtlı</span> : null}
                    {item.readme_translated_at ? <span className="repo-tag">Türkçe README hazır</span> : null}
                    {(item.topics ?? []).slice(0, 3).map((topic) => <span className="repo-tag" key={topic}>{topic}</span>)}
                  </div>
                  <div className="repo-actions">
                    <Link className="repo-inspect-link" href={detailPath(item.full_name)}>Teknik incele →</Link>
                    <a className="repo-open-link" href={item.html_url} target="_blank" rel="noreferrer">Kaynak ↗</a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : null}

        {total > 20 ? (
          <div className="section-heading-row">
            <button type="button" className="secondary-button" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))}>← Önceki</button>
            <span className="muted-meta">Sayfa {page} / {maxPages}</span>
            <button type="button" className="secondary-button" disabled={page >= maxPages || loading} onClick={() => setPage((p) => Math.min(maxPages, p + 1))}>Sonraki →</button>
          </div>
        ) : null}
      </section>
    </div>
  );
}
