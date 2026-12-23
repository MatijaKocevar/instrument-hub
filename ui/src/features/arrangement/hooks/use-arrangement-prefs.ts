import { useCallback, useEffect, useState } from "react";

import {
  isScaleModeId,
  isScaleRoot,
  normalizeScaleRoot,
  type ScaleModeId,
} from "../editor/midi/utils/midi-roll-scale";

interface StoredPrefs {
  readonly snapEnabled: boolean;
  readonly followEnabled: boolean;
  readonly scaleEnabled: boolean;
  readonly scaleRoot: number;
  readonly scaleMode: ScaleModeId;
}

const STORAGE_KEY = "instrument-hub.arrangement.prefs.v1";
const DEFAULTS: StoredPrefs = {
  snapEnabled: true,
  followEnabled: true,
  scaleEnabled: false,
  scaleRoot: 0,
  scaleMode: "major",
};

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
      scaleEnabled:
        typeof parsed.scaleEnabled === "boolean"
          ? parsed.scaleEnabled
          : DEFAULTS.scaleEnabled,
      scaleRoot: isScaleRoot(parsed.scaleRoot)
        ? parsed.scaleRoot
        : DEFAULTS.scaleRoot,
      scaleMode: isScaleModeId(parsed.scaleMode)
        ? parsed.scaleMode
        : DEFAULTS.scaleMode,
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
  readonly scaleEnabled: boolean;
  readonly scaleRoot: number;
  readonly scaleMode: ScaleModeId;
  readonly setSnapEnabled: (enabled: boolean) => void;
  readonly setFollowEnabled: (enabled: boolean) => void;
  readonly setScaleEnabled: (enabled: boolean) => void;
  readonly setScaleRoot: (root: number) => void;
  readonly setScaleMode: (mode: ScaleModeId) => void;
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

  const setScaleEnabled = useCallback((enabled: boolean): void => {
    setPrefs((previous) => ({ ...previous, scaleEnabled: enabled }));
  }, []);

  const setScaleRoot = useCallback((root: number): void => {
    if (!Number.isFinite(root)) return;

    const normalized = normalizeScaleRoot(root);

    setPrefs((previous) => ({ ...previous, scaleRoot: normalized }));
  }, []);

  const setScaleMode = useCallback((mode: ScaleModeId): void => {
    if (!isScaleModeId(mode)) return;

    setPrefs((previous) => ({ ...previous, scaleMode: mode }));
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
    scaleEnabled: prefs.scaleEnabled,
    scaleRoot: prefs.scaleRoot,
    scaleMode: prefs.scaleMode,
    setSnapEnabled,
    setFollowEnabled,
    setScaleEnabled,
    setScaleRoot,
    setScaleMode,
    toggleSnap,
    toggleFollow,
  };
}
