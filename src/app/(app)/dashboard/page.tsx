import Link from "next/link";
import { ResearchMetrics } from "@/components/app/research-metrics";

const focusItems = [
  { number: "01", title: "Projeyi keşfet", detail: "GitHub arama filtreleriyle ilgi alanına göre depo bul.", href: "/discover", cta: "Depo aramaya başla" },
  { number: "02", title: "Teknik yapıyı incele", detail: "README, klasör yapısı, diller ve bağımlılıkları birlikte değerlendir.", href: "/library", cta: "Ortak kataloğu incele" },
  { number: "03", title: "Cihazında arşiv oluştur", detail: "İşe yarayan depoları giriş yapmadan kaydet.", href: "/saved", cta: "Kaydedilenlere git" }
];

export default function DashboardPage() {
  return (
    <div className="page-stack">
      <section className="welcome-row">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> OPEN GITHUB RESEARCH</div>
          <h1>Merhaba, araştırmacı.</h1>
          <p>Bugün GitHub&apos;da nelerin üretildiğini keşfetmeye hazır mısın?</p>
        </div>
        <Link href="/discover" className="primary-button welcome-cta">⌕ <span>Depo keşfet</span></Link>
      </section>

      <ResearchMetrics />

      <section className="dashboard-feature">
        <div className="feature-copy">
          <div className="feature-label"><span className="status-dot" /> GITHUB EXPLORER · V0.2 FOUNDATION</div>
          <h2>Bir depoyu bulmak başlangıç.<br /><span>Bilgisini birlikte biriktirmek</span> asıl mesele.</h2>
          <p>Arama sonuçları ortak kataloğa eklenir. Teknik profiller, kaynak dosyalarından çıkarılan kanıtlar ve Türkçe README çevirileri GitHub sayfasına gitmeden bu araştırma alanında görüntülenir.</p>
          <Link href="/library" className="text-link">Ortak repo kataloğunu aç <span>→</span></Link>
        </div>
        <div className="feature-visual" aria-hidden="true">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="visual-core"><span>R</span></div>
          <div className="visual-node node-one">{`{ }`}</div>
          <div className="visual-node node-two">⌘</div>
          <div className="visual-node node-three">☆</div>
          <div className="visual-caption">SOURCE-DRIVEN<br />RESEARCH</div>
        </div>
      </section>

      <section className="focus-section">
        <div className="section-heading-row">
          <div><div className="section-kicker">ARAŞTIRMA AKIŞI</div><h2>Nasıl ilerleyeceğiz?</h2></div>
          <span className="muted-meta">Açık erişim · Sürüm 0.2</span>
        </div>
        <div className="focus-grid">
          {focusItems.map((item) => (
            <article className="focus-card" key={item.number}>
              <div className="focus-number">{item.number}</div>
              <h3>{item.title}</h3>
              <p>{item.detail}</p>
              <Link href={item.href}>{item.cta} <span>↗</span></Link>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
