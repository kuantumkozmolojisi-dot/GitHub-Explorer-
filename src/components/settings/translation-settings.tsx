"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "github-explorer:gemini-api-key:v1";

export function TranslationSettings() {
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const initial = window.setTimeout(() => setApiKey(window.localStorage.getItem(STORAGE_KEY) ?? ""), 0);
    return () => window.clearTimeout(initial);
  }, []);

  function save() {
    const value = (apiKey ?? "").trim();
    if (!value) {
      window.localStorage.removeItem(STORAGE_KEY);
      setApiKey("");
      setSaved(false);
      return;
    }
    window.localStorage.setItem(STORAGE_KEY, value);
    setApiKey(value);
    setSaved(true);
  }

  return (
    <section className="focus-section">
      <div className="section-heading-row">
        <div><div className="section-kicker">README TRANSLATION</div><h2>Türkçe çeviri motoru</h2></div>
        <span className="muted-meta">Gemini API · Tarayıcıda saklanır</span>
      </div>
      <div className="translation-settings-card">
        <p>README dosyalarını Türkçeye çevirmek için kendi Google AI Studio API anahtarını ekleyebilirsin. Anahtar yalnızca bu tarayıcıda tutulur; GitHub&apos;a veya ortak katalog veritabanına kaydedilmez. Çeviri isteğinde anahtar sunucuya gönderilir ve işlem bitince saklanmaz.</p>
        <label htmlFor="gemini-key">Google AI Studio API anahtarı</label>
        <div className="catalog-toolbar">
          <input id="gemini-key" type={visible ? "text" : "password"} autoComplete="off" value={apiKey ?? ""} onChange={(event) => { setApiKey(event.target.value); setSaved(false); }} placeholder="AIza..." />
          <button type="button" className="secondary-button" onClick={() => setVisible((value) => !value)}>{visible ? "Gizle" : "Göster"}</button>
          <button type="button" className="primary-button" onClick={save}>Kaydet</button>
        </div>
        {saved ? <p role="status" className="translation-settings-success">Anahtar bu tarayıcıya kaydedildi.</p> : null}
        <p className="side-disclaimer">Güvenlik: Tarayıcı verilerine erişebilen kişiler anahtarı görebilir. Google AI Studio veya Google Cloud tarafında anahtar kısıtlamaları ve kullanım kotası belirle. Anahtarı kaldırmak için alanı boşaltıp Kaydet&apos;e bas.</p>
        <a className="text-link" href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer">Google AI Studio&apos;da API anahtarı oluştur ↗</a>
      </div>
    </section>
  );
}
