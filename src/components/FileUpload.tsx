import clsx from "clsx";
import { useCallback, useRef, useState } from "react";
import { usePlayer } from "../hooks/usePlayer";
import type { Transcript } from "../types";

// ── Helpers ─────────────────────────────────────────────────────────────────

function validateTranscript(data: unknown): data is Transcript {
  if (!data || typeof data !== "object") return false;
  const obj = data as Record<string, unknown>;
  if (typeof obj.text !== "string") return false;
  if (!Array.isArray(obj.words)) return false;
  return obj.words.every(
    (w: unknown) =>
      w &&
      typeof w === "object" &&
      typeof (w as Record<string, unknown>).text === "string" &&
      typeof (w as Record<string, unknown>).start === "number" &&
      typeof (w as Record<string, unknown>).end === "number",
  );
}

interface DropZoneProps {
  label: string;
  accept: string;
  file: File | null;
  onFile: (file: File) => void;
  icon: React.ReactNode;
  error?: string | null;
}
function getBorderClasses(file: File | null, dragOver: boolean): string {
  return clsx(
    file && "border-emerald-400 bg-emerald-50",
    !file && dragOver && "border-primary-400 bg-primary-50",
    !file && !dragOver && "border-slate-300 bg-white hover:border-primary-300 hover:bg-slate-50",
  );
}
function DropZone({
  label,
  accept,
  file,
  onFile,
  icon,
  error,
}: Readonly<DropZoneProps>) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const droppedFile = e.dataTransfer.files?.[0];
      if (droppedFile) onFile(droppedFile);
    },
    [onFile],
  );

  return (
    <button
      type="button"
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      className={clsx(
        "flex flex-col items-center justify-center gap-3 p-8 rounded-2xl border-2 border-dashed",
        "cursor-pointer transition-all duration-200 min-h-45 w-full",
        getBorderClasses(file, dragOver),
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
        }}
      />

      <div
        className={clsx("text-3xl", file ? "text-emerald-500" : "text-slate-400")}
      >
        {file ? "✓" : icon}
      </div>

      <div className="text-center">
        <p className="text-sm font-medium text-slate-700">{label}</p>
        {file ? (
          <p className="text-xs text-emerald-600 mt-1 truncate max-w-50">
            {file.name}
          </p>
        ) : (
          <p className="text-xs text-slate-400 mt-1">Click or drag & drop</p>
        )}
      </div>

      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </button>
  );
}

// ── Main component ──────────────────────────────────────────────────────────

export default function FileUpload() {
  const { state, dispatch } = usePlayer();
  const [transcriptError, setTranscriptError] = useState<string | null>(null);

  const handleVideo = useCallback(
    (file: File) => {
      // Revoke old URL
      if (state.videoUrl) URL.revokeObjectURL(state.videoUrl);
      const url = URL.createObjectURL(file);
      dispatch({ type: "LOAD_VIDEO", file, url });
    },
    [dispatch, state.videoUrl],
  );

  const handleBackground = useCallback(
    (file: File) => {
      if (state.backgroundUrl) URL.revokeObjectURL(state.backgroundUrl);
      const url = URL.createObjectURL(file);
      dispatch({ type: "LOAD_BACKGROUND", file, url });
    },
    [dispatch, state.backgroundUrl],
  );

  const handleTranscript = useCallback(
    async (file: File) => {
      setTranscriptError(null);
      try {
        const text = await file.text();
        const json = JSON.parse(text);
        if (!validateTranscript(json)) {
          setTranscriptError(
            "Invalid transcript format. Expected { text, words[] }",
          );
          return;
        }
        dispatch({ type: "LOAD_TRANSCRIPT", transcript: json });
      } catch {
        setTranscriptError("Failed to parse JSON file");
      }
    },
    [dispatch],
  );

  const allLoaded = !!(
    state.videoUrl &&
    state.backgroundUrl &&
    state.transcript
  );

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-linear-to-br from-slate-50 to-slate-100">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-slate-800 mb-2">
            Canvas Video Player
          </h1>
          <p className="text-slate-500 text-sm">
            Upload a video, background image, and transcript to get started
          </p>
        </div>

        {/* Upload grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <DropZone
            label="Video"
            accept="video/mp4,video/webm,video/ogg"
            file={state.videoFile}
            onFile={handleVideo}
            icon={<span>🎬</span>}
          />
          <DropZone
            label="Background Image"
            accept="image/png,image/jpeg,image/webp"
            file={state.backgroundFile}
            onFile={handleBackground}
            icon={<span>🖼️</span>}
          />
          <DropZone
            label="Transcript JSON"
            accept="application/json,.json"
            file={
              state.transcript ? ({ name: "transcript.json" } as File) : null
            }
            onFile={handleTranscript}
            error={transcriptError}
            icon={<span>📝</span>}
          />
        </div>

        {/* Status / CTA */}
        <div className="text-center">
          {allLoaded ? (
            <p className="text-emerald-600 font-medium text-sm animate-pulse">
              ✓ All files loaded — launching player…
            </p>
          ) : (
            <p className="text-slate-400 text-xs">
              {[
                !state.videoFile && "video",
                !state.backgroundFile && "background image",
                !state.transcript && "transcript",
              ]
                .filter(Boolean)
                .join(", ")}{" "}
              still needed
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
