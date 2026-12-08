import { Octokit } from "octokit";

export function createGitHubClient() {
  const token = process.env.GITHUB_TOKEN;
  return new Octokit({
    ...(token ? { auth: token } : {}),
    userAgent: "github-explorer/0.1.0"
  });
}

export function getGitHubAuthMode(): "authenticated" | "public" {
  return process.env.GITHUB_TOKEN ? "authenticated" : "public";
}
