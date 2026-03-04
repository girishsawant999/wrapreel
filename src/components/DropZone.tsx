import clsx from "clsx";
import { memo, useCallback, useRef, useState } from "react";

// ── Types ───────────────────────────────────────────────────────────────────

interface DropZoneProps {
  label: string;
  accept: string;
  /** Display name of the loaded file, or null if nothing loaded yet. */
  fileName: string | null;
  onFile: (file: File) => void;
  icon: React.ReactNode;
  /** Optional hint text shown below the label (e.g. aspect ratio). */
  hint?: string | null;
  error?: string | null;
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function getBorderClasses(hasFile: boolean, dragOver: boolean): string {
  return clsx(
    hasFile && "border-emerald-400 bg-emerald-50",
    !hasFile && dragOver && "border-primary-400 bg-primary-50",
    !hasFile &&
      !dragOver &&
      "border-slate-300 bg-white hover:border-primary-300 hover:bg-slate-50",
  );
}

// ── Component ───────────────────────────────────────────────────────────────

function DropZone({
  label,
  accept,
  fileName,
  onFile,
  icon,
  hint,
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

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setDragOver(false);
  }, []);

  const handleClick = useCallback(() => {
    inputRef.current?.click();
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      inputRef.current?.click();
    }
  }, []);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (f) onFile(f);
    },
    [onFile],
  );

  const hasFile = !!fileName;

  return (
    <button
      type="button"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={clsx(
        "flex flex-col items-center justify-center gap-3 p-8 rounded-2xl border-2 border-dashed",
        "cursor-pointer transition-all duration-200 min-h-45 w-full",
        getBorderClasses(hasFile, dragOver),
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={handleFileChange}
      />

      <div
        className={clsx(
          "text-3xl",
          hasFile ? "text-emerald-500" : "text-slate-400",
        )}
      >
        {hasFile ? "✓" : icon}
      </div>

      <div className="text-center">
        <p className="text-sm font-medium text-slate-700">{label}</p>
        {hint && <p className="text-[10px] text-slate-400 mt-0.5">{hint}</p>}
        {hasFile ? (
          <p className="text-xs text-emerald-600 mt-1 truncate max-w-50">
            {fileName}
          </p>
        ) : (
          <p className="text-xs text-slate-400 mt-1">Click or drag & drop</p>
        )}
      </div>

      {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
    </button>
  );
}

export default memo(DropZone);
