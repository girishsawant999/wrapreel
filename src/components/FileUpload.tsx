import { usePlayerConfig, usePlayerDispatch } from "@/hooks/usePlayer";
import { validateTranscript } from "@/utils/validation";
import { useCallback, useState } from "react";
import Brand from "./Brand";
import DropZone from "./DropZone";

// ── Main component ──────────────────────────────────────────────────────────

export default function FileUpload() {
  const config = usePlayerConfig();
  const { dispatch } = usePlayerDispatch();
  const [transcriptError, setTranscriptError] = useState<string | null>(null);

  const handleVideo = useCallback(
    (file: File) => {
      if (config.videoUrl) URL.revokeObjectURL(config.videoUrl);
      const url = URL.createObjectURL(file);
      dispatch({ type: "LOAD_VIDEO", fileName: file.name, url });
    },
    [dispatch, config.videoUrl],
  );

  const handleBackground = useCallback(
    (file: File) => {
      if (config.backgroundUrl) URL.revokeObjectURL(config.backgroundUrl);
      const url = URL.createObjectURL(file);
      dispatch({ type: "LOAD_BACKGROUND", fileName: file.name, url });
    },
    [dispatch, config.backgroundUrl],
  );

  const handleTranscript = useCallback(
    async (file: File) => {
      setTranscriptError(null);
      try {
        const text = await file.text();
        const json: unknown = JSON.parse(text);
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
    config.videoUrl &&
    config.backgroundUrl &&
    config.transcript
  );

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-linear-to-br from-slate-50 to-slate-100">
      <div className="w-full max-w-2xl">
        {/* Branded header */}
        <div className="text-center mb-10">
          <div className="flex justify-center mb-4">
            <Brand size="lg" showTagline />
          </div>
          <p className="text-slate-500 text-sm mt-3">
            Upload a video, background image, and transcript to get started
          </p>
        </div>

        {/* Upload grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <DropZone
            label="Video"
            accept="video/mp4,video/webm,video/ogg"
            fileName={config.videoFileName}
            onFile={handleVideo}
            icon={<span>🎬</span>}
            hint="16:9 recommended"
          />
          <DropZone
            label="Background Image"
            accept="image/png,image/jpeg,image/webp"
            fileName={config.backgroundFileName}
            onFile={handleBackground}
            icon={<span>🖼️</span>}
            hint="16:9 (1920×1080)"
          />
          <DropZone
            label="Transcript JSON"
            accept="application/json,.json"
            fileName={config.transcript ? "transcript.json" : null}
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
                !config.videoUrl && "video",
                !config.backgroundUrl && "background image",
                !config.transcript && "transcript",
              ]
                .filter(Boolean)
                .join(", ")}{" "}
              still needed
            </p>
          )}
        </div>

        {/* Footer branding */}
        <footer className="text-center mt-12">
          <p className="text-[11px] text-slate-300 tracking-wide">
            Powered by{" "}
            <span className="font-semibold bg-linear-to-r from-violet-500 to-pink-500 bg-clip-text text-transparent">
              WrapReel
            </span>{" "}
            · Video layout editor
          </p>
        </footer>
      </div>
    </div>
  );
}
