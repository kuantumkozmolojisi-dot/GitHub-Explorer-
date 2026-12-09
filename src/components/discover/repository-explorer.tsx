"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import type { FormEvent } from "react";

type Repository = {
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  homepage: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  watchers_count: number;
  open_issues_count: number;
  updated_at: string;
  pushed_at: string | null;
  archived: boolean;
  fork: boolean;
  topics?: string[];
  owner: { login: string; avatar_url: string };
  license: { spdx_id: string | null; name: string } | null;
};

type SearchResponse = {
  error?: string;
  totalCount?: number;
  repositories?: Repository[];
  rateLimit?: { limit: number; remaining: number; resetAt: number };
  catalog?: { savedCount: number; totalCount: number | null; warning: string | null };
};

const quickSearches = [
  { label: "Next.js projeleri", query: "topic:nextjs stars:>100" },
  { label: "AI ajanları", query: "topic:ai-agents stars:>100" },
  { label: "Yapay zekâ", query: "topic:artificial-intelligence stars:>250" },
  { label: "TypeScript araçları", query: "language:typescript stars:>500" },
  { label: "Rust projeleri", query: "language:rust stars:>100" },
  { label: "Veritabanları", query: "topic:database stars:>250" },
  { label: "Son dönemde güncellenen", query: "stars:>50 pushed:>=2026-10-01" }
];

function formatNumber(value: number) {
  return new Intl.NumberFormat("tr-TR", { notation: value > 9999 ? "compact" : "standard", maximumFractionDigits: 1 }).format(value);
}

function relativeDate(value: string | null) {
  if (!value) return "Push tarihi yok";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Tarih bilinmiyor";
  const days = Math.max(0, Math.floor((Date.now() - date.getTime()) / 86_400_000));
  if (days === 0) return "Bugün güncellendi";
  if (days === 1) return "Dün güncellendi";
  if (days < 30) return `${days} gün önce güncellendi`;
  return date.toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" });
}

function dateQualifier(days: number) {
  const value = new Date();
  value.setDate(value.getDate() - days);
  return value.toISOString().slice(0, 10);
}

type Filters = {
  language: string;
  minimumStars: string;
  updatedWithin: string;
  topic: string;
  includeForks: boolean;
  includeArchived: boolean;
};

const defaultFilters: Filters = {
  language: "",
  minimumStars: "",
  updatedWithin: "",
  topic: "",
  includeForks: false,
  includeArchived: false
};

function buildQuery(base: string, filters: Filters) {
  const terms = [base.trim()];
  if (filters.language) terms.push(`language:${filters.language}`);

  const stars = Number(filters.minimumStars);
  if (Number.isFinite(stars) && stars > 0) terms.push(`stars:>=${Math.floor(stars)}`);

  const updatedDays = Number(filters.updatedWithin);
  if (Number.isFinite(updatedDays) && updatedDays > 0) terms.push(`pushed:>=${dateQualifier(updatedDays)}`);

  const topic = filters.topic.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
  if (topic) terms.push(`topic:${topic}`);

  if (filters.includeForks) terms.push("fork:true");
  if (!filters.includeArchived) terms.push("archived:false");

  return terms.filter(Boolean).join(" ").slice(0, 256);
}

