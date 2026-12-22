import { useCallback, useEffect, useState } from "react";

interface StoredPrefs {
  readonly snapEnabled: boolean;
  readonly followEnabled: boolean;
}

const STORAGE_KEY = "instrument-hub.arrangement.prefs.v1";
const DEFAULTS: StoredPrefs = { snapEnabled: true, followEnabled: true };

function readPrefs(): StoredPrefs {
  if (typeof localStorage === "undefined") return DEFAULTS;

  try {
    const raw = localStorage.getItem(STORAGE_KEY);

    if (raw === null) return DEFAULTS;

    const parsed = JSON.parse(raw) as Partial<StoredPrefs>;

    return {
      snapEnabled:
        typeof parsed.snapEnabled === "boolean"
          ? parsed.snapEnabled
          : DEFAULTS.snapEnabled,
      followEnabled:
        typeof parsed.followEnabled === "boolean"
          ? parsed.followEnabled
          : DEFAULTS.followEnabled,
    };
  } catch {
    return DEFAULTS;
  }
}

function writePrefs(prefs: StoredPrefs): void {
  if (typeof localStorage === "undefined") return;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {}
}

export interface ArrangementPrefs {
  readonly snapEnabled: boolean;
  readonly followEnabled: boolean;
  readonly setSnapEnabled: (enabled: boolean) => void;
  readonly setFollowEnabled: (enabled: boolean) => void;
  readonly toggleSnap: () => void;
  readonly toggleFollow: () => void;
}

export function useArrangementPrefs(): ArrangementPrefs {
  const [prefs, setPrefs] = useState<StoredPrefs>(readPrefs);

  useEffect(() => {
    writePrefs(prefs);
  }, [prefs]);

  const setSnapEnabled = useCallback((enabled: boolean): void => {
    setPrefs((previous) => ({ ...previous, snapEnabled: enabled }));
  }, []);

  const setFollowEnabled = useCallback((enabled: boolean): void => {
    setPrefs((previous) => ({ ...previous, followEnabled: enabled }));
  }, []);

  const toggleSnap = useCallback((): void => {
    setPrefs((previous) => ({
      ...previous,
      snapEnabled: !previous.snapEnabled,
    }));
  }, []);

  const toggleFollow = useCallback((): void => {
    setPrefs((previous) => ({
      ...previous,
      followEnabled: !previous.followEnabled,
    }));
  }, []);

  return {
    snapEnabled: prefs.snapEnabled,
    followEnabled: prefs.followEnabled,
    setSnapEnabled,
    setFollowEnabled,
    toggleSnap,
    toggleFollow,
  };
}
