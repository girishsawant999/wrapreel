import type { SkipRegion } from "@/types";

/**
 * Merge overlapping/adjacent skip regions into a minimal set.
 */
export function mergeRegions(regions: SkipRegion[]): SkipRegion[] {
  if (regions.length === 0) return [];
  const sorted = [...regions].sort((a, b) => a.start - b.start);
  const merged: SkipRegion[] = [{ ...sorted[0] }];

  for (let i = 1; i < sorted.length; i++) {
    const last = merged[merged.length - 1];
    const current = sorted[i];
    if (current.start <= last.end) {
      last.end = Math.max(last.end, current.end);
    } else {
      merged.push({ ...current });
    }
  }
  return merged;
}

/**
 * Remove a region from an existing set, splitting any overlapping regions.
 */
export function subtractRegion(
  regions: SkipRegion[],
  regionToRemove: SkipRegion,
): SkipRegion[] {
  const result: SkipRegion[] = [];
  for (const r of regions) {
    // Epsilon to prevent float issues when checking overlap
    if (
      r.end <= regionToRemove.start + 0.001 ||
      r.start >= regionToRemove.end - 0.001
    ) {
      result.push(r);
    } else {
      if (r.start < regionToRemove.start) {
        result.push({ start: r.start, end: regionToRemove.start });
      }
      if (r.end > regionToRemove.end) {
        result.push({ start: regionToRemove.end, end: r.end });
      }
    }
  }
  return result;
}

/**
 * Total seconds of skipped regions.
 */
export function totalSkippedDuration(regions: SkipRegion[]): number {
  return regions.reduce((sum, r) => sum + (r.end - r.start), 0);
}

/**
 * Convert a real video time to an adjusted time that excludes skipped
 * durations before it. Regions must be sorted by `start`.
 */
export function toAdjustedTime(
  realTime: number,
  sortedRegions: SkipRegion[],
): number {
  let skipped = 0;
  for (const r of sortedRegions) {
    if (realTime <= r.start) break;
    if (realTime >= r.end) {
      skipped += r.end - r.start;
    } else {
      skipped += realTime - r.start;
    }
  }
  return realTime - skipped;
}
