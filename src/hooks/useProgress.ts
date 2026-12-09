import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'morning_grace_progress_v1';

interface ProgressState {
  watchedIds: string[];
  lastWatchedId: string | null;
  lastWatchedAt: string | null;
}

const DEFAULT_STATE: ProgressState = {
  watchedIds: [],
  lastWatchedId: null,
  lastWatchedAt: null,
};

function loadProgress(): ProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw);
    return {
      watchedIds: Array.isArray(parsed.watchedIds) ? parsed.watchedIds : [],
      lastWatchedId: typeof parsed.lastWatchedId === 'string' ? parsed.lastWatchedId : null,
      lastWatchedAt: typeof parsed.lastWatchedAt === 'string' ? parsed.lastWatchedAt : null,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function useProgress() {
  const [state, setState] = useState<ProgressState>(loadProgress);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const markWatched = useCallback((videoId: string) => {
    setState((prev) => ({
      watchedIds: prev.watchedIds.includes(videoId)
        ? prev.watchedIds
        : [...prev.watchedIds, videoId],
      lastWatchedId: videoId,
      lastWatchedAt: new Date().toISOString(),
    }));
  }, []);

  const toggleWatched = useCallback((videoId: string) => {
    setState((prev) => {
      const exists = prev.watchedIds.includes(videoId);
      return {
        ...prev,
        watchedIds: exists
          ? prev.watchedIds.filter((id) => id !== videoId)
          : [...prev.watchedIds, videoId],
      };
    });
  }, []);

  const isWatched = useCallback(
    (videoId: string) => state.watchedIds.includes(videoId),
    [state.watchedIds]
  );

  return {
    watchedIds: state.watchedIds,
    lastWatchedId: state.lastWatchedId,
    markWatched,
    toggleWatched,
    isWatched,
  };
}
