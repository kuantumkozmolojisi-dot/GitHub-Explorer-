export type LocalSavedRepository = {
  id: string;
  repo_full_name: string;
  repo_url: string;
  description: string | null;
  primary_language: string | null;
  license_spdx: string | null;
  stars: number;
  forks: number;
  created_at: string;
};

const STORAGE_KEY = "github-explorer:local-archive:v1";
export const LOCAL_ARCHIVE_CHANGED = "github-explorer:local-archive-changed";

export function readLocalArchive(): LocalSavedRepository[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is LocalSavedRepository =>
      typeof item === "object" && item !== null &&
      typeof item.repo_full_name === "string" &&
      typeof item.repo_url === "string" &&
      typeof item.created_at === "string"
    );
  } catch {
    return [];
  }
}

function writeLocalArchive(items: LocalSavedRepository[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(LOCAL_ARCHIVE_CHANGED));
}

export function saveLocalRepository(repository: Omit<LocalSavedRepository, "id" | "created_at">) {
  const current = readLocalArchive();
  const existing = current.find((item) => item.repo_full_name.toLowerCase() === repository.repo_full_name.toLowerCase());
  const next: LocalSavedRepository = {
    ...repository,
    id: existing?.id ?? repository.repo_full_name.toLowerCase(),
    created_at: existing?.created_at ?? new Date().toISOString()
  };
  writeLocalArchive([next, ...current.filter((item) => item.repo_full_name.toLowerCase() !== repository.repo_full_name.toLowerCase())]);
}

export function removeLocalRepository(fullName: string) {
  writeLocalArchive(readLocalArchive().filter((item) => item.repo_full_name.toLowerCase() !== fullName.toLowerCase()));
}
