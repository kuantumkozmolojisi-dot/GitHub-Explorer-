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
};

const quickSearches = [
  { label: "Next.js projeleri", query: "topic:nextjs stars:>100" },
  { label: "AI ajanları", query: "topic:ai-agents stars:>100" },
  { label: "Yapay zekâ", query: "topic:artificial-intelligence stars:>250" },
  { label: "TypeScript araçları", query: "language:typescript stars:>500" },
  { label: "Rust projeleri", query: "language:rust stars:>100 pushed:>2026-06-01" },
  { label: "Veritabanları", query: "topic:database stars:>250" },
  { label: "Son dönemde güncellenen", query: "stars:>50 pushed:>2026-10-01" }
];

function formatNumber(value: number) {
  return new Intl.NumberFormat("tr-TR", { notation: value > 9999 ? "compact" : "standard", maximumFractionDigits: 1 }).format(value);
}

function relativeDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Tarih bilinmiyor";
  const days = Math.max(0, Math.floor((Date.now() - date.getTime()) / 86_400_000));
  if (days === 0) return "Bugün güncellendi";
  if (days === 1) return "Dün güncellendi";
  if (days < 30) return `${days} gün önce güncellendi`;
  return date.toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric" });
}

export function RepositoryExplorer() {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("best-match");
  const [repositories, setRepositories] = useState<Repository[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [rateRemaining, setRateRemaining] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);

  const totalLabel = useMemo(() => formatNumber(totalCount), [totalCount]);

  async function runSearch(searchText: string, nextSort = sort) {
    const trimmed = searchText.trim();
    if (trimmed.length < 2) {
      setError("Arama için en az iki karakter veya GitHub arama filtresi gir.");
      return;
    }

    setQuery(trimmed);
    setLoading(true);
    setError("");
    setSearched(true);

    try {
      const params = new URLSearchParams({ q: trimmed, sort: nextSort, order: "desc", page: "1", perPage: "20" });
      const response = await fetch(`/api/github/search?${params.toString()}`, { cache: "no-store" });
      const payload = (await response.json()) as SearchResponse;
      if (!response.ok) throw new Error(payload.error || "Arama yapılamadı.");
      setRepositories(payload.repositories ?? []);
      setTotalCount(payload.totalCount ?? 0);
      setRateRemaining(payload.rateLimit?.remaining ?? null);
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
    void runSearch(query);
  }

  return (
    <div className="discover-layout">
      <section className="search-hero">
        <div className="eyebrow"><span className="eyebrow-line" /> GITHUB REPOSITORY DISCOVERY</div>
        <h1>İyi projeler, <span>derinlemesine</span> keşfedilir.</h1>
        <p>GitHub depolarını bul. Kod yapısını, teknoloji tercihlerini ve geliştirme hareketliliğini anlamaya başla.</p>

        <form className="search-form" onSubmit={handleSubmit}>
          <span className="search-symbol" aria-hidden="true">⌕</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Örn. topic:nextjs stars:>100 pushed:>2026-10-01"
            aria-label="GitHub depo arama sorgusu"
          />
          <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sıralama">
            <option value="best-match">En alakalı</option>
            <option value="stars">Yıldız sayısı</option>
            <option value="forks">Fork sayısı</option>
            <option value="updated">Güncellenme</option>
          </select>
          <button type="submit" className="primary-button" disabled={loading}>
            {loading ? <span className="button-spinner" /> : "Ara"}
          </button>
        </form>

        <div className="search-examples">
          <span>Hızlı keşif</span>
          {quickSearches.map((item) => (
            <button key={item.label} type="button" onClick={() => { setSort("best-match"); void runSearch(item.query, "best-match"); }}>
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

        {loading ? (
          <div className="loading-panel"><span className="large-spinner" /><strong>GitHub depoları taranıyor…</strong><span>Sonuçlar kaynak API&apos;den alınıyor.</span></div>
        ) : null}

        {!loading && searched && !error && repositories.length === 0 ? (
          <div className="empty-panel"><div className="empty-icon">⌕</div><strong>Eşleşen depo bulunamadı</strong><span>Sorgunu genişlet veya farklı bir teknoloji konusu dene.</span></div>
        ) : null}

        {!searched && !loading ? (
          <div className="discovery-guides">
            <article className="guide-card guide-primary">
              <div className="guide-icon">⌘</div>
              <div className="guide-copy"><span>ARAMA İPUCU</span><strong>GitHub filtrelerini kullan</strong><p><code>language:typescript</code>, <code>stars:&gt;500</code>, <code>pushed:&gt;2026-10-01</code> gibi sorgularla aramayı daralt.</p></div>
            </article>
            <article className="guide-card">
              <div className="guide-icon guide-icon-blue">⌁</div>
              <div className="guide-copy"><span>ARAŞTIRMA AKIŞI</span><strong>Yalnızca yıldızlara bakma</strong><p>Son commit, lisans, testler ve dağıtım dosyaları projenin gerçek durumunu anlamana yardım eder.</p></div>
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
                    <div><a href={repository.html_url} target="_blank" rel="noreferrer">{repository.full_name}</a><span>{relativeDate(repository.updated_at)}</span></div>
                  </div>
                  <div className="repo-stats"><span>☆ {formatNumber(repository.stargazers_count)}</span><span>⑂ {formatNumber(repository.forks_count)}</span></div>
                </div>
                <p className="repo-description">{repository.description || "Bu depo için açıklama eklenmemiş."}</p>
                <div className="repo-card-bottom">
                  <div className="repo-tags">
                    {repository.language ? <span className="repo-tag language-tag"><i />{repository.language}</span> : null}
                    {repository.license?.spdx_id ? <span className="repo-tag">{repository.license.spdx_id}</span> : null}
                    {repository.archived ? <span className="repo-tag archived-tag">Arşivlendi</span> : null}
                    {(repository.topics ?? []).slice(0, 3).map((topic) => <span className="repo-tag" key={topic}>{topic}</span>)}
                  </div>
                  <div className="repo-actions"><Link className="repo-inspect-link" href={`/repositories/${encodeURIComponent(repository.owner.login)}/${encodeURIComponent(repository.name)}`}>Teknik incele →</Link><a className="repo-open-link" href={repository.html_url} target="_blank" rel="noreferrer">GitHub ↗</a></div>
                </div>
              </article>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}
