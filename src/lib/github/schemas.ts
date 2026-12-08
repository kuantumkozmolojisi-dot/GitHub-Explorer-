import { z } from "zod";

export const repositorySearchSchema = z.object({
  q: z.string().trim().min(2, "Arama sorgusu en az 2 karakter olmalı.").max(256),
  sort: z.enum(["best-match", "stars", "forks", "updated", "help-wanted-issues"]).default("best-match"),
  order: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  perPage: z.coerce.number().int().min(10).max(50).default(20)
});

export type RepositorySearchInput = z.infer<typeof repositorySearchSchema>;

export interface GitHubRepositorySummary {
  id: number;
  node_id: string;
  name: string;
  full_name: string;
  owner: { login: string; avatar_url: string; html_url: string };
  html_url: string;
  description: string | null;
  homepage: string | null;
  language: string | null;
  stargazers_count: number;
  watchers_count: number;
  forks_count: number;
  open_issues_count: number;
  default_branch: string;
  updated_at: string;
  pushed_at: string | null;
  created_at: string;
  archived: boolean;
  fork: boolean;
  topics?: string[];
  license: { key: string; name: string; spdx_id: string | null } | null;
}
