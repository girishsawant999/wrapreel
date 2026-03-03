import { useEffect, useRef } from "react";
import FileUpload from "./components/FileUpload";
import PlayerLayout from "./components/PlayerLayout";
import { PlayerProvider } from "./context/PlayerContext";
import { usePlayer } from "./hooks/usePlayer";
import type { Transcript } from "./types";

function AppContent() {
  const { state, dispatch } = usePlayer();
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
    state.videoUrl &&
    state.backgroundUrl &&
    state.transcript
  );

  return allLoaded ? <PlayerLayout /> : <FileUpload />;
}

function App() {
  return (
    <PlayerProvider>
      <AppContent />
    </PlayerProvider>
  );
}

export default App;
