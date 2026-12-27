import { useEffect, useRef, useState } from "react";

const DEFAULT_DELAY_MS = 300;

export function useDebouncedSearch(
  committedValue: string,
  onCommit: (value: string) => void,
  delayMs = DEFAULT_DELAY_MS,
  resetKey = "",
) {
  const [draft, setDraft] = useState(committedValue);
  const [syncedCommitted, setSyncedCommitted] = useState(committedValue);
  const [syncedResetKey, setSyncedResetKey] = useState(resetKey);
  const timeoutRef = useRef<number | null>(null);
  const committedRef = useRef(committedValue);
  const onCommitRef = useRef(onCommit);

  if (committedValue !== syncedCommitted || resetKey !== syncedResetKey) {
    setSyncedCommitted(committedValue);
    setSyncedResetKey(resetKey);
    setDraft(committedValue);
  }

  useEffect(() => {
    committedRef.current = committedValue;
    onCommitRef.current = onCommit;
  }, [committedValue, onCommit]);

  const cancel = () => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  useEffect(() => {
    cancel();
  }, [committedValue, resetKey]);

  useEffect(() => () => cancel(), []);

  const setSearch = (value: string) => {
    setDraft(value);
    cancel();
    timeoutRef.current = window.setTimeout(() => {
      timeoutRef.current = null;
      const next = value.trim();
      if (next === committedRef.current.trim()) {
        return;
      }

      onCommitRef.current(next);
    }, delayMs);
  };

  const resetToCommitted = () => {
    cancel();
    setDraft(committedRef.current);
  };

  return {
    draft,
    setSearch,
    cancel,
    resetToCommitted,
    isPending: draft.trim() !== committedValue.trim(),
  };
}
