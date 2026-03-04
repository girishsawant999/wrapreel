import { usePlayerConfig, usePlayerDispatch } from "@/hooks/usePlayer";
import { validateTranscript } from "@/utils/validation";
import { useCallback, useState } from "react";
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
            fileName={config.videoFileName}
            onFile={handleVideo}
            icon={<span>🎬</span>}
          />
          <DropZone
            label="Background Image"
            accept="image/png,image/jpeg,image/webp"
            fileName={config.backgroundFileName}
            onFile={handleBackground}
            icon={<span>🖼️</span>}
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
      </div>
    </div>
  );
}
