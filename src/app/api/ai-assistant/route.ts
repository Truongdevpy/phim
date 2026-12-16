import { NextResponse } from "next/server";
import { generateWithAiPool } from "@/lib/ai-pool";
import { fetchLatestMovies, searchLiveMovies } from "@/lib/movie-api";
import { createSupabasePublicClient } from "@/lib/supabase/server";

function extractSearchQuery(prompt: string): string {
  const cleaned = prompt
    .toLowerCase()
    .replace(
      /(tìm|gợi ý|cho mình|cho tôi|xem|phim gì|hay nhất|mới nhất|hôm nay|trên web|phimmoi|vui lòng|giúp mình)/g,
      " "
    )
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.length >= 2 ? cleaned : prompt.trim();
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    prompt?: string;
    currentPath?: string;
  } | null;

  const prompt = (body?.prompt ?? "").trim();
  if (!prompt) {
    return NextResponse.json({ error: "Vui lòng nhập câu hỏi" }, { status: 400 });
  }

  const supabase = createSupabasePublicClient();
  if (supabase) {
    const { data: aiFlag } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "ai_enabled")
      .maybeSingle();
    if (aiFlag?.value === "0") {
      return NextResponse.json(
        { error: "Trợ lý AI hiện đang tạm tắt bởi Quản trị viên." },
        { status: 403 }
      );
    }
  }

  // 1. Live movie search from real KKPhim, OPhim, NguonC & VSMov APIs
  const keyword = extractSearchQuery(prompt);
  let found = await searchLiveMovies(keyword, 4);
  if (found.length === 0) {
    found = (await fetchLatestMovies(1)).slice(0, 3);
  }

  const recommendations = found.slice(0, 3).map((m) => ({
    slug: m.slug,
    title: m.title,
    originalTitle: m.originalTitle,
    image: m.image || m.poster || "",
    year: m.year || "2026",
    badges: m.badges.slice(0, 2),
    rating: m.rating ?? "HD",
  }));

  // 2. Call multi-provider AI Pool (Bansos.Gratis, Groq, Gemini, custom OpenAI-compatible)
  const catalogContext = recommendations
    .map(
      (r, i) =>
        `${i + 1}. ${r.title} (${r.originalTitle}, ${r.year}) — ${r.badges.join(", ")}`
    )
    .join("\n");

  const systemPrompt = [
    "Bạn là Trợ lý AI chính thức của nền tảng xem phim PhimMoi.",
    "Trả lời bằng tiếng Việt tự nhiên, ngắn gọn (2-4 câu), thân thiện.",
    `Người dùng đang ở trang: ${body?.currentPath || "/"}.`,
    "Dưới đây là các phim THẬT vừa tìm thấy trên hệ thống PhimMoi khớp với câu hỏi:",
    catalogContext || "(Không có phim cụ thể)",
    "Hãy tư vấn dựa trên danh sách phim thật này và nhắc người dùng bấm vào thẻ phim bên dưới để xem ngay.",
  ].join("\n");

  const aiResult = await generateWithAiPool(
    systemPrompt,
    `Câu hỏi người dùng: ${prompt}`
  );
  if (aiResult) {
    return NextResponse.json({
      provider: `${aiResult.providerName} (${aiResult.model})`,
      reply: aiResult.text,
      recommendations,
    });
  }

  // Grounded live-search fallback when all AI providers fail or are disabled
  const reply =
    recommendations.length > 0
      ? `Mình vừa tìm trực tiếp trên kho phim được ${recommendations.length} phim khớp với "${prompt}". Bấm vào thẻ bên dưới để xem ngay nhé!`
      : `Hiện chưa tìm thấy phim khớp với "${prompt}". Bạn thử nhập tên phim ngắn gọn hơn nhé!`;

  return NextResponse.json({
    provider: "live-search",
    reply,
    recommendations,
  });
}
