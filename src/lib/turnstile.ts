export async function verifyTurnstileToken(
  token: string | undefined,
  ip: string
): Promise<{ ok: boolean; error?: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) {
    // Allow when Turnstile is not configured in local dev, but reject obvious empty bot payloads if honeypot tripped.
    return { ok: true };
  }
  const cleanToken = (token ?? "").trim();
  if (!cleanToken) {
    return { ok: false, error: "Vui lòng hoàn thành xác minh Cloudflare." };
  }

  try {
    const formData = new URLSearchParams();
    formData.set("secret", secret);
    formData.set("response", cleanToken);
    if (ip && ip !== "unknown") formData.set("remoteip", ip);

    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: formData,
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      return { ok: false, error: "Không thể xác minh Cloudflare lúc này." };
    }
    const data = (await res.json()) as { success?: boolean };
    if (!data.success) {
      return { ok: false, error: "Xác minh bảo mật Cloudflare không hợp lệ." };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Lỗi kết nối máy chủ xác minh Cloudflare." };
  }
}

const SPAM_URL_REGEX = /(https?:\/\/|www\.|t\.me\/|bit\.ly\/|tinyurl\.com\/)/i;
const REPEATED_CHAR_REGEX = /(.)\1{11,}/;

export function detectSpamContent(text: string): string | null {
  const clean = text.trim();
  if (!clean) return null;
  if (SPAM_URL_REGEX.test(clean)) {
    return "Không được phép chèn liên kết quảng cáo hoặc URL vào nội dung.";
  }
  if (REPEATED_CHAR_REGEX.test(clean)) {
    return "Nội dung chứa ký tự lặp lại bất thường.";
  }
  return null;
}
