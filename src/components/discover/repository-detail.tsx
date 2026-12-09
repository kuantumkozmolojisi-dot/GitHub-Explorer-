"use client";

import { SaveRepositoryButton } from "@/components/discover/save-repository-button";
import { RepositoryAnalysis } from "@/components/discover/repository-analysis";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";

type RepositoryDetailPayload = {
  error?: string;
  repository?: {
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
    default_branch: string;
    created_at: string;
    updated_at: string;
    pushed_at: string | null;
    archived: boolean;
    fork: boolean;
    license: { spdx_id: string | null; name: string } | null;
    owner: { login: string; avatar_url: string };
  };
  languages?: Record<string, number>;
  readme?: string | null;
  readmeTurkish?: string | null;
  catalogSaved?: boolean;
  graphQL?: {
    stargazerCount: number;
    forkCount: number;
    watchers: { totalCount: number };
    diskUsage: number;
    isArchived: boolean;
    issues: { totalCount: number };
    pullRequests: { totalCount: number };
    languages: { edges: Array<{ size: number; node: { name: string; color: string } }> };
    defaultBranchRef: { name: string; target: { history: { nodes: Array<{ committedDate: string }> } } } | null;
  } | null;
  partialFailures?: { languages: boolean; readme: boolean; graphQL: boolean };
};

function compact(value: number) {
  return new Intl.NumberFormat("tr-TR", { notation: value > 9999 ? "compact" : "standard", maximumFractionDigits: 1 }).format(value);
}

function dateLabel(value: string | null | undefined) {
  if (!value) return "Bilinmiyor";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "Bilinmiyor" : parsed.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
}

