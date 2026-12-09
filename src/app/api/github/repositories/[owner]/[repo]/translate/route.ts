import { NextRequest, NextResponse } from "next/server";
import { createPublicSupabaseClient, getCatalogWriteSecret } from "@/lib/supabase/public-server";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ owner: string; repo: string }> };

export async function POST(request: NextRequest, context: RouteContext) {
  const { owner, repo } = await context.params;
  if (!/^[a-zA-Z0-9-]{1,39}$/.test(owner) || !/^[a-zA-Z0-9._-]{1,100}$/.test(repo)) {
    return NextResponse.json({ error: "Geçersiz depo adresi." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Geçersiz istek gövdesi." }, { status: 400 });
  }

  const payload = body as { apiKey?: unknown; markdown?: unknown };
  const apiKey = typeof payload.apiKey === "string" ? payload.apiKey.trim() : "";
  const markdown = typeof payload.markdown === "string" ? payload.markdown : "";

  if (apiKey.length < 20 || apiKey.length > 300) {
    return NextResponse.json({ error: "Ayarlar sayfasına geçip geçerli Google AI Studio API anahtarını ekle." }, { status: 400 });
  }
  if (!markdown.trim() || markdown.length > 50000) {
    return NextResponse.json({ error: "README boş veya çeviri için çok büyük. 50.000 karakter sınırı var." }, { status: 400 });
  }

  const prompt = [
    "You are a careful technical documentation translator.",
    "Translate the complete GitHub README below into fluent, technically accurate Turkish.",
    "Do not summarize, shorten, omit, add claims, or change meaning.",
    "Preserve Markdown headings, lists, tables, links, images, HTML comments, badges, anchors, and document order.",
    "Keep fenced code blocks byte-for-byte unchanged, including their language labels and code.",
    "Keep inline code, shell commands, file paths, package names, identifiers, URLs, environment-variable names, and API symbols unchanged.",
    "Translate explanatory prose and human-readable heading text. Keep standard technical terms in English when translating them would reduce clarity; when useful, add a short Turkish explanation on first use.",
    "Return only the translated Markdown, with no preface or explanation.",
    "",
    "README source:",
    markdown
  ].join("\n");

  try {
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.1, maxOutputTokens: 20000 }
      }),
      signal: AbortSignal.timeout(90000),
      cache: "no-store"
    });

    const result = await response.json() as {
      error?: { message?: string };
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };

    if (!response.ok) {
      return NextResponse.json(
        { error: result.error?.message || "Google Gemini çeviri isteğini tamamlayamadı." },
        { status: response.status === 429 ? 429 : 502 }
      );
    }

    const translated = (result.candidates?.[0]?.content?.parts ?? [])
      .map((part) => part.text ?? "")
      .join("")
      .trim();

    if (!translated) {
      return NextResponse.json({ error: "Gemini boş bir çeviri döndürdü. Yeniden deneyebilirsin." }, { status: 502 });
    }

    const supabase = createPublicSupabaseClient();
    const writeKey = getCatalogWriteSecret();
    const { error: saveError } = await supabase.rpc("catalog_update_readme_translation", {
      p_write_key: writeKey,
      p_full_name: `${owner}/${repo}`,
      p_readme_turkish: translated,
      p_model: "gemini-3.8-flash"
    });
    if (saveError) {
      return NextResponse.json({ error: "Çeviri üretildi ancak ortak kataloğa kaydedilemedi." }, { status: 503 });
    }

    return NextResponse.json(
      { translated, model: "gemini-3.8-flash", saved: true },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    const message = error instanceof Error && error.name === "TimeoutError"
      ? "README çevirisi zaman aşımına uğradı. Daha kısa README ile yeniden deneyebilirsin."
      : "Gemini çeviri servisine ulaşılamadı.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
