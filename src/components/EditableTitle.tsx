import { usePlayerConfig, usePlayerDispatch } from "@/hooks/usePlayer";
import { PencilSimple } from "@phosphor-icons/react";
import { memo, useCallback, useEffect, useRef, useState } from "react";

function EditableTitle() {
  const { projectTitle } = usePlayerConfig();
  const { dispatch } = usePlayerDispatch();
  const [editState, setEditState] = useState<
    { isEditing: false } | { isEditing: true; draft: string }
  >({ isEditing: false });
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus + select on entering edit mode
  useEffect(() => {
    if (editState.isEditing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editState.isEditing]);

  const startEditing = useCallback(() => {
    setEditState({ isEditing: true, draft: projectTitle });
  }, [projectTitle]);

  const commit = useCallback(() => {
    if (!editState.isEditing) return;
    const trimmed = editState.draft.trim();
    const finalTitle = trimmed || "Untitled Project";
    dispatch({ type: "SET_PROJECT_TITLE", title: finalTitle });
    setEditState({ isEditing: false });
  }, [editState, dispatch]);

  const cancel = useCallback(() => {
    setEditState({ isEditing: false });
  }, []);

  const handleDraftChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setEditState({ isEditing: true, draft: e.target.value });
    },
    [],
  );

  const handleInputKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") commit();
      if (e.key === "Escape") cancel();
    },
    [commit, cancel],
  );

  if (editState.isEditing) {
    return (
      <div className="flex items-center gap-2 bg-white border-2 border-blue-400 rounded-lg px-3 py-1.5 shadow-[0_0_0_3px_rgba(59,130,246,0.15)]">
        <PencilSimple size={14} weight="bold" className="text-blue-500 shrink-0" />
        <input
          ref={inputRef}
          value={editState.draft}
          onChange={handleDraftChange}
          onBlur={commit}
          onKeyDown={handleInputKeyDown}
          className="text-[15px] font-semibold tracking-tight text-slate-900 bg-transparent outline-none w-full max-w-72"
          maxLength={80}
        />
      </div>
    );
  }

  return (
    <div
      onDoubleClick={startEditing}
      title="Double-click to rename"
      className="group flex items-center gap-2 cursor-default select-none rounded-lg px-3 py-1.5 border-2 border-transparent hover:border-slate-200 hover:bg-slate-50 transition-all"
    >
      <h1 className="text-[15px] font-semibold tracking-tight text-slate-900">
        {projectTitle}
      </h1>
      <PencilSimple
        size={14}
        weight="bold"
        className="text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity"
      />
    </div>
  );
}

export default memo(EditableTitle);