export function RepositoryDetail({ owner, repo }: { owner: string; repo: string }) {
  const [data, setData] = useState<RepositoryDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"overview" | "readme-original" | "readme-turkish">("overview");
  const [translating, setTranslating] = useState(false);
  const [translationError, setTranslationError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const url = "/api/github/repositories/" + encodeURIComponent(owner) + "/" + encodeURIComponent(repo);
        const response = await fetch(url, { cache: "no-store", signal: controller.signal });
        const payload = await response.json() as RepositoryDetailPayload;
        if (!response.ok) throw new Error(payload.error || "Depo verileri alınamadı.");
        setData(payload);
      } catch (caught) {
        if (controller.signal.aborted) return;
        setError(caught instanceof Error ? caught.message : "Beklenmeyen bir hata oluştu.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [owner, repo]);

  const languageEntries = useMemo(
    () => Object.entries(data?.languages ?? {}).sort((a, b) => b[1] - a[1]),
    [data?.languages]
  );
  const languageTotal = languageEntries.reduce((total, [, bytes]) => total + bytes, 0);
  const repository = data?.repository;

  async function translateReadme() {
    if (!data?.readme) return;
    const apiKey = window.localStorage.getItem("github-explorer:gemini-api-key:v1") ?? "";
    if (!apiKey) {
      setTranslationError("Türkçe çeviri için önce Ayarlar bölümüne Google AI Studio API anahtarını ekle.");
      return;
    }
    setTranslating(true);
    setTranslationError("");
    try {
      const response = await fetch(
        "/api/github/repositories/" + encodeURIComponent(owner) + "/" + encodeURIComponent(repo) + "/translate",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ apiKey, markdown: data.readme })
        }
      );
      const payload = await response.json() as { translated?: string; error?: string };
      if (!response.ok || !payload.translated) throw new Error(payload.error || "README çevrilemedi.");
      setData((current) => current ? { ...current, readmeTurkish: payload.translated ?? null } : current);
      setTab("readme-turkish");
    } catch (caught) {
      setTranslationError(caught instanceof Error ? caught.message : "README çevrilemedi.");
    } finally {
      setTranslating(false);
    }
  }

  if (loading) return <div className="detail-loading"><span className="large-spinner" /><strong>Depo kaynakları inceleniyor…</strong><span>REST ve GraphQL verileri getiriliyor.</span></div>;
  if (error || !repository) return <div className="page-stack"><Link href="/discover" className="back-link">← Depo keşfine dön</Link><div className="error-panel"><span>!</span><div><strong>Depo incelenemedi</strong><p>{error || "Depo bilgisi bulunamadı."}</p></div></div></div>;

  return (
    <div className="detail-page">
      <Link href="/discover" className="back-link">← Depo keşfine dön</Link>
      <section className="detail-hero">
        <div className="detail-owner">
          <Image src={repository.owner.avatar_url} alt="" width={42} height={42} unoptimized />
          <div><span>GITHUB REPOSITORY</span><strong>{repository.full_name}</strong></div>
        </div>
        <p>{repository.description || "Bu depo için açıklama girilmemiş."}</p>
        <div className="detail-hero-bottom">
          <div className="detail-tags">
            {repository.license?.spdx_id ? <span>{repository.license.spdx_id}</span> : <span>Lisans belirtilmemiş</span>}
            <span>{repository.default_branch}</span>
            {repository.archived ? <span className="archived-tag">Arşivlendi</span> : null}
          </div>
          <div className="detail-actions">
            <SaveRepositoryButton repository={repository} />
            <a className="repo-open-link" href={repository.html_url} target="_blank" rel="noreferrer">GitHub&apos;da aç ↗</a>
          </div>
        </div>
      </section>

      {data.catalogSaved ? <div className="catalog-saved-note"><span className="status-dot" /> Bu depo ortak araştırma kataloğuna kaydedildi. Teknik profil ve README güncellemeleri burada saklanır.</div> : null}

      <section className="detail-metrics">
        <div><span>☆</span><strong>{compact(repository.stargazers_count)}</strong><small>Yıldız</small></div>
        <div><span>⑂</span><strong>{compact(repository.forks_count)}</strong><small>Fork</small></div>
        <div><span>◉</span><strong>{compact(repository.watchers_count)}</strong><small>İzleyen</small></div>
        <div><span>◇</span><strong>{compact(repository.open_issues_count)}</strong><small>Açık issue</small></div>
      </section>

      {data?.partialFailures && Object.values(data.partialFailures).some(Boolean) ? (
        <div className="partial-warning">Bazı ek analizler alınamadı. REST depo özeti kullanılabilir; ayrıntılı GraphQL verileri için sunucu tarafında GITHUB_TOKEN yapılandırılmalı.</div>
      ) : null}

      <section className="detail-grid">
        <div className="detail-main-card">
          <div className="detail-tabs">
            <button className={tab === "overview" ? "selected" : ""} onClick={() => setTab("overview")}>Genel bakış</button>
            <button className={tab === "readme-original" ? "selected" : ""} onClick={() => setTab("readme-original")}>README · Orijinal</button>
            <button className={tab === "readme-turkish" ? "selected" : ""} onClick={() => setTab("readme-turkish")}>README · Türkçe</button>
          </div>
          {tab === "overview" ? (
            <div className="detail-overview">
              <div className="detail-section-title">PROJE BİLGİLERİ</div>
              <div className="detail-info-grid">
                <div><span>Oluşturulma</span><strong>{dateLabel(repository.created_at)}</strong></div>
                <div><span>Son güncelleme</span><strong>{dateLabel(repository.updated_at)}</strong></div>
                <div><span>Son push</span><strong>{dateLabel(repository.pushed_at)}</strong></div>
                <div><span>Varsayılan dal</span><strong>{repository.default_branch}</strong></div>
                <div><span>Lisans</span><strong>{repository.license?.name ?? "Belirtilmemiş"}</strong></div>
                <div><span>GitHub durumu</span><strong>{repository.archived ? "Arşivlenmiş" : repository.fork ? "Fork depo" : "Aktif depo"}</strong></div>
              </div>
              <div className="detail-section-title detail-section-spaced">GRAPHQL EK VERİLERİ</div>
              <div className="graphql-summary">
                <div><strong>{compact(data.graphQL?.issues.totalCount ?? repository.open_issues_count)}</strong><span>Açık issue</span></div>
                <div><strong>{compact(data.graphQL?.pullRequests.totalCount ?? 0)}</strong><span>Açık pull request</span></div>
                <div><strong>{data.graphQL?.diskUsage ? compact(data.graphQL.diskUsage) + " KB" : "—"}</strong><span>GitHub disk kullanımı</span></div>
                <div><strong>{data.graphQL?.defaultBranchRef?.target.history.nodes[0]?.committedDate ? dateLabel(data.graphQL.defaultBranchRef.target.history.nodes[0].committedDate) : "—"}</strong><span>Son commit</span></div>
              </div>
            </div>
          ) : (
            <div className="readme-view">
              <div className="readme-toolbar">
                <div>
                  <strong>{tab === "readme-original" ? "README'nin kaynak metni" : "Türkçe README"}</strong>
                  <span>{tab === "readme-original" ? "GitHub'dan alınan özgün içerik" : data.readmeTurkish ? "Gemini ile çevrildi ve ortak kataloğa kaydedildi" : "Henüz Türkçe çeviri oluşturulmadı"}</span>
                </div>
                {!data.readmeTurkish && data.readme ? (
                  <button type="button" className="primary-button" onClick={() => void translateReadme()} disabled={translating}>
                    {translating ? "Türkçeye çevriliyor…" : "Türkçeye çevir"}
                  </button>
                ) : null}
              </div>
              {translationError ? <div className="error-panel"><span>!</span><div><strong>Çeviri tamamlanamadı</strong><p>{translationError}</p><Link className="text-link" href="/settings">Çeviri ayarlarını aç →</Link></div></div> : null}
              {tab === "readme-original" ? (
                data.readme ? <pre>{data.readme}</pre> : <div className="readme-empty">README dosyası bulunamadı veya GitHub üzerinden okunamadı.</div>
              ) : (
                data.readmeTurkish ? <pre>{data.readmeTurkish}</pre> : (
                  <div className="readme-empty">
                    <strong>Türkçe README henüz hazır değil.</strong>
                    <p>Önce Ayarlar bölümünden Google AI Studio anahtarını ekle, sonra Türkçeye çevir düğmesini kullan.</p>
                    <Link className="text-link" href="/settings">Çeviri ayarlarına git →</Link>
                  </div>
                )
              )}
            </div>
          )}
        </div>

        <aside className="detail-side-card">
          <div className="detail-section-title">PROGRAMLAMA DİLLERİ</div>
          {languageEntries.length ? (
            <>
              <div className="language-bar">
                {languageEntries.slice(0, 6).map(([language, bytes]) => (
                  <span key={language} style={{ width: ((bytes / languageTotal) * 100) + "%" }} title={language + ": " + ((bytes / languageTotal) * 100).toFixed(1) + "%"} />
                ))}
              </div>
              <div className="language-list">
                {languageEntries.slice(0, 8).map(([language, bytes], index) => (
                  <div key={language}><span><i className={"language-dot tone-" + (index % 5)} />{language}</span><strong>{((bytes / languageTotal) * 100).toFixed(1)}%</strong></div>
                ))}
              </div>
            </>
          ) : <p className="side-muted">Dil verisi bulunamadı.</p>}
          <div className="side-divider" />
          <div className="detail-section-title">İLK TEKNİK İŞARETLER</div>
          <ul className="signal-list">
            <li><span className="signal-bullet" />README {data.readme ? "bulundu" : "bulunamadı"}</li>
            <li><span className="signal-bullet" />Lisans {repository.license ? "tanımlı" : "belirtilmemiş"}</li>
            <li><span className="signal-bullet" />Dil verisi {languageEntries.length ? "mevcut" : "yok"}</li>
            <li><span className="signal-bullet" />GraphQL {data.graphQL ? "zenginleştirmesi alındı" : "kullanılamıyor"}</li>
          </ul>
          <p className="side-disclaimer">Bu ekran ilk teknik özettir; henüz tam kod kalitesi veya güvenlik denetimi değildir.</p>
        </aside>
      </section>
      <RepositoryAnalysis key={owner + "/" + repo} owner={owner} repo={repo} />
    </div>
  );
}
