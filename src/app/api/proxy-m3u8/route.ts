import dns from "node:dns/promises";
import net from "node:net";
import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const MAX_PLAYLIST_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_SEGMENT_BYTES = 25 * 1024 * 1024; // 25 MB
const UPSTREAM_TIMEOUT_MS = 12_000;

const ALLOWED_STREAM_EXTENSIONS = [
  ".m3u8",
  ".ts",
  ".m4s",
  ".mp4",
  ".aac",
  ".key",
  ".vtt",
  ".jpg",
  ".png",
];

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Range",
};

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split(".").map((n) => Number.parseInt(n, 10));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true; // Link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  return false;
}

function isPrivateOrLoopbackIp(rawIp: string): boolean {
  const ip = rawIp.toLowerCase().replace(/^\[|\]$/g, "");
  const version = net.isIP(ip);
  if (version === 4) return isPrivateIpv4(ip);
  if (version === 6) {
    if (ip === "::" || ip === "::1") return true;
    // IPv4-mapped IPv6 (e.g. ::ffff:127.0.0.1)
    if (ip.startsWith("::ffff:")) {
      const v4Part = ip.slice(7);
      if (net.isIP(v4Part) === 4) return isPrivateIpv4(v4Part);
    }
    // Unique Local Addresses (fc00::/7 -> fc.. or fd..) & Link-local (fe80::/10 -> fe8..feb)
    if (ip.startsWith("fc") || ip.startsWith("fd")) return true;
    if (/^fe[89ab]/.test(ip)) return true;
    return false;
  }
  return false;
}

function isBlockedHostname(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    h === "localhost" ||
    h.endsWith(".localhost") ||
    h.endsWith(".local") ||
    h.endsWith(".internal") ||
    h.endsWith(".arpa")
  ) {
    return true;
  }
  if (net.isIP(h) !== 0) {
    return isPrivateOrLoopbackIp(h);
  }
  return false;
}

async function resolvesToSafePublicIp(hostname: string): Promise<boolean> {
  if (net.isIP(hostname.replace(/^\[|\]$/g, "")) !== 0) {
    return !isPrivateOrLoopbackIp(hostname);
  }
  try {
    const records = await dns.lookup(hostname, { all: true });
    if (records.length === 0) return false;
    return records.every((r) => !isPrivateOrLoopbackIp(r.address));
  } catch {
    return false;
  }
}

function isAllowedStreamFormat(url: URL, contentType: string): boolean {
  const pathLower = url.pathname.toLowerCase();
  const ctLower = contentType.toLowerCase();

  // Block HTML/JSON/XML/SVG responses from being proxied
  if (
    ctLower.includes("text/html") ||
    ctLower.includes("application/json") ||
    ctLower.includes("image/svg")
  ) {
    return false;
  }

  if (ALLOWED_STREAM_EXTENSIONS.some((ext) => pathLower.endsWith(ext))) {
    return true;
  }

  return (
    ctLower.includes("mpegurl") ||
    ctLower.includes("video/") ||
    ctLower.includes("audio/") ||
    ctLower.includes("application/octet-stream") ||
    ctLower.includes("binary/octet-stream")
  );
}

function toProxyUrl(targetUrl: string): string {
  return `/api/proxy-m3u8?url=${encodeURIComponent(targetUrl)}`;
}

function rewriteM3u8Playlist(playlistText: string, baseUrl: string): string {
  return playlistText
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;

      if (trimmed.startsWith("#")) {
        return line.replace(/URI="([^"]+)"/g, (_match, rawUri: string) => {
          try {
            const resolved = new URL(rawUri, baseUrl).toString();
            return `URI="${toProxyUrl(resolved)}"`;
          } catch {
            return `URI="${rawUri}"`;
          }
        });
      }

      try {
        const resolved = new URL(trimmed, baseUrl).toString();
        return toProxyUrl(resolved);
      } catch {
        return line;
      }
    })
    .join("\n");
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rl = await checkRateLimit(`proxy:${ip}`, 180, 60);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded for proxy-m3u8" },
      { status: 429, headers: CORS_HEADERS }
    );
  }

  const { searchParams } = new URL(request.url);
  const rawUrl = searchParams.get("url")?.trim();
  if (!rawUrl || rawUrl.length > 2048) {
    return NextResponse.json(
      { error: "Missing or invalid `url` query parameter" },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  let target: URL;
  try {
    target = new URL(rawUrl);
  } catch {
    return NextResponse.json(
      { error: "Invalid `url` parameter" },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  if (target.protocol !== "http:" && target.protocol !== "https:") {
    return NextResponse.json(
      { error: "Only http and https protocols are allowed" },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  if (isBlockedHostname(target.hostname) || !(await resolvesToSafePublicIp(target.hostname))) {
    return NextResponse.json(
      { error: "Target host is not permitted" },
      { status: 403, headers: CORS_HEADERS }
    );
  }

  try {
    const upstream = await fetch(target.toString(), {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Referer: `${target.origin}/`,
        Origin: target.origin,
      },
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: `Upstream returned HTTP ${upstream.status}` },
        { status: upstream.status, headers: CORS_HEADERS }
      );
    }

    const finalUrl = new URL(upstream.url || target.toString());
    if (isBlockedHostname(finalUrl.hostname)) {
      return NextResponse.json(
        { error: "Redirect target host is not permitted" },
        { status: 403, headers: CORS_HEADERS }
      );
    }

    const contentType = upstream.headers.get("content-type") ?? "";
    if (!isAllowedStreamFormat(finalUrl, contentType)) {
      return NextResponse.json(
        { error: "Unsupported or non-media stream content type" },
        { status: 415, headers: CORS_HEADERS }
      );
    }

    const isPlaylist =
      finalUrl.pathname.toLowerCase().endsWith(".m3u8") ||
      contentType.toLowerCase().includes("mpegurl");

    const maxBytes = isPlaylist ? MAX_PLAYLIST_BYTES : MAX_SEGMENT_BYTES;
    const declaredLen = Number(upstream.headers.get("content-length") ?? "0");
    if (declaredLen > maxBytes) {
      return NextResponse.json(
        { error: "Upstream payload exceeds maximum allowed size" },
        { status: 413, headers: CORS_HEADERS }
      );
    }

    const arrayBuf = await upstream.arrayBuffer();
    if (arrayBuf.byteLength > maxBytes) {
      return NextResponse.json(
        { error: "Upstream payload exceeds maximum allowed size" },
        { status: 413, headers: CORS_HEADERS }
      );
    }

    if (isPlaylist) {
      const text = new TextDecoder("utf-8").decode(arrayBuf);
      const rewritten = rewriteM3u8Playlist(text, finalUrl.toString());
      return new NextResponse(rewritten, {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          "Content-Type": "application/vnd.apple.mpegurl; charset=utf-8",
          "Cache-Control": "public, max-age=60, s-maxage=60",
        },
      });
    }

    return new NextResponse(arrayBuf, {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        "Content-Type": contentType || "video/mp2t",
        "Cache-Control": "public, max-age=300, s-maxage=300",
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: `Proxy fetch failed: ${err instanceof Error ? err.message : "unknown"}` },
      { status: 502, headers: CORS_HEADERS }
    );
  }
}
