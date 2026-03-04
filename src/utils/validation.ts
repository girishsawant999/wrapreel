import type { Transcript } from "@/types";

/**
 * Runtime check that an unknown value conforms to the `Transcript` shape.
 */
export function validateTranscript(data: unknown): data is Transcript {
  if (!data || typeof data !== "object") return false;
  const obj = data as Record<string, unknown>;
  if (typeof obj.text !== "string") return false;
  if (!Array.isArray(obj.words)) return false;
  return obj.words.every(
    (w: unknown) =>
      w !== null &&
      typeof w === "object" &&
      typeof (w as Record<string, unknown>).text === "string" &&
      typeof (w as Record<string, unknown>).start === "number" &&
      typeof (w as Record<string, unknown>).end === "number",
  );
}
