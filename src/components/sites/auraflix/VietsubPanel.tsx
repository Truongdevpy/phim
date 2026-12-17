"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Languages, Mic, MicOff, Trash2, Upload } from "lucide-react";

export interface SubtitleCue {
  start: number;
  end: number;
  text: string;
}

function parseTimestamp(raw: string): number {
  const clean = raw.trim().replace(",", ".");
  const parts = clean.split(":").map(Number);
  if (parts.length === 3) {
    return (parts[0] || 0) * 3600 + (parts[1] || 0) * 60 + (parts[2] || 0);
  }
  if (parts.length === 2) {
    return (parts[0] || 0) * 60 + (parts[1] || 0);
  }
  return 0;
}

function formatSrtTime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  const ms = Math.round((sec - Math.floor(sec)) * 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms).padStart(3, "0")}`;
}

export function parseSubtitleFile(content: string): SubtitleCue[] {
  const normalized = content.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const blocks = normalized.split(/\n{2,}/);
  const cues: SubtitleCue[] = [];

  for (const block of blocks) {
    const lines = block
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) continue;
    const timeIdx = lines.findIndex((l) => l.includes("-->"));
    if (timeIdx === -1) continue;
    const [rawStart, rawEnd] = lines[timeIdx].split("-->").map((s) => s.trim().split(" ")[0]);
    const start = parseTimestamp(rawStart);
    const end = parseTimestamp(rawEnd);
    const text = lines
      .slice(timeIdx + 1)
      .join(" ")
      .replace(/<[^>]+>/g, "")
      .trim();
    if (text && end > start) {
      cues.push({ start, end, text });
    }
  }
  return cues;
}

interface SpeechRecEvent {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

interface SpeechRecInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const SPEECH_LANGS = [
  { label: "Trung Quốc", api: "zh-CN", speech: "zh-CN" },
  { label: "Tiếng Anh", api: "en", speech: "en-US" },
  { label: "Hàn Quốc", api: "ko", speech: "ko-KR" },
  { label: "Nhật Bản", api: "ja", speech: "ja-JP" },
] as const;

export function VietsubPanel({
  movieTitle,
  cues,
  onCuesChange,
  onLiveSubtitle,
  fontSize,
  onFontSizeChange,
}: {
  movieTitle: string;
  cues: SubtitleCue[];
  onCuesChange: (cues: SubtitleCue[]) => void;
  onLiveSubtitle: (text: string) => void;
  fontSize: "sm" | "md" | "lg";
  onFontSizeChange: (size: "sm" | "md" | "lg") => void;
}) {
  const [langIdx, setLangIdx] = useState(0);
  const [progress, setProgress] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [speechErr, setSpeechErr] = useState<string | null>(null);
  const recRef = useRef<SpeechRecInstance | null>(null);
  const listeningRef = useRef(false);

  const selectedLang = SPEECH_LANGS[langIdx];

  useEffect(() => {
    return () => {
      listeningRef.current = false;
      try {
        recRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const raw = await file.text();
    const parsed = parseSubtitleFile(raw);
    if (parsed.length === 0) {
      setProgress("File phụ đề không hợp lệ (hỗ trợ .srt hoặc .vtt).");
      return;
    }

    const translated: SubtitleCue[] = [];
    const batchSize = 35;
    for (let i = 0; i < parsed.length; i += batchSize) {
      const slice = parsed.slice(i, i + batchSize);
      setProgress(`Đang dịch Vietsub ${Math.min(i + batchSize, parsed.length)}/${parsed.length} dòng...`);
      try {
        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lines: slice.map((c) => c.text),
            sourceLang: selectedLang.api,
          }),
        });
        const data = (await res.json()) as { translations?: string[] };
        slice.forEach((cue, idx) => {
          translated.push({
            start: cue.start,
            end: cue.end,
            text: data.translations?.[idx] || cue.text,
          });
        });
      } catch {
        translated.push(...slice);
      }
    }

    onCuesChange(translated);
    setProgress(`Đã nạp & dịch xong ${translated.length} dòng Vietsub!`);
  };

  const downloadTranslatedSrt = () => {
    if (cues.length === 0) return;
    const body = cues
      .map(
        (c, idx) =>
          `${idx + 1}\n${formatSrtTime(c.start)} --> ${formatSrtTime(c.end)}\n${c.text}\n`
      )
      .join("\n");
    const blob = new Blob([body], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${movieTitle.slice(0, 40)}-vietsub.srt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleLiveSpeech = () => {
    if (listening) {
      listeningRef.current = false;
      setListening(false);
      onLiveSubtitle("");
      try {
        recRef.current?.stop();
      } catch {
        // ignore
      }
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecInstance;
      webkitSpeechRecognition?: new () => SpeechRecInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechErr("Trình duyệt không hỗ trợ Web Speech API (hãy dùng Chrome hoặc Edge).");
      return;
    }

    setSpeechErr(null);
    const rec = new SpeechRec();
    rec.lang = selectedLang.speech;
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (ev) => {
      let transcript = "";
      let isFinal = false;
      for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
        transcript += ev.results[i][0].transcript;
        if (ev.results[i].isFinal) isFinal = true;
      }
      const clean = transcript.trim();
      if (!clean) return;
      if (!isFinal) {
        onLiveSubtitle(`⏳ ${clean}`);
        return;
      }
      void (async () => {
        try {
          const res = await fetch("/api/translate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ lines: [clean], sourceLang: selectedLang.api }),
          });
          const data = (await res.json()) as { translations?: string[] };
          onLiveSubtitle(data.translations?.[0] || clean);
        } catch {
          onLiveSubtitle(clean);
        }
      })();
    };

    rec.onerror = () => {
      if (listeningRef.current) {
        setSpeechErr("Không thu được âm thanh (kiểm tra quyền Micro / Stereo Mix).");
      }
    };

    rec.onend = () => {
      if (listeningRef.current) {
        try {
          rec.start();
        } catch {
          setListening(false);
          listeningRef.current = false;
        }
      }
    };

    recRef.current = rec;
    listeningRef.current = true;
    setListening(true);
    rec.start();
  };

  return (
    <div className="border-t border-white/10 bg-[#141722] px-4 py-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-bold text-[#c2d1fe]">
            <Languages className="h-3.5 w-3.5" />
            Vietsub Free (Không giới hạn)
          </span>
          <select
            value={langIdx}
            onChange={(e) => setLangIdx(Number(e.target.value))}
            className="rounded-lg border border-white/15 bg-[#1a2030] px-2.5 py-1 text-xs font-semibold text-white focus:border-[#7b93fe] focus:outline-none"
          >
            {SPEECH_LANGS.map((l, idx) => (
              <option key={l.api} value={idx}>
                Gốc: {l.label}
              </option>
            ))}
          </select>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 font-semibold text-emerald-200 hover:bg-emerald-500/25">
            <Upload className="h-3.5 w-3.5" />
            Nạp &amp; Dịch .SRT/.VTT
            <input
              type="file"
              accept=".srt,.vtt,text/plain"
              onChange={(e) => void handleFileUpload(e)}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={toggleLiveSpeech}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 font-semibold transition ${
              listening
                ? "border-rose-400/50 bg-rose-500/20 text-rose-200"
                : "border-[#7b93fe]/40 bg-[#7b93fe]/15 text-[#c2d1fe] hover:bg-[#7b93fe]/25"
            }`}
          >
            {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
            {listening ? "Dừng Vietsub Live" : "Bật Vietsub Live (Nghe & Dịch)"}
          </button>

          {cues.length > 0 ? (
            <>
              <button
                type="button"
                onClick={downloadTranslatedSrt}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/[0.06] px-2.5 py-1 font-semibold text-gray-200 hover:bg-white/10"
              >
                <Download className="h-3.5 w-3.5" />
                Tải .SRT Vietsub
              </button>
              <button
                type="button"
                onClick={() => {
                  onCuesChange([]);
                  setProgress(null);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-gray-400 hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-gray-400">Cỡ chữ:</span>
          {(["sm", "md", "lg"] as const).map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => onFontSizeChange(sz)}
              className={`rounded px-2 py-0.5 text-[11px] font-bold uppercase ${
                fontSize === sz
                  ? "bg-[#7b93fe] text-[#0d0f1a]"
                  : "bg-white/[0.06] text-gray-300"
              }`}
            >
              {sz}
            </button>
          ))}
        </div>
      </div>

      {progress ? <p className="mt-2 text-[11px] text-emerald-300">{progress}</p> : null}
      {speechErr ? <p className="mt-2 text-[11px] text-rose-300">{speechErr}</p> : null}
      {listening ? (
        <p className="mt-1.5 text-[11px] text-gray-400">
          Đang nghe &amp; dịch sang tiếng Việt trực tiếp miễn phí (trên Windows bật Stereo Mix hoặc để loa ngoài để bắt tiếng phim).
        </p>
      ) : null}
    </div>
  );
}
