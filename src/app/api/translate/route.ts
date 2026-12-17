import { NextResponse } from "next/server";

const ALLOWED_LANGS = new Set(["auto", "zh-CN", "en", "ko", "ja", "th"]);
const translateCache = new Map<string, string>();

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    lines?: unknown;
    sourceLang?: string;
  } | null;

  if (!Array.isArray(body?.lines) || body.lines.length === 0) {
    return NextResponse.json({ error: "Missing lines array" }, { status: 400 });
  }

  const rawLang = (body?.sourceLang ?? "auto").trim();
  const sourceLang = ALLOWED_LANGS.has(rawLang) ? rawLang : "auto";

  const lines = body.lines
    .slice(0, 40)
    .map((x) => (typeof x === "string" ? x.replace(/\r?\n/g, " ").trim().slice(0, 300) : ""));

  const out = [...lines];
  const pendingIdx: number[] = [];
  const pendingTexts: string[] = [];

  for (let i = 0; i < lines.length; i += 1) {
    const text = lines[i];
    if (!text) continue;
    const key = `${sourceLang}:${text}`;
    const cached = translateCache.get(key);
    if (cached) {
      out[i] = cached;
    } else {
      pendingIdx.push(i);
      pendingTexts.push(text);
    }
  }

  if (pendingTexts.length > 0) {
    try {
      const joined = pendingTexts.join("\n");
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(
        sourceLang
      )}&tl=vi&dt=t&q=${encodeURIComponent(joined)}`;
      const res = await fetch(url, {
        signal: AbortSignal.timeout(5000),
      });
      if (res.ok) {
        const json = (await res.json()) as [Array<[string, string]>];
        const translatedJoined = (json?.[0] ?? [])
          .map((seg) => seg?.[0] ?? "")
          .join("");
        const parts = translatedJoined.split("\n");
        for (let k = 0; k < pendingIdx.length; k += 1) {
          const idx = pendingIdx[k];
          const tr = parts[k]?.trim();
          if (tr) {
            out[idx] = tr;
            if (translateCache.size > 3000) translateCache.clear();
            translateCache.set(`${sourceLang}:${pendingTexts[k]}`, tr);
          }
        }
      }
    } catch {
      // Keep original lines if upstream times out
    }
  }

  return NextResponse.json({ translations: out });
}
