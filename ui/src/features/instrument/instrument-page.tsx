import type { ReactElement, ReactNode } from "react";

import type { EffectDragPayload } from "../grid";

import type {
  ControlAudioChannel,
  ControlFxChain,
  ControlFxInsertUpdate,
  ControlFxMeterState,
  ControlFxSpectrumState,
  ControlFxTunerState,
  ControlPatch,
  ControlPatchSourceRequest,
  ControlPlugin,
  ControlTrack,
} from "../../api/client";
import { InsertChain } from "./components/insert-chain";
import { InstrumentCard } from "./components/instrument-card";
import { InstrumentFrame } from "./components/instrument-frame";

export interface InstrumentPageProps {
  readonly patch: ControlPatch | null;
  readonly armedSlot: number;
  readonly following?: boolean;
  readonly chain?: ControlFxChain | null;
  readonly chainUnavailable?: boolean;
  readonly chainBusy?: boolean;
  readonly sourceBusy?: boolean;
  readonly editorOpen?: boolean;
  readonly editorBusy?: boolean;
  readonly captureBusy?: boolean;
  readonly plugins?: readonly ControlPlugin[] | null;
  readonly pluginsUnavailable?: boolean;
  readonly audioInputs?: readonly ControlAudioChannel[] | null;
  readonly track?: ControlTrack | null;
  readonly extraControls?: ReactNode;
  readonly loading?: boolean;

  readonly onSourceChange?: (
    slot: number,
    source: ControlPatchSourceRequest,
  ) => void;
  readonly onOpenEditor?: (slot: number) => void;
  readonly onReloadPlugin?: (slot: number) => void;
  readonly reloadBusy?: boolean;
  readonly onCaptureState?: (slot: number) => void;
  readonly onDropEffect?: (payload: EffectDragPayload) => void;
  readonly onRemoveInsert?: (slot: number, index: number) => void;
  readonly onToggleBypass?: (
    slot: number,
    index: number,
    bypassed: boolean,
  ) => void;
  readonly onMoveInsert?: (slot: number, from: number, to: number) => void;
  readonly onUpdateInsert?: (
    slot: number,
    index: number,
    update: ControlFxInsertUpdate,
  ) => void;
  readonly onReadTuner?: (
    slot: number,
    index: number,
  ) => Promise<ControlFxTunerState>;
  readonly onReadSpectrum?: (
    slot: number,
    index: number,
  ) => Promise<ControlFxSpectrumState>;
  readonly onReadMeter?: (
    slot: number,
    index: number,
  ) => Promise<ControlFxMeterState>;
  readonly onRetryChain?: (slot: number) => void;
  readonly onRenameTrack?: (trackIndex: number, name: string) => void;
}

export function InstrumentPage({
  patch,
  armedSlot,
  following = true,
  chain = null,
  chainUnavailable = false,
  chainBusy = false,
  sourceBusy = false,
  editorOpen = false,
  editorBusy = false,
  captureBusy = false,
  plugins = null,
  pluginsUnavailable = false,
  audioInputs = null,
  track = null,
  extraControls,
  loading = false,
  onSourceChange,
  onOpenEditor,
  onReloadPlugin,
  reloadBusy = false,
  onCaptureState,
  onDropEffect,
  onRemoveInsert,
  onToggleBypass,
  onMoveInsert,
  onUpdateInsert,
  onReadTuner,
  onReadSpectrum,
  onReadMeter,
  onRetryChain,
  onRenameTrack,
}: InstrumentPageProps): ReactElement {
  return (
    <InstrumentFrame
      patch={patch}
      armedSlot={armedSlot}
      following={following}
      loading={loading}
      track={track}
      {...(onRenameTrack !== undefined ? { onRenameTrack } : {})}
    >
      {patch === null ? null : (
        <InsertChain
          slot={patch.slot}
          chain={chain}
          chainUnavailable={chainUnavailable}
          chainBusy={chainBusy}
          active={patch.slot === armedSlot}
          leading={
            <InstrumentCard
              patch={patch}
              armedSlot={armedSlot}
              following={following}
              track={track}
              sourceBusy={sourceBusy}
              editorOpen={editorOpen}
              editorBusy={editorBusy}
              reloadBusy={reloadBusy}
              captureBusy={captureBusy}
              plugins={plugins}
              pluginsUnavailable={pluginsUnavailable}
              audioInputs={audioInputs}
              {...(extraControls !== undefined ? { extraControls } : {})}
              {...(onSourceChange !== undefined ? { onSourceChange } : {})}
              {...(onOpenEditor !== undefined ? { onOpenEditor } : {})}
              {...(onReloadPlugin !== undefined ? { onReloadPlugin } : {})}
              {...(onCaptureState !== undefined ? { onCaptureState } : {})}
              {...(onRenameTrack !== undefined ? { onRenameTrack } : {})}
            />
          }
          {...(onDropEffect !== undefined ? { onDropEffect } : {})}
          {...(onRemoveInsert !== undefined ? { onRemoveInsert } : {})}
          {...(onToggleBypass !== undefined ? { onToggleBypass } : {})}
          {...(onMoveInsert !== undefined ? { onMoveInsert } : {})}
          {...(onUpdateInsert !== undefined ? { onUpdateInsert } : {})}
          {...(onReadTuner !== undefined ? { onReadTuner } : {})}
          {...(onReadSpectrum !== undefined ? { onReadSpectrum } : {})}
          {...(onReadMeter !== undefined ? { onReadMeter } : {})}
          {...(onRetryChain !== undefined ? { onRetryChain } : {})}
        />
      )}
    </InstrumentFrame>
  );
}
