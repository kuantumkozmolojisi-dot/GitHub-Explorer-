"use client";

import { useEffect, useState } from "react";

type Evidence = { path: string; detail: string };
type Signal = { id: string; title: string; status: "found" | "not-found" | "partial"; summary: string; evidence: Evidence[] };
type AnalysisPayload = {
  error?: string;
  generatedAt?: string;
  defaultBranch?: string;
  completeness?: "complete" | "partial";
  treeTruncated?: boolean;
  inspectedFiles?: number;
  skippedLargeFiles?: string[];
  technologies?: Signal[];
  engineering?: Signal[];
  deployment?: Signal[];
  security?: Signal[];
  caveats?: string[];
};

const groups: Array<{ key: "technologies" | "engineering" | "deployment" | "security"; title: string; hint: string }> = [
  { key: "technologies", title: "Teknoloji ve mimari", hint: "Manifest dosyalarından tespit edilen sinyaller" },
  { key: "engineering", title: "Mühendislik pratikleri", hint: "Test, lint, tip kontrolü ve CI işaretleri" },
  { key: "deployment", title: "Dağıtım seçenekleri", hint: "Vercel ve container yapılandırma ipuçları" },
  { key: "security", title: "Lisans ve güvenlik işaretleri", hint: "Politika ve yapılandırma dosyalarının varlığı" }
];

function Status({ value }: { value: Signal["status"] }) {
  const label = value === "found" ? "Bulundu" : value === "partial" ? "Kısmi" : "Bulunamadı";
  return <span className={"analysis-status analysis-status-" + value}>{label}</span>;
}

export function RepositoryAnalysis({ owner, repo }: { owner: string; repo: string }) {
  const [payload, setPayload] = useState<AnalysisPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      setError("");
      try {
        const url = "/api/github/repositories/" + encodeURIComponent(owner) + "/" + encodeURIComponent(repo) + "/analysis";
        const response = await fetch(url, { cache: "no-store", signal: controller.signal });
        const result = await response.json() as AnalysisPayload;
        if (!response.ok) throw new Error(result.error || "Teknik analiz alınamadı.");
        setPayload(result);
      } catch (caught) {
        if (controller.signal.aborted) return;
        setError(caught instanceof Error ? caught.message : "Teknik analiz alınamadı.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [owner, repo]);

  return (
    <section className="analysis-panel">
      <div className="analysis-heading">
        <div>
          <div className="detail-section-title">SOURCE-BASED REPOSITORY INTELLIGENCE</div>
          <h2>Teknik araştırma raporu</h2>
          <p>Bilinen yapılandırma dosyaları ve GitHub depo ağacından üretilmiş statik bulgular.</p>
        </div>
        {payload?.completeness ? (
          <span className={"analysis-completeness " + payload.completeness}>
            {payload.completeness === "complete" ? "İncelenen dosya kümesi tamamlandı" : "Kısmi inceleme"}
          </span>
        ) : null}
      </div>
      {loading ? <div className="analysis-loading"><span className="large-spinner" /> Teknik yapılandırmalar inceleniyor…</div> : null}
      {error ? <div className="error-panel"><span>!</span><div><strong>Analiz alınamadı</strong><p>{error}</p></div></div> : null}
      {payload ? (
        <>
          <div className="analysis-meta">
            <span>Dal: <strong>{payload.defaultBranch}</strong></span>
            <span>İncelenen dosya: <strong>{payload.inspectedFiles ?? 0}</strong></span>
            <span>Oluşturulma: <strong>{payload.generatedAt ? new Date(payload.generatedAt).toLocaleString("tr-TR") : "—"}</strong></span>
          </div>
          <div className="analysis-groups">
            {groups.map((group) => {
              const signals = payload[group.key] ?? [];
              return (
                <section className="analysis-group" key={group.key}>
                  <div className="analysis-group-heading">
                    <div><h3>{group.title}</h3><p>{group.hint}</p></div>
                    <span>{signals.filter((item) => item.status === "found").length}/{signals.length}</span>
                  </div>
                  <div className="analysis-signal-list">
                    {signals.map((item) => (
                      <article className="analysis-signal" key={item.id}>
                        <button type="button" className="analysis-signal-toggle" onClick={() => setExpanded(expanded === item.id ? null : item.id)}>
                          <span className="analysis-signal-copy"><strong>{item.title}</strong><small>{item.summary}</small></span>
                          <Status value={item.status} />
                          <span className="analysis-chevron">{expanded === item.id ? "−" : "+"}</span>
                        </button>
                        {expanded === item.id && item.evidence.length ? (
                          <div className="analysis-evidence">
                            {item.evidence.map((entry) => (
                              <div key={entry.path + "-" + entry.detail}><code>{entry.path}</code><span>{entry.detail}</span></div>
                            ))}
                          </div>
                        ) : null}
                      </article>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
          <div className="analysis-caveats">
            <strong>Yorumlama sınırları</strong>
            <ul>{(payload.caveats ?? []).map((item) => <li key={item}>{item}</li>)}</ul>
            {payload.skippedLargeFiles?.length ? <p>Büyük olduğu için okunmayan dosyalar: {payload.skippedLargeFiles.join(", ")}</p> : null}
            {payload.treeTruncated ? <p>GitHub dosya ağacı kısaltılmış olarak döndü; bazı yollar görünmüyor olabilir.</p> : null}
          </div>
        </>
      ) : null}
    </section>
  );
}
