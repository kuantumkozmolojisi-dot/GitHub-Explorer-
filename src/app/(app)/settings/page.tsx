import { TranslationSettings } from "@/components/settings/translation-settings";

export default function SettingsPage() {
  return (
    <div className="page-stack">
      <section className="welcome-row">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> RESEARCH PREFERENCES</div>
          <h1>Ayarlar</h1>
          <p>README Türkçe çevirisi için kişisel model bağlantını yönet.</p>
        </div>
      </section>
      <TranslationSettings />
    </div>
  );
}
