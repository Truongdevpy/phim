import crypto from "crypto";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface PairingRecord {
  code: string;
  deviceSecret: string;
  status: "pending" | "approved" | "consumed";
  userId?: string;
  userEmail?: string;
  userName?: string;
  accessToken?: string;
  refreshToken?: string;
  expiresAt: number;
}

const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const PAIRING_TTL_MS = 180 * 1000; // 3 minutes

const globalStore = globalThis as typeof globalThis & {
  __duxPairings?: Map<string, PairingRecord>;
};

function getMemoryStore(): Map<string, PairingRecord> {
  if (!globalStore.__duxPairings) {
    globalStore.__duxPairings = new Map<string, PairingRecord>();
  }
  return globalStore.__duxPairings;
}

function purgeExpiredMemory() {
  const now = Date.now();
  const store = getMemoryStore();
  for (const [k, v] of store.entries()) {
    if (v.expiresAt <= now) store.delete(k);
  }
}

export function normalizePairingCode(raw: string): string {
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (clean.length !== 6) return "";
  return `${clean.slice(0, 3)}-${clean.slice(3, 6)}`;
}

function generateCode(): string {
  const bytes = crypto.randomBytes(6);
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
    if (i === 2) out += "-";
  }
  return out;
}

export async function createPairingSession(): Promise<{
  code: string;
  deviceSecret: string;
  expiresAt: number;
}> {
  purgeExpiredMemory();
  const code = generateCode();
  const deviceSecret = crypto.randomBytes(24).toString("hex");
  const expiresAt = Date.now() + PAIRING_TTL_MS;

  const record: PairingRecord = {
    code,
    deviceSecret,
    status: "pending",
    expiresAt,
  };
  getMemoryStore().set(code, record);

  try {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      await supabase.from("device_pairings").insert({
        code,
        device_secret: deviceSecret,
        status: "pending",
        expires_at: new Date(expiresAt).toISOString(),
      });
    }
  } catch {
    // Memory store already holds the pairing session.
  }

  return { code, deviceSecret, expiresAt };
}

export async function approvePairingSession(params: {
  rawCode: string;
  userId: string;
  userEmail: string;
  userName: string;
  accessToken?: string;
  refreshToken?: string;
}): Promise<{ ok: boolean; error?: string; code?: string }> {
  purgeExpiredMemory();
  const code = normalizePairingCode(params.rawCode);
  if (!code) {
    return { ok: false, error: "Mã ghép nối không hợp lệ (định dạng XXX-XXX)." };
  }

  const mem = getMemoryStore().get(code);
  if (mem) {
    if (mem.expiresAt <= Date.now()) {
      getMemoryStore().delete(code);
      return { ok: false, error: "Mã ghép nối đã hết hạn." };
    }
    if (mem.status === "consumed") {
      return { ok: false, error: "Mã ghép nối đã được sử dụng." };
    }
    mem.status = "approved";
    mem.userId = params.userId;
    mem.userEmail = params.userEmail;
    mem.userName = params.userName;
    mem.accessToken = params.accessToken;
    mem.refreshToken = params.refreshToken;
  }

  try {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data: row } = await supabase
        .from("device_pairings")
        .select("code, status, expires_at")
        .eq("code", code)
        .maybeSingle();

      if (row) {
        if (new Date(row.expires_at).getTime() <= Date.now()) {
          return { ok: false, error: "Mã ghép nối đã hết hạn." };
        }
        if (row.status === "consumed") {
          return { ok: false, error: "Mã ghép nối đã được sử dụng." };
        }
        await supabase
          .from("device_pairings")
          .update({
            status: "approved",
            user_id: params.userId,
            user_email: params.userEmail,
            user_name: params.userName,
            access_token: params.accessToken ?? null,
            refresh_token: params.refreshToken ?? null,
          })
          .eq("code", code);
        return { ok: true, code };
      }
    }
  } catch {
    // Fallback to memory status
  }

  if (!mem) {
    return { ok: false, error: "Không tìm thấy mã ghép nối hoặc mã đã hết hạn." };
  }
  return { ok: true, code };
}

export async function pollPairingSession(
  rawCode: string,
  deviceSecret: string
): Promise<{
  status: "pending" | "approved" | "expired" | "invalid";
  accessToken?: string;
  refreshToken?: string;
  userEmail?: string;
  userName?: string;
}> {
  purgeExpiredMemory();
  const code = normalizePairingCode(rawCode);
  if (!code || !deviceSecret) return { status: "invalid" };

  const mem = getMemoryStore().get(code);
  if (mem) {
    if (mem.deviceSecret !== deviceSecret) return { status: "invalid" };
    if (mem.expiresAt <= Date.now()) {
      getMemoryStore().delete(code);
      return { status: "expired" };
    }
    if (mem.status === "approved") {
      mem.status = "consumed";
      return {
        status: "approved",
        accessToken: mem.accessToken,
        refreshToken: mem.refreshToken,
        userEmail: mem.userEmail,
        userName: mem.userName,
      };
    }
    return { status: "pending" };
  }

  try {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data: row } = await supabase
        .from("device_pairings")
        .select("*")
        .eq("code", code)
        .maybeSingle();

      if (!row) return { status: "expired" };
      if (row.device_secret !== deviceSecret) return { status: "invalid" };
      if (new Date(row.expires_at).getTime() <= Date.now()) return { status: "expired" };
      if (row.status === "approved") {
        await supabase
          .from("device_pairings")
          .update({ status: "consumed" })
          .eq("code", code);
        return {
          status: "approved",
          accessToken: row.access_token ?? undefined,
          refreshToken: row.refresh_token ?? undefined,
          userEmail: row.user_email ?? undefined,
          userName: row.user_name ?? undefined,
        };
      }
      return { status: "pending" };
    }
  } catch {
    // ignore
  }

  return { status: "expired" };
}
