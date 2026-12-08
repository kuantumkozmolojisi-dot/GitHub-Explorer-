export type Evidence = { path: string; detail: string };
export type AnalysisSignal = {
  id: string;
  title: string;
  status: "found" | "not-found" | "partial";
  summary: string;
  evidence: Evidence[];
};

export type RepositoryAnalysis = {
  generatedAt: string;
  defaultBranch: string;
  completeness: "complete" | "partial";
  treeTruncated: boolean;
  inspectedFiles: number;
  skippedLargeFiles: string[];
  technologies: AnalysisSignal[];
  engineering: AnalysisSignal[];
  deployment: AnalysisSignal[];
  security: AnalysisSignal[];
  caveats: string[];
};

type TreeEntry = { path?: string; type?: string; size?: number };
type InspectedFile = { path: string; content: string; size: number };
type PackageJson = {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  scripts?: Record<string, string>;
};

const KNOWN_FILES = [
  "package.json", "pyproject.toml", "requirements.txt", "Pipfile", "go.mod", "Cargo.toml",
  "Dockerfile", "docker-compose.yml", "docker-compose.yaml", "vercel.json",
  "next.config.js", "next.config.mjs", "next.config.ts", "vite.config.js", "vite.config.ts",
  "astro.config.js", "astro.config.mjs", "astro.config.ts", "SECURITY.md",
  ".github/dependabot.yml", ".env.example", ".env.sample", ".env.template"
] as const;
const MAX_FILE_BYTES = 150_000;

function hasDependency(all: Record<string, string>, names: string[]) {
  return names.some((name) => Object.prototype.hasOwnProperty.call(all, name));
}

function signal(id: string, title: string, found: boolean, summary: string, evidence: Evidence[] = []): AnalysisSignal {
  return { id, title, status: found ? "found" : "not-found", summary, evidence };
}

