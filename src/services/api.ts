import type { Transcript } from "@/types";

export interface MockInitialAssetsResponse {
  transcript: Transcript;
  videoUrl: string;
  backgroundUrl: string;
}

/**
 * Simulates fetching initial assets from an API.
 * In a real application, this would be an actual fetch request.
 */
export async function fetchInitialAssets(): Promise<MockInitialAssetsResponse> {
  // Simulate network latency
  await new Promise((resolve) => setTimeout(resolve, 1000));

  const res = await fetch("/samples/transcript.json");
  if (!res.ok) {
    throw new Error(`Failed to fetch transcript: ${res.statusText}`);
  }
  const transcript = (await res.json()) as Transcript;

  return {
    transcript,
    videoUrl: "/samples/video.mp4",
    backgroundUrl: "/samples/background.jpg",
  };
}
