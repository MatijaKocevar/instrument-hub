import type { ReactElement } from "react";

import type {
  ControlAudioChannel,
  ControlFxChain,
  ControlFxInsertRequest,
  ControlFxInsertUpdate,
  ControlFxMeterState,
  ControlFxTunerState,
  ControlPatch,
  ControlPatchSourceRequest,
  ControlPlugin,
  ControlTrack,
} from "../../api/client";
import { InsertChain } from "./components/insert-chain";
import { InstrumentFrame } from "./components/instrument-frame";
import { SaveSoundAction } from "./components/save-sound-action";
import { SourceCard } from "./components/source-card";
import { SourceEditor } from "./components/source-editor";
import { SourcePicker } from "./components/source-picker";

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
  readonly loading?: boolean;

  readonly onSourceChange?: (
    slot: number,
    source: ControlPatchSourceRequest,
  ) => void;
  readonly onOpenEditor?: (slot: number) => void;
  readonly onReloadPlugin?: (slot: number) => void;
  readonly reloadBusy?: boolean;
  readonly onCaptureState?: (slot: number) => void;
  readonly onAddInsert?: (slot: number, insert: ControlFxInsertRequest) => void;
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
  readonly onReadMeter?: (
    slot: number,
    index: number,
  ) => Promise<ControlFxMeterState>;
  readonly onRetryChain?: (slot: number) => void;
  readonly onAssignHotFx?: (
    trackIndex: number,
    hot: number,
    insertId: string | null,
  ) => void;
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
  loading = false,
  onSourceChange,
  onOpenEditor,
  onReloadPlugin,
  reloadBusy = false,
  onCaptureState,
  onAddInsert,
  onRemoveInsert,
  onToggleBypass,
  onMoveInsert,
  onUpdateInsert,
  onReadTuner,
  onReadMeter,
  onRetryChain,
  onAssignHotFx,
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
        <>
          <SourceCard patch={patch}>
            <div className="grid grid-cols-[minmax(0,_1fr)_minmax(0,_1fr)] gap-[var(--ih-space-1)_var(--ih-space-4)] pt-[var(--ih-space-2)] [border-top:1px_solid_var(--ih-border)] max-[1200px]:grid-cols-[minmax(0,_1fr)] [.stage\_\_instrument_.instrument\_\_source-card_&]:flex [.stage\_\_instrument_.instrument\_\_source-card_&]:flex-none [.stage\_\_instrument_.instrument\_\_source-card_&]:items-center [.stage\_\_instrument_.instrument\_\_source-card_&]:gap-[var(--ih-space-1)] [.stage\_\_instrument_.instrument\_\_source-card_&]:p-[0] [.stage\_\_instrument_.instrument\_\_source-card_&]:[border:0] max-[900px]:[.stage\_\_instrument_.instrument\_\_source-card_&]:flex-full max-[900px]:[.stage\_\_instrument_.instrument\_\_source-card_&]:flex-wrap max-[900px]:[.stage\_\_instrument_.instrument\_\_source-card_&]:justify-start instrument__source-actions">
              <SourceEditor
                patch={patch}
                editorOpen={editorOpen}
                editorBusy={editorBusy}
                {...(onOpenEditor !== undefined ? { onOpenEditor } : {})}
                {...(onReloadPlugin !== undefined
                  ? {
                      onReload: () => {
                        onReloadPlugin(patch.slot);
                      },
                    }
                  : {})}
                reloadBusy={reloadBusy}
              />

              <SaveSoundAction
                patch={patch}
                captureBusy={captureBusy}
                {...(onCaptureState !== undefined ? { onCaptureState } : {})}
              />
            </div>

            <SourcePicker
              patch={patch}
              plugins={plugins}
              pluginsUnavailable={pluginsUnavailable}
              audioInputs={audioInputs}
              sourceBusy={sourceBusy}
              {...(onSourceChange !== undefined ? { onSourceChange } : {})}
            />
          </SourceCard>

          <div className="grid grid-cols-[minmax(0,_1fr)] items-stretch gap-[var(--ih-space-3)] min-w-[0] min-h-[0] flex-auto max-[900px]:grid-cols-[minmax(0,_1fr)] [.stage\_\_instrument_&]:grid-cols-[minmax(0,_1fr)] [.stage\_\_instrument_&]:flex-auto [.stage\_\_instrument_&]:min-h-[0] max-[900px]:[.stage\_\_instrument_&]:flex-none instrument__workspace">
            <div className="flex flex-col gap-[var(--ih-space-1)] min-w-[0] min-h-[0] overflow-y-auto [scrollbar-color:var(--ih-border-strong)_var(--ih-inset)] max-[900px]:overflow-y-visible [.stage\_\_instrument_&]:flex-auto [.stage\_\_instrument_&]:gap-[var(--ih-space-1)] [.stage\_\_instrument_&]:min-h-[0] [.stage\_\_instrument_&]:overflow-hidden max-[900px]:[.stage\_\_instrument_&]:flex-none max-[900px]:[.stage\_\_instrument_&]:overflow-visible instrument__grid">
              <InsertChain
                slot={patch.slot}
                chain={chain}
                chainUnavailable={chainUnavailable}
                chainBusy={chainBusy}
                plugins={plugins}
                track={track}
                {...(onAddInsert !== undefined ? { onAddInsert } : {})}
                {...(onRemoveInsert !== undefined ? { onRemoveInsert } : {})}
                {...(onToggleBypass !== undefined ? { onToggleBypass } : {})}
                {...(onMoveInsert !== undefined ? { onMoveInsert } : {})}
                {...(onUpdateInsert !== undefined ? { onUpdateInsert } : {})}
                {...(onReadTuner !== undefined ? { onReadTuner } : {})}
                {...(onReadMeter !== undefined ? { onReadMeter } : {})}
                active={patch.slot === armedSlot}
                {...(onRetryChain !== undefined ? { onRetryChain } : {})}
                {...(onAssignHotFx !== undefined ? { onAssignHotFx } : {})}
              />
            </div>
          </div>
        </>
      )}
    </InstrumentFrame>
  );
}
