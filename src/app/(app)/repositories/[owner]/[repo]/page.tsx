import { RepositoryDetail } from "@/components/discover/repository-detail";

type PageProps = { params: Promise<{ owner: string; repo: string }> };

export default async function RepositoryPage({ params }: PageProps) {
  const { owner, repo } = await params;
  return <RepositoryDetail key={owner + "/" + repo} owner={owner} repo={repo} />;
}