export function buildRepositoryAnalysis(input: {
  defaultBranch: string;
  treeTruncated: boolean;
  tree: TreeEntry[];
  files: InspectedFile[];
  licenseSpdx: string | null;
}): RepositoryAnalysis {
  const paths = new Set(input.tree.filter((entry) => entry.type === "blob").map((entry) => entry.path ?? ""));
  const byPath = new Map(input.files.map((file) => [file.path, file]));
  const packageFile = byPath.get("package.json");
  let packageJson: PackageJson = {};
  if (packageFile) {
    try { packageJson = JSON.parse(packageFile.content) as PackageJson; } catch { packageJson = {}; }
  }
  const dependencies = { ...(packageJson.dependencies ?? {}), ...(packageJson.devDependencies ?? {}) };
  const scripts = packageJson.scripts ?? {};
  const pathsStarting = (prefix: string) => [...paths].filter((path) => path.startsWith(prefix));
  const technologyEvidence: Evidence[] = [];
  const addDependencyEvidence = (names: string[], label: string) => {
    const matched = names.filter((name) => Object.prototype.hasOwnProperty.call(dependencies, name));
    if (matched.length) technologyEvidence.push({ path: "package.json", detail: `${label}: ${matched.join(", ")}` });
  };

  const frameworks: string[] = [];
  const frameworkMap: Array<[string, string[]]> = [
    ["Next.js", ["next"]], ["Vite", ["vite"]], ["React", ["react"]], ["Vue", ["vue"]],
    ["Nuxt", ["nuxt"]], ["Svelte", ["svelte"]], ["Astro", ["astro"]],
    ["Express", ["express"]], ["Fastify", ["fastify"]], ["NestJS", ["@nestjs/core"]]
  ];
  for (const [label, names] of frameworkMap) {
    if (hasDependency(dependencies, names)) { frameworks.push(label); addDependencyEvidence(names, label); }
  }

  const runtimes: string[] = [];
  if (packageFile) runtimes.push("Node.js");
  if (paths.has("pyproject.toml") || paths.has("requirements.txt") || paths.has("Pipfile")) runtimes.push("Python");
  if (paths.has("go.mod")) runtimes.push("Go");
  if (paths.has("Cargo.toml")) runtimes.push("Rust");

  const packageManagers = [
    ["pnpm", ["pnpm-lock.yaml"]], ["npm", ["package-lock.json", "npm-shrinkwrap.json"]],
    ["Yarn", ["yarn.lock"]], ["Bun", ["bun.lock", "bun.lockb"]]
  ] as const;
  const detectedManagers = packageManagers.filter(([, candidates]) => candidates.some((candidate) => paths.has(candidate))).map(([name]) => name);
  const databaseNames = ["@supabase/supabase-js", "prisma", "@prisma/client", "drizzle-orm", "mongoose", "pg", "mysql2", "better-sqlite3", "mongodb"];
  const detectedDatabases = databaseNames.filter((name) => Object.prototype.hasOwnProperty.call(dependencies, name));

  const tests = [...paths].filter((path) => /(^|\/)(__tests__|tests|e2e)(\/|$)|\.(test|spec)\.[cm]?[jt]sx?$/.test(path)).slice(0, 20);
  const workflows = pathsStarting(".github/workflows/");
  const lockfiles = ["pnpm-lock.yaml", "package-lock.json", "yarn.lock", "bun.lock", "bun.lockb", "poetry.lock", "Pipfile.lock", "Cargo.lock", "go.sum"].filter((path) => paths.has(path));
  const configEvidence: Evidence[] = [];
  if (packageFile) configEvidence.push({ path: "package.json", detail: "JavaScript/TypeScript project manifest" });
  for (const filePath of ["pyproject.toml", "requirements.txt", "Pipfile", "go.mod", "Cargo.toml"]) if (paths.has(filePath)) configEvidence.push({ path: filePath, detail: "Runtime/dependency manifest" });

  const technologies: AnalysisSignal[] = [
    signal("frameworks", "Frameworks and libraries", frameworks.length > 0, frameworks.length ? frameworks.join(", ") : "Known framework dependencies were not detected in inspected manifests.", technologyEvidence),
    signal("runtimes", "Runtime / language manifests", runtimes.length > 0, runtimes.length ? runtimes.join(", ") : "No recognized runtime manifest was found.", configEvidence),
    signal("package-manager", "Package manager and lockfile", detectedManagers.length > 0 || lockfiles.length > 0, detectedManagers.length ? `Detected: ${detectedManagers.join(", ")}` : lockfiles.length ? `Lockfiles: ${lockfiles.join(", ")}` : "No recognized lockfile was found.", lockfiles.map((path) => ({ path, detail: "Dependency lockfile" }))),
    signal("database", "Database / backend integrations", detectedDatabases.length > 0 || ["pyproject.toml", "requirements.txt", "Pipfile", "go.mod", "Cargo.toml"].some((path) => byPath.has(path) && /supabase|postgres|sqlite|mongodb|mysql|drizzle|prisma/i.test(byPath.get(path)?.content ?? "")), detectedDatabases.length ? detectedDatabases.join(", ") : "No recognized database dependency was confirmed in the inspected manifests. This does not prove that the project has no backend.", detectedDatabases.length ? [{ path: "package.json", detail: detectedDatabases.join(", ") }] : ["pyproject.toml", "requirements.txt", "Pipfile", "go.mod", "Cargo.toml"].filter((path) => byPath.has(path)).map((path) => ({ path, detail: "Manifest inspected for common database dependencies" })))
  ];

  const engineering: AnalysisSignal[] = [
    signal("tests", "Test files", tests.length > 0 || Boolean(scripts.test), tests.length ? `${tests.length} matching test file path(s) found${scripts.test ? "; package test script is present" : ""}.` : scripts.test ? "A package test script is declared, but matching test file paths were not found in the inspected tree." : "No common test-file pattern or package test script was found.", [...tests.map((path) => ({ path, detail: "Test-related file path" })), ...(scripts.test ? [{ path: "package.json", detail: `test script: ${scripts.test}` }] : [])]),
    signal("lint", "Lint configuration / script", Boolean(scripts.lint) || [...paths].some((path) => /(^|\/)\.eslintrc|eslint\.config\./.test(path)), Boolean(scripts.lint) ? `Lint script: ${scripts.lint}` : "No recognized lint script/configuration was found.", [...(scripts.lint ? [{ path: "package.json", detail: `lint script: ${scripts.lint}` }] : []), ...[...paths].filter((path) => /(^|\/)\.eslintrc|eslint\.config\./.test(path)).slice(0, 4).map((path) => ({ path, detail: "Lint configuration" }))]),
    signal("typecheck", "Type checking signal", Boolean(scripts.typecheck || scripts["type-check"]) || paths.has("tsconfig.json"), Boolean(scripts.typecheck || scripts["type-check"]) ? "A type-check script is declared." : paths.has("tsconfig.json") ? "tsconfig.json is present; a dedicated type-check script was not confirmed." : "No TypeScript config or recognized type-check script was found.", [...(paths.has("tsconfig.json") ? [{ path: "tsconfig.json", detail: "TypeScript compiler configuration" }] : []), ...(scripts.typecheck ? [{ path: "package.json", detail: `typecheck script: ${scripts.typecheck}` }] : [])]),
    signal("ci", "Continuous integration", workflows.length > 0, workflows.length ? `${workflows.length} GitHub Actions workflow file(s) found.` : "No GitHub Actions workflow path was found.", workflows.slice(0, 8).map((path) => ({ path, detail: "GitHub Actions workflow" })))
  ];

  const hasVercelConfig = paths.has("vercel.json");
  const likelyVercelFramework = frameworks.some((framework) => ["Next.js", "Vite", "React", "Vue", "Nuxt", "Svelte", "Astro"].includes(framework));
  const dockerPaths = ["Dockerfile", "docker-compose.yml", "docker-compose.yaml"].filter((path) => paths.has(path));
  const deployment: AnalysisSignal[] = [
    signal("vercel", "Vercel deployment signals", hasVercelConfig || likelyVercelFramework, hasVercelConfig ? "vercel.json is present." : likelyVercelFramework ? "A framework commonly supported by Vercel was detected. A successful deployment is not guaranteed; runtime and storage requirements still need review." : "No direct Vercel configuration or commonly supported frontend framework was detected.", [...(hasVercelConfig ? [{ path: "vercel.json", detail: "Vercel configuration file" }] : []), ...technologyEvidence.filter((item) => item.detail.includes("Next.js") || item.detail.includes("Vite") || item.detail.includes("Astro"))]),
    signal("docker", "Docker / self-hosting signals", dockerPaths.length > 0, dockerPaths.length ? `Found: ${dockerPaths.join(", ")}` : "No Dockerfile or Compose file was found.", dockerPaths.map((path) => ({ path, detail: "Container deployment file" })))
  ];

  const securityPaths = ["SECURITY.md", ".github/SECURITY.md", ".github/dependabot.yml", ".github/dependabot.yaml"].filter((path) => paths.has(path));
  const hasCodeql = workflows.some((path) => path.toLowerCase().includes("codeql"));
  const security: AnalysisSignal[] = [
    signal("security-policy", "Security policy / dependency updates", securityPaths.length > 0, securityPaths.length ? `Found: ${securityPaths.join(", ")}` : "No standard SECURITY.md or Dependabot configuration path was found. This is not a vulnerability scan.", securityPaths.map((path) => ({ path, detail: "Security or dependency-maintenance policy" }))),
    signal("code-scanning-workflow", "Code scanning workflow signal", hasCodeql, hasCodeql ? "A workflow path containing CodeQL was found." : "No workflow path containing CodeQL was found.", workflows.filter((path) => path.toLowerCase().includes("codeql")).map((path) => ({ path, detail: "Potential CodeQL workflow; inspect its contents before concluding it is active" }))),
    signal("license", "Declared license", Boolean(input.licenseSpdx), input.licenseSpdx ? `GitHub metadata reports ${input.licenseSpdx}. Review the actual LICENSE text and dependencies before redistributing.` : "GitHub metadata does not report a recognized license. Do not assume reuse is permitted.", input.licenseSpdx ? [{ path: "LICENSE (GitHub metadata)", detail: `SPDX: ${input.licenseSpdx}` }] : [])
  ];

  const skippedLargeFiles = input.tree.filter((entry) => entry.path && entry.size && entry.size > MAX_FILE_BYTES && (KNOWN_FILES as readonly string[]).includes(entry.path)).map((entry) => entry.path as string);
  return {
    generatedAt: new Date().toISOString(),
    defaultBranch: input.defaultBranch,
    completeness: input.treeTruncated || skippedLargeFiles.length ? "partial" : "complete",
    treeTruncated: input.treeTruncated,
    inspectedFiles: input.files.length,
    skippedLargeFiles,
    technologies, engineering, deployment, security,
    caveats: [
      "This is static repository metadata analysis, not a full code review, penetration test or dependency vulnerability audit.",
      "A missing file or configuration is not proof that a capability is absent; repositories may use non-standard layouts.",
      "Vercel compatibility is an indicator only. Persistent processes, local file storage, native binaries and database requirements need separate verification.",
      "Repository contents are untrusted data. No repository scripts, packages, binaries or workflows are executed by this analysis."
    ]
  };
}