export function RepositoryExplorer() {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("best-match");
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const [showFilters, setShowFilters] = useState(false);
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [rateRemaining, setRateRemaining] = useState<number | null>(null);
  const [catalogSavedCount, setCatalogSavedCount] = useState(0);
  const [catalogTotalCount, setCatalogTotalCount] = useState<number | null>(null);
  const [catalogWarning, setCatalogWarning] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const [page, setPage] = useState(1);

  const totalLabel = useMemo(() => formatNumber(totalCount), [totalCount]);
  const maxPages = Math.max(1, Math.min(50, Math.ceil(totalCount / 20)));

  async function runSearch(searchText: string, nextSort = sort, nextPage = 1, nextFilters = filters) {
    const finalQuery = buildQuery(searchText, nextFilters);
    if (finalQuery.length < 2) {
      setError("Arama için en az iki karakter veya bir GitHub filtresi gir.");
      return;
    }

    setQuery(searchText);
    setPage(nextPage);
    setLoading(true);
    setError("");
    setCatalogWarning("");
    setSearched(true);

    try {
      const params = new URLSearchParams({
        q: finalQuery,
        sort: nextSort,
        order: "desc",
        page: String(nextPage),
        perPage: "20"
      });
      const response = await fetch(`/api/github/search?${params.toString()}`, { cache: "no-store" });
      const payload = (await response.json()) as SearchResponse;
      if (!response.ok) throw new Error(payload.error || "Arama yapılamadı.");

      setRepositories(payload.repositories ?? []);
      setTotalCount(payload.totalCount ?? 0);
      setRateRemaining(payload.rateLimit?.remaining ?? null);
      setCatalogSavedCount(payload.catalog?.savedCount ?? 0);
      setCatalogTotalCount(payload.catalog?.totalCount ?? null);
      setCatalogWarning(payload.catalog?.warning ?? "");
    } catch (caught) {
      setRepositories([]);
      setTotalCount(0);
      setError(caught instanceof Error ? caught.message : "Beklenmeyen bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void runSearch(query, sort, 1);
  }

  function updateFilter<K extends keyof Filters>(key: K, value: Filters[K]) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  return (
    <div className="discover-layout">
      <section className="search-hero">
        <div className="eyebrow"><span className="eyebrow-line" /> GITHUB REPOSITORY DISCOVERY</div>
        <h1>İyi projeler, <span>derinlemesine</span> keşfedilir.</h1>
        <p>Depoları bul, teknik yapıyı incele ve arama sonuçlarını ortak araştırma kataloğunda biriktir.</p>

        <form className="search-form" onSubmit={handleSubmit}>
          <span className="search-symbol" aria-hidden="true">⌕</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Örn. topic:nextjs stars:>100 language:typescript"
            aria-label="GitHub depo arama sorgusu"
          />
          <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sıralama">
            <option value="best-match">En alakalı</option>
            <option value="stars">Yıldız sayısı</option>
            <option value="forks">Fork sayısı</option>
            <option value="updated">Güncellenme</option>
            <option value="help-wanted-issues">Yardım bekleyen issue</option>
          </select>
          <button type="submit" className="primary-button" disabled={loading}>
            {loading ? <span className="button-spinner" /> : "Ara"}
          </button>
        </form>

        <div className="advanced-filter-toggle">
          <button type="button" className="repo-inspect-link" onClick={() => setShowFilters((value) => !value)}>
            {showFilters ? "− Gelişmiş filtreleri gizle" : "＋ Gelişmiş filtreler"}
          </button>
          <span>Teknoloji · Yıldız · Güncellik · Konu</span>
        </div>

        {showFilters ? (
          <div className="advanced-filter-panel">
            <label>
              Programlama dili
              <select value={filters.language} onChange={(event) => updateFilter("language", event.target.value)}>
                <option value="">Tüm diller</option>
                {["TypeScript", "JavaScript", "Python", "Rust", "Go", "Java", "C++", "C#", "Swift", "Kotlin", "Dart", "PHP", "Ruby"].map((language) => <option value={language} key={language}>{language}</option>)}
              </select>
            </label>
            <label>
              En az yıldız
              <input type="number" min="0" max="100000000" value={filters.minimumStars} onChange={(event) => updateFilter("minimumStars", event.target.value)} placeholder="Örn. 100" />
            </label>
            <label>
              Son güncelleme
              <select value={filters.updatedWithin} onChange={(event) => updateFilter("updatedWithin", event.target.value)}>
                <option value="">Tüm tarihler</option>
                <option value="7">Son 7 gün</option>
                <option value="30">Son 30 gün</option>
                <option value="90">Son 90 gün</option>
                <option value="365">Son 1 yıl</option>
              </select>
            </label>
            <label>
              Konu etiketi
              <input value={filters.topic} onChange={(event) => updateFilter("topic", event.target.value)} placeholder="Örn. ai-agents" />
            </label>
            <label className="filter-check">
              <input type="checkbox" checked={filters.includeForks} onChange={(event) => updateFilter("includeForks", event.target.checked)} />
              Fork depolarını da dahil et
            </label>
            <label className="filter-check">
              <input type="checkbox" checked={filters.includeArchived} onChange={(event) => updateFilter("includeArchived", event.target.checked)} />
              Arşivlenmiş depoları dahil et
            </label>
            <div className="advanced-filter-actions">
              <button type="button" className="repo-inspect-link" onClick={() => setFilters(defaultFilters)}>Filtreleri temizle</button>
              <button type="button" className="primary-button" disabled={loading} onClick={() => void runSearch(query, sort, 1)}>Filtrelerle ara</button>
            </div>
          </div>
        ) : null}

        <div className="search-examples">
          <span>Hazır araştırma</span>
          {quickSearches.map((item) => (
            <button key={item.label} type="button" onClick={() => { setSort("best-match"); void runSearch(item.query, "best-match", 1, defaultFilters); }}>
              {item.label}
            </button>
          ))}
        </div>
      </section>

      <section className="results-section">
        <div className="section-heading-row">
          <div>
            <div className="section-kicker">KEŞİF SONUÇLARI</div>
            <h2>{searched ? "Arama sonuçları" : "Keşfetmeye hazır"}</h2>
          </div>
          {searched && !error ? <div className="result-meta">{totalLabel} eşleşme {rateRemaining !== null ? <span>· API kalan: {rateRemaining}</span> : null}</div> : null}
        </div>

        {error ? <div className="error-panel"><span>!</span><div><strong>Arama tamamlanamadı</strong><p>{error}</p></div></div> : null}
        {catalogWarning ? <div className="partial-warning">{catalogWarning}</div> : null}

        {searched && !loading && !error && repositories.length > 0 ? (
          <div className="catalog-saved-note">
            <span className="status-dot" />
            <span><strong>{catalogSavedCount} depo sonucu</strong> ortak kataloğa işlendi{catalogTotalCount !== null ? ` · Toplam ${formatNumber(catalogTotalCount)} repo` : ""}.</span>
            <Link href="/library" className="text-link">Kataloğu aç →</Link>
          </div>
        ) : null}

        {loading ? (
          <div className="loading-panel"><span className="large-spinner" /><strong>GitHub depoları taranıyor…</strong><span>Sonuçlar ve teknik metadata ortak kataloğa kaydediliyor.</span></div>
        ) : null}

        {!loading && searched && !error && repositories.length === 0 ? (
          <div className="empty-panel"><div className="empty-icon">⌕</div><strong>Eşleşen depo bulunamadı</strong><span>Sorgunu genişlet veya filtreleri değiştir.</span></div>
        ) : null}

        {!searched && !loading ? (
          <div className="discovery-guides">
            <article className="guide-card guide-primary">
              <div className="guide-icon">⌘</div>
              <div className="guide-copy"><span>ARAMA İPUCU</span><strong>Birden çok sinyali birleştir</strong><p><code>language:typescript</code>, <code>stars:&gt;500</code>, <code>pushed:&gt;2026-10-01</code> ve <code>topic:ai-agents</code> gibi filtreleri birlikte kullan.</p></div>
            </article>
            <article className="guide-card">
              <div className="guide-icon guide-icon-blue">▦</div>
              <div className="guide-copy"><span>ORTAK ARAŞTIRMA KÜTÜPHANESİ</span><strong>Arama sonuçları kaybolmaz</strong><p>Her aramada gelen depolar merkezi kataloğa kaydedilir. Daha sonra teknik özellikleri ve Türkçe README çevirileriyle yeniden açabilirsin.</p></div>
            </article>
          </div>
        ) : null}

        {!loading && repositories.length > 0 ? (
          <div className="repository-list">
            {repositories.map((repository) => (
              <article className="repository-card" key={repository.id}>
                <div className="repo-card-top">
                  <div className="repo-identity">
                    <Image src={repository.owner.avatar_url} alt="" width={34} height={34} unoptimized />
                    <div><Link href={`/repositories/${encodeURIComponent(repository.owner.login)}/${encodeURIComponent(repository.name)}`}>{repository.full_name}</Link><span>{relativeDate(repository.pushed_at)}</span></div>
                  </div>
                  <div className="repo-stats"><span>☆ {formatNumber(repository.stargazers_count)}</span><span>⑂ {formatNumber(repository.forks_count)}</span><span>◉ {formatNumber(repository.watchers_count)}</span></div>
                </div>
                <p className="repo-description">{repository.description || "Bu depo için açıklama eklenmemiş."}</p>
                <div className="repo-card-bottom">
                  <div className="repo-tags">
                    {repository.language ? <span className="repo-tag language-tag"><i />{repository.language}</span> : null}
                    {repository.license?.spdx_id ? <span className="repo-tag">{repository.license.spdx_id}</span> : null}
                    {repository.archived ? <span className="repo-tag archived-tag">Arşivlendi</span> : null}
                    {repository.fork ? <span className="repo-tag">Fork</span> : null}
                    {(repository.topics ?? []).slice(0, 3).map((topic) => <span className="repo-tag" key={topic}>{topic}</span>)}
                  </div>
                  <div className="repo-actions"><Link className="repo-inspect-link" href={`/repositories/${encodeURIComponent(repository.owner.login)}/${encodeURIComponent(repository.name)}`}>Teknik inceleme →</Link><a className="repo-open-link" href={repository.html_url} target="_blank" rel="noreferrer">Kaynak ↗</a></div>
                </div>
              </article>
            ))}
          </div>
        ) : null}

        {searched && totalCount > 20 && repositories.length > 0 ? (
          <div className="section-heading-row catalog-pagination">
            <button type="button" className="secondary-button" disabled={page <= 1 || loading} onClick={() => void runSearch(query, sort, page - 1)}>← Önceki sayfa</button>
            <span className="muted-meta">Sayfa {page} / {maxPages} · GitHub arama sınırı ilk 1.000 sonuçtur</span>
            <button type="button" className="secondary-button" disabled={page >= maxPages || loading} onClick={() => void runSearch(query, sort, page + 1)}>Sonraki sayfa →</button>
          </div>
        ) : null}
      </section>
    </div>
  );
}
