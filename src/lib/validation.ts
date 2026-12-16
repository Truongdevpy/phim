import { z } from "zod";

/**
 * Strips HTML tags and control characters to mitigate stored/reflected XSS.
 */
export function sanitizePlainText(input: string): string {
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
}

export const SafeTextSchema = (minLen: number, maxLen: number) =>
  z
    .string()
    .transform(sanitizePlainText)
    .pipe(z.string().min(minLen).max(maxLen));

export const LoginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Email không hợp lệ").max(160),
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự").max(128),
});

export const RegisterSchema = z.object({
  name: SafeTextSchema(2, 60),
  email: z.string().trim().toLowerCase().email("Email không hợp lệ").max(160),
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự").max(128),
});

export const ChatPostSchema = z.object({
  roomId: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_-]{1,64}$/, "roomId không hợp lệ")
    .default("global"),
  type: z.enum(["text", "watching"]).default("text"),
  text: z.string().transform(sanitizePlainText).pipe(z.string().max(500)).optional(),
  movieTitle: z.string().transform(sanitizePlainText).pipe(z.string().max(140)).optional(),
  movieSlug: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_-]{1,120}$/)
    .optional(),
  episodeLabel: z.string().transform(sanitizePlainText).pipe(z.string().max(40)).optional(),
});

export const CommentPostSchema = z.object({
  movieSlug: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_-]{1,120}$/, "Slug phim không hợp lệ"),
  movieTitle: SafeTextSchema(1, 160),
  rating: z.coerce.number().int().min(1).max(5).default(5),
  text: SafeTextSchema(1, 600),
});

export const ErrorReportSchema = z.object({
  movieSlug: z.string().trim().regex(/^[a-zA-Z0-9_-]{1,120}$/),
  movieTitle: SafeTextSchema(1, 160),
  episodeLabel: SafeTextSchema(1, 48).default("Full"),
  serverName: SafeTextSchema(1, 80).default("Unknown"),
  reason: SafeTextSchema(2, 240).default("Không tải được video"),
});

export const AdminPostSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("updateSetting"),
    key: z.enum([
      "pinned_notice",
      "pinned_hero_slugs",
      "ad_banner_text",
      "ad_banner_href",
      "chat_enabled",
      "ai_enabled",
      "maintenance_mode",
    ]),
    value: z.string().transform(sanitizePlainText).pipe(z.string().max(1000)),
  }),
  z.object({
    action: z.literal("deleteMessage"),
    id: z.coerce.number().int().positive(),
  }),
  z.object({
    action: z.literal("deleteComment"),
    id: z.coerce.number().int().positive(),
  }),
  z.object({
    action: z.literal("toggleMute"),
    userId: z.string().uuid("userId phải là UUID hợp lệ"),
  }),
  z.object({
    action: z.literal("setRole"),
    userId: z.string().uuid("userId phải là UUID hợp lệ"),
    role: z.enum(["admin", "member"]),
  }),
  z.object({
    action: z.literal("resolveReport"),
    id: z.coerce.number().int().positive(),
  }),
  z.object({
    action: z.literal("deleteReport"),
    id: z.coerce.number().int().positive(),
  }),
]);
