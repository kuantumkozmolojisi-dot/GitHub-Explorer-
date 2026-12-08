import { createGitHubClient } from "@/lib/github/octokit";

export interface RepositoryGraphQLSummary {
  repository: null | {
    nameWithOwner: string;
    url: string;
    description: string | null;
    stargazerCount: number;
    forkCount: number;
    watchers: { totalCount: number };
    diskUsage: number;
    isArchived: boolean;
    pushedAt: string | null;
    createdAt: string;
    updatedAt: string;
    primaryLanguage: { name: string; color: string } | null;
    languages: { edges: Array<{ size: number; node: { name: string; color: string } }> };
    licenseInfo: { spdxId: string; name: string } | null;
    defaultBranchRef: {
      name: string;
      target: { history: { nodes: Array<{ committedDate: string }> } };
    } | null;
    issues: { totalCount: number };
    pullRequests: { totalCount: number };
  };
}

const repositorySummaryQuery = /* GraphQL */ `
  query RepositorySummary($owner: String!, $name: String!) {
    repository(owner: $owner, name: $name) {
      nameWithOwner
      url
      description
      stargazerCount
      forkCount
      watchers { totalCount }
      diskUsage
      isArchived
      pushedAt
      createdAt
      updatedAt
      primaryLanguage { name color }
      languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
        edges { size node { name color } }
      }
      licenseInfo { spdxId name }
      defaultBranchRef {
        name
        target {
          ... on Commit {
            history(first: 1) { nodes { committedDate } }
          }
        }
      }
      issues(states: OPEN) { totalCount }
      pullRequests(states: OPEN) { totalCount }
    }
  }
`;

export async function getRepositoryGraphQLSummary(owner: string, name: string) {
  const octokit = createGitHubClient();
  return octokit.graphql<RepositoryGraphQLSummary>(repositorySummaryQuery, {
    owner,
    name
  });
}
