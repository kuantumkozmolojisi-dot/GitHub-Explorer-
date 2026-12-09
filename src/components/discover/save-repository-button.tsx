"use client";

import { useEffect, useState } from "react";
import {
  LOCAL_ARCHIVE_CHANGED,
  readLocalArchive,
  removeLocalRepository,
  saveLocalRepository
} from "@/lib/research/local-archive";

type SaveProps = {
  repository: {
    full_name: string; html_url: string; description: string | null; language: string | null;
    stargazers_count: number; forks_count: number; license: { spdx_id: string | null } | null;
  };
};

export function SaveRepositoryButton({ repository }: SaveProps) {
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const sync = () => {
      setSaved(readLocalArchive().some((item) => item.repo_full_name.toLowerCase() === repository.full_name.toLowerCase()));
    };
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener(LOCAL_ARCHIVE_CHANGED, sync);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener(LOCAL_ARCHIVE_CHANGED, sync);
    };
  }, [repository.full_name]);

  function toggle() {
    setBusy(true);
    setMessage("");
    try {
      if (saved) {
        removeLocalRepository(repository.full_name);
        setSaved(false);
        setMessage("Bu cihazdaki arşivden kaldırıldı.");
      } else {
        saveLocalRepository({
          repo_full_name: repository.full_name,
          repo_url: repository.html_url,
          description: repository.description,
          primary_language: repository.language,
          license_spdx: repository.license?.spdx_id ?? null,
          stars: repository.stargazers_count,
          forks: repository.forks_count
        });
        setSaved(true);
        setMessage("Bu cihazdaki arşive eklendi.");
      }
    } catch {
      setMessage("Tarayıcı depolaması kullanılamıyor. Gizli modu veya depolama izinlerini kontrol et.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="save-repository-control">
      <button type="button" className={saved ? "secondary-button" : "primary-button"} onClick={toggle} disabled={busy}>
        {busy ? "İşleniyor…" : saved ? "✓ Kaydedildi · Kaldır" : "＋ Bu cihaza kaydet"}
      </button>
      {message ? <small role="status">{message}</small> : null}
    </div>
  );
}
