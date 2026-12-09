import Link from "next/link";
import { MetricCard } from "@/components/app/metric-card";

const focusItems = [
  { number: "01", title: "Projeyi keşfet", detail: "GitHub arama filtreleriyle ilgi alanına göre depo bul.", href: "/discover", cta: "Depo aramaya başla" },
  { number: "02", title: "Teknik yapıyı incele", detail: "README, klasör yapısı, diller ve bağımlılıkları birlikte değerlendir.", href: "/discover", cta: "Araştırma akışını gör" },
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

      <section className="metric-grid" aria-label="Araştırma özeti">
        <MetricCard label="Kaydedilen depo" value="0" hint="Bu tarayıcıda" icon="▣" source="local-archive" />
        <MetricCard label="Teknik inceleme" value="Açık" hint="Kaynak dosyalarından" icon="⌑" />
        <MetricCard label="Arama filtreleri" value="GitHub" hint="Stars, dil, konu ve tarih" icon="⇄" />
        <MetricCard label="AI inceleme" value="Sonra" hint="İkinci aşama" icon="✳" />
      </section>

      <section className="dashboard-feature">
        <div className="feature-copy">
          <div className="feature-label"><span className="status-dot" /> GITHUB EXPLORER · V0.2 FOUNDATION</div>
          <h2>Bir depoyu bulmak başlangıç.<br /><span>Gerçekten anlamak</span> asıl mesele.</h2>
          <p>GitHub Explorer, GitHub depolarını yalnızca popülerliğine göre sıralamak yerine; teknolojisini, geliştirme hareketliliğini ve yayınlama gereksinimlerini kaynak dosyalarından incelemek için tasarlanıyor.</p>
          <Link href="/discover" className="text-link">İlk aramanı yap <span>→</span></Link>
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
