import ErrorBoundary from "@/components/ErrorBoundary";
import FileUpload from "@/components/FileUpload";
import PlayerLayout from "@/components/PlayerLayout";
import { PlayerProvider } from "@/context/PlayerContext";
import { usePlayerConfig, usePlayerDispatch } from "@/hooks/usePlayer";
import { useEffect, useRef, useState } from "react";

function AppContent() {
  const config = usePlayerConfig();
  const { dispatch } = usePlayerDispatch();
  const defaultsLoadedRef = useRef(false);

  const [isLoadingAssets, setIsLoadingAssets] = useState(true);

  // Auto-load sample inputs on mount
  useEffect(() => {
    if (defaultsLoadedRef.current) return;
    defaultsLoadedRef.current = true;

    async function loadAssets() {
      try {
        const { fetchInitialAssets } = await import("@/services/api");
        const { transcript, videoUrl, backgroundUrl } =
          await fetchInitialAssets();

        dispatch({
          type: "LOAD_DEFAULTS",
          videoUrl,
          backgroundUrl,
          transcript,
        });
      } catch (error) {
        console.error("Failed to load initial assets:", error);
      } finally {
        setIsLoadingAssets(false);
      }
    }

    loadAssets();
  }, [dispatch]);

  const allLoaded = !!(
    config.videoUrl &&
    config.backgroundUrl &&
    config.transcript
  );

  if (isLoadingAssets) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50 text-gray-500">
        <p className="animate-pulse text-lg font-medium">
          Loading initial assets...
        </p>
      </div>
    );
  }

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
