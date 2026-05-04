"use client";

import { useEffect, useRef, useState } from "react";

type WatchlistItemProps = {
  item: string;
  onRename: (currentName: string, nextName: string) => Promise<void>;
  onDelete: (name: string) => Promise<void>;
};

export function WatchlistItem({ item, onRename, onDelete }: WatchlistItemProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [draftName, setDraftName] = useState(item);
  const [isSaving, setIsSaving] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isEditing) {
      setDraftName(item);
    }
  }, [item, isEditing]);

  useEffect(() => {
    if (!isMenuOpen) {
      return;
    }

    const onPointerDown = (event: MouseEvent) => {
      if (!menuRef.current) {
        return;
      }

      if (!menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", onPointerDown);

    return () => {
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [isMenuOpen]);

  const submitRename = async () => {
    const trimmedDraftName = draftName.trim();

    if (!trimmedDraftName) {
      return;
    }

    if (trimmedDraftName === item) {
      setIsEditing(false);
      return;
    }

    setIsSaving(true);

    try {
      await onRename(item, trimmedDraftName);
      setIsEditing(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    const shouldDelete = window.confirm(
      `Delete "${item}" from watchlist? This action cannot be undone.`,
    );

    if (!shouldDelete) {
      return;
    }

    setIsSaving(true);

    try {
      await onDelete(item);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <li className="rounded-xl border border-[var(--line)] bg-white/85 px-3 py-2 text-sm text-[var(--muted)]">
      <div className="flex items-center gap-3">
        {isEditing ? (
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <label className="sr-only" htmlFor={`watchlist-input-${item}`}>
              Rename watchlist item
            </label>
            <input
              id={`watchlist-input-${item}`}
              value={draftName}
              disabled={isSaving}
              onChange={(event) => setDraftName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void submitRename();
                }

                if (event.key === "Escape") {
                  event.preventDefault();
                  setIsEditing(false);
                  setDraftName(item);
                }
              }}
              className="min-w-0 flex-1 rounded-lg border border-[var(--line)] bg-white px-2 py-1 text-sm text-[var(--ink)] outline-none transition focus:border-[var(--primary)] disabled:opacity-70"
            />
            <button
              type="button"
              onClick={() => void submitRename()}
              disabled={isSaving || !draftName.trim()}
              className="rounded-lg border border-[var(--line)] bg-white px-2 py-1 text-xs font-semibold text-[var(--ink)] transition enabled:hover:border-[var(--primary)] enabled:hover:text-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                setIsEditing(false);
                setDraftName(item);
              }}
              disabled={isSaving}
              className="rounded-lg border border-[var(--line)] bg-white px-2 py-1 text-xs font-semibold text-[var(--muted)] transition enabled:hover:text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        ) : (
          <p className="min-w-0 flex-1 truncate">{item}</p>
        )}

        {!isEditing ? (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setIsMenuOpen((open) => !open)}
              disabled={isSaving}
              aria-haspopup="menu"
              aria-expanded={isMenuOpen}
              aria-label={`Watchlist actions for ${item}`}
              className="rounded-lg border border-[var(--line)] bg-white px-2 py-1 text-xs font-semibold text-[var(--muted)] transition enabled:hover:border-[var(--primary)] enabled:hover:text-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Actions
            </button>

            {isMenuOpen ? (
              <div
                role="menu"
                className="absolute right-0 z-10 mt-1 min-w-[120px] rounded-lg border border-[var(--line)] bg-white p-1 shadow-sm"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsMenuOpen(false);
                    setIsEditing(true);
                  }}
                  className="block w-full rounded-md px-2 py-1 text-left text-xs text-[var(--ink)] transition hover:bg-[var(--surface-soft)]"
                >
                  Rename
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsMenuOpen(false);
                    void handleDelete();
                  }}
                  className="block w-full rounded-md px-2 py-1 text-left text-xs text-[var(--warning)] transition hover:bg-[var(--surface-soft)]"
                >
                  Delete
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </li>
  );
}
