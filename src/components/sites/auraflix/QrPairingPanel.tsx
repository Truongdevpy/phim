"use client";

import { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import { ArrowLeft, Monitor, RefreshCw, Smartphone } from "lucide-react";
import type { AuthUser } from "./LiveChatWidget";

export function QrPairingPanel({
  onBack,
  onPaired,
}: {
  onBack: () => void;
  onPaired: (user: AuthUser) => void;
}) {
  const [code, setCode] = useState("");
  const [deviceSecret, setDeviceSecret] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(180);
  const [statusText, setStatusText] = useState("Đang chờ xác nhận");
  const [loading, setLoading] = useState(true);

  const createSession = useCallback(async () => {
    setLoading(true);
    setStatusText("Đang tạo mã ghép nối...");
    try {
      const res = await fetch("/api/auth/pair", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create" }),
      });
      if (!res.ok) {
        setStatusText("Không thể tạo mã, thử lại sau");
        setLoading(false);
        return;
      }
      const data = (await res.json()) as {
        code: string;
        deviceSecret: string;
        expiresAt: number;
      };
      setCode(data.code);
      setDeviceSecret(data.deviceSecret);
      setSecondsLeft(Math.max(1, Math.floor((data.expiresAt - Date.now()) / 1000)));
      setStatusText("Đang chờ xác nhận");
      const pairUrl = `${window.location.origin}/pair?code=${encodeURIComponent(data.code)}`;
      const url = await QRCode.toDataURL(pairUrl, {
        width: 220,
        margin: 1,
        color: { dark: "#14151c", light: "#ffffff" },
      });
      setQrDataUrl(url);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => void createSession(), 0);
    return () => window.clearTimeout(t);
  }, [createSession]);

  useEffect(() => {
    if (!code || secondsLeft <= 0) return;
    const t = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setStatusText("Mã đã hết hạn — bấm làm mới");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [code, secondsLeft]);

  useEffect(() => {
    if (!code || !deviceSecret || secondsLeft <= 0) return;
    const poll = window.setInterval(async () => {
      try {
        const res = await fetch("/api/auth/pair", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "poll", code, deviceSecret }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          status: "pending" | "approved" | "expired" | "invalid";
          user?: AuthUser;
        };
        if (data.status === "approved" && data.user) {
          setStatusText("Đăng nhập thành công!");
          onPaired(data.user);
        } else if (data.status === "expired") {
          setSecondsLeft(0);
          setStatusText("Mã đã hết hạn — bấm làm mới");
        }
      } catch {
        // ignore transient poll errors
      }
    }, 2500);
    return () => window.clearInterval(poll);
  }, [code, deviceSecret, secondsLeft, onPaired]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="flex flex-col items-center text-center">
      <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-300">
        <Monitor className="h-3.5 w-3.5" />
        Đăng nhập nhanh TV / Máy tính
      </div>

      <div className="mt-4 flex h-[176px] w-[176px] items-center justify-center rounded-2xl bg-white p-2.5 shadow-lg">
        {loading || !qrDataUrl ? (
          <RefreshCw className="h-7 w-7 animate-spin text-[#14151c]" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={qrDataUrl}
            alt={`Mã QR đăng nhập ${code}`}
            className="h-full w-full rounded-lg"
          />
        )}
      </div>

      <div className="mt-3.5 flex items-center gap-2 text-xs text-gray-300">
        <span>Mã ghép nối:</span>
        <span className="rounded-md border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 font-mono text-sm font-extrabold tracking-widest text-amber-300">
          {code || "---"}
        </span>
        <button
          type="button"
          onClick={() => void createSession()}
          aria-label="Làm mới mã QR"
          className="flex h-7 w-7 items-center justify-center rounded-md border border-white/15 bg-white/5 text-gray-300 transition hover:bg-white/10 hover:text-white"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      <p className="mt-1.5 text-[11px] text-gray-400">
        Hiệu lực còn <strong className="text-white">{mins}:{secs}</strong> · {statusText}
      </p>

      <div className="mt-4 w-full space-y-2 rounded-xl border border-white/10 bg-[#14151c] p-3 text-left text-[11px] leading-relaxed text-gray-300">
        <div className="flex items-start gap-2">
          <Smartphone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
          <p>
            <strong className="text-emerald-300">Cách 1:</strong> Mở Camera trên điện thoại đã đăng nhập{" "}
            <strong className="text-white">PhimMoi</strong> và quét mã QR phía trên.
          </p>
        </div>
        <div className="flex items-start gap-2">
          <Monitor className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
          <p>
            <strong className="text-amber-300">Cách 2:</strong> Trên điện thoại vào{" "}
            <strong className="text-white">Tài khoản → Thiết bị &amp; bảo mật</strong> rồi nhập mã{" "}
            <strong className="text-amber-300">{code || "---"}</strong>.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onBack}
        className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 transition hover:text-emerald-300"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Quay lại đăng nhập bằng mật khẩu
      </button>
    </div>
  );
}
