export function toGitHubErrorMessage(status?: number): string {
  if (status === 401) return "GitHub kimlik doğrulaması başarısız. GITHUB_TOKEN ayarını kontrol et.";
  if (status === 403 || status === 429) return "GitHub API istek sınırına ulaşıldı. Biraz bekleyip tekrar dene.";
  if (status === 404) return "İstenen GitHub deposu bulunamadı veya erişilemiyor.";
  if (status === 422) return "GitHub arama sorgusunu kabul etmedi. Sorguyu sadeleştirip tekrar dene.";
  return "GitHub API isteği tamamlanamadı. Daha sonra tekrar dene.";
}
