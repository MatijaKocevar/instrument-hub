import type { ReactElement } from "react";

import { linkPhase, type RemoteLinkSnapshot } from "./MeterLink";
import type { RemoteConnection, RemoteModel } from "./model";
import { RemoteHeader } from "./RemoteHeader";
import { TrackGrid } from "./TrackGrid";
import type { RemoteContrast } from "./theme";
import type { WakeLockStatus } from "./wakeLockTypes";
import "./remote.css";

export type { RemoteConnection } from "./model";

export interface RemoteViewProps {
  readonly model: RemoteModel;
  readonly connection?: RemoteConnection;
  readonly loading?: boolean;
  readonly link?: RemoteLinkSnapshot | null;
  readonly contrast?: RemoteContrast;
  readonly wakeLock?: WakeLockStatus;
  readonly onToggleContrast?: () => void;
  readonly onSelect?: (slot: number) => void;
  readonly onOpenMidi?: (() => void) | undefined;
  readonly midiOn?: boolean;
}

export function RemoteView({
  model,
  connection = "idle",
  loading = false,
  link = null,
  contrast = "high",
  wakeLock = "idle",
  onToggleContrast,
  onSelect,
  onOpenMidi,
  midiOn = false,
}: RemoteViewProps): ReactElement {
  return (
    <main
      className="remote"
      aria-label="Stage remote"
      data-testid="remote"
      data-theme="stage"
      data-contrast={contrast}
      data-connection={connection}
      data-link={linkPhase(link)}
      data-wake-lock={wakeLock}
      data-armed-slot={model.armedSlot}
    >
      <RemoteHeader
        applicationName={model.applicationName}
        connection={connection}
        contrast={contrast}
        wakeLock={wakeLock}
        onToggleContrast={onToggleContrast}
        onOpenMidi={onOpenMidi}
        midiOn={midiOn}
      />

      <TrackGrid model={model} loading={loading} onSelect={onSelect} />
    </main>
  );
}
