"use client";

import { useEffect, useRef } from "react";
import Hls from "hls.js";

export interface HlsVideoPlayerProps {
  src: string;
  poster?: string;
  initialSeconds?: number;
  onFatalError: (reason: string) => void;
  onProgressTick?: (seconds: number) => void;
  onTimeUpdate?: (seconds: number) => void;
  onEnded?: () => void;
}

export default function HlsVideoPlayer({
  src,
  poster,
  initialSeconds = 0,
  onFatalError,
  onProgressTick,
  onTimeUpdate,
  onEnded,
}: HlsVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;

    let hls: Hls | null = null;
    const seekIfNeeded = () => {
      if (initialSeconds > 5 && video.currentTime < 2) {
        video.currentTime = initialSeconds;
      }
    };

    if (Hls.isSupported()) {
      hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        maxBufferLength: 45,
        maxMaxBufferLength: 90,
        backBufferLength: 30,
        fragLoadingTimeOut: 20_000,
        manifestLoadingTimeOut: 15_000,
        fragLoadingMaxRetry: 4,
      });
      hls.loadSource(src);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        seekIfNeeded();
        void video.play().catch(() => {});
      });
      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (data.fatal) {
          hls?.destroy();
          onFatalError(`Lỗi HLS (${data.type})`);
        }
      });
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = src;
      video.addEventListener("loadedmetadata", seekIfNeeded, { once: true });
      void video.play().catch(() => {});
    }

    return () => {
      hls?.destroy();
    };
  }, [src, initialSeconds, onFatalError]);

  useEffect(() => {
    if (!onProgressTick) return;
    const id = window.setInterval(() => {
      const sec = videoRef.current?.currentTime ?? 0;
      if (sec >= 3) onProgressTick(Math.floor(sec));
    }, 15_000);
    return () => window.clearInterval(id);
  }, [onProgressTick]);

  return (
    <video
      ref={videoRef}
      controls
      playsInline
      poster={poster}
      onError={() => onFatalError("Không thể tải luồng video")}
      onTimeUpdate={(e) => onTimeUpdate?.(e.currentTarget.currentTime)}
      onEnded={onEnded}
      className="h-full w-full"
    />
  );
}
