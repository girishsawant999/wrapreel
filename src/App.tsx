import ErrorBoundary from "@/components/ErrorBoundary";
import FileUpload from "@/components/FileUpload";
import PlayerLayout from "@/components/PlayerLayout";
import { PlayerProvider } from "@/context/PlayerContext";
import { usePlayerConfig, usePlayerDispatch } from "@/hooks/usePlayer";
import type { Transcript } from "@/types";
import { useEffect, useRef } from "react";

function AppContent() {
  const config = usePlayerConfig();
  const { dispatch } = usePlayerDispatch();
  const defaultsLoadedRef = useRef(false);

  // Auto-load sample inputs on mount
  useEffect(() => {
    if (defaultsLoadedRef.current) return;
    defaultsLoadedRef.current = true;

    fetch("/samples/transcript.json")
      .then((res) => res.json())
      .then((transcript: Transcript) => {
        dispatch({
          type: "LOAD_DEFAULTS",
          videoUrl: "/samples/sample.webm",
          backgroundUrl: "/samples/background.png",
          transcript,
        });
      })
      .catch(() => {
        // Samples not available — user will upload manually
      });
  }, [dispatch]);

  const allLoaded = !!(
    config.videoUrl &&
    config.backgroundUrl &&
    config.transcript
  );

  return allLoaded ? (
    <ErrorBoundary>
      <PlayerLayout />
    </ErrorBoundary>
  ) : (
    <FileUpload />
  );
}

function App() {
  return (
    <PlayerProvider>
      <AppContent />
    </PlayerProvider>
  );
}

export default App;
