import type { ReactElement } from "react";

import { linkPhase, type RemoteLinkSnapshot } from "../utils/meter-link";
import type { RemoteConnection, RemoteModel } from "../utils/model";
import { RemoteHeader } from "./remote-header";
import { TrackGrid } from "./track-grid";
import type { RemoteContrast } from "../utils/theme";
import type { WakeLockStatus } from "../types/wake-lock-types";

export type { RemoteConnection } from "../utils/model";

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
      className="[--remote-gap:8px] [--remote-bg:var(--ab-deep)] [--remote-text:var(--ab-text)] [--remote-card:var(--ab-row)] [--remote-line:var(--ab-line)] [--remote-muted:var(--ab-muted)] flex flex-col gap-[var(--remote-gap)] w-[100%] max-w-[100%] min-w-[0] min-h-[100dvh] p-[var(--ih-space-3)] [background:var(--remote-bg)] text-[var(--remote-text)] overflow-x-clip [&_button]:min-w-[44px] [&_button]:min-h-[44px] [&_button]:[border:1px_solid_var(--remote-line)] [&_button]:rounded-[var(--ih-radius)] [&_button]:[background:var(--ab-row)] [&_button]:text-[var(--ab-text)] [&_button]:[font:inherit] [&_button]:text-[14px] [&_button]:font-semibold [&_button]:[touch-action:manipulation] [&_button]:[-webkit-tap-highlight-color:transparent] [&_button]:select-none [&_button]:cursor-pointer [&_button]:[transition:border-color_80ms_linear,_background-color_80ms_linear] [&_button:hover:not(:disabled)]:[border-color:var(--ab-line-soft)] [&_button:hover:not(:disabled)]:[background:var(--ab-hover)] [&_button:hover:not(:disabled)]:text-[var(--ab-text-bright)] [&_button:active:not(:disabled)]:[background:var(--ab-stage)] [&_button:focus-visible]:[outline:2px_solid_var(--ab-orange)] [&_button:focus-visible]:outline-offset-[1px] [&_button:disabled]:opacity-[0.45] [&_button:disabled]:cursor-default max-[430px]:gap-[6px] max-[430px]:p-[10px] [&[data-contrast=high]]:[--remote-bg:#000000] [&[data-contrast=high]]:[--remote-card:#000000] [&[data-contrast=high]]:[--remote-line:#ffffff] [&[data-contrast=high]]:[--remote-muted:#e8e8e8] [&[data-contrast=high]]:[--remote-text:#ffffff] [&[data-contrast=high]]:[color-scheme:dark] [&[data-contrast=high]_button]:[border-color:#ffffff] [&[data-contrast=high]_button]:[background:#000000] [&[data-contrast=high]_button]:text-[#ffffff] [&[data-contrast=high]_button:hover:not(:disabled)]:[border-color:var(--ab-orange-bright)] [&[data-contrast=high]_button:hover:not(:disabled)]:[background:#101010] [&[data-contrast=high]_button:focus-visible]:[outline:2px_solid_var(--ab-orange-bright)] motion-reduce:[&_button]:[transition:none] remote"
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
