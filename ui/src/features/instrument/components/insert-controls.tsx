import type { ReactElement } from "react";

import type {
  ControlFxInsert,
  ControlFxInsertUpdate,
  ControlFxMeterState,
  ControlFxSpectrumState,
  ControlFxTunerState,
} from "../../../api/client";
import { ChorusControls } from "./chorus-controls";
import { CompressorControls } from "./compressor-controls";
import { DeEsserControls } from "./deesser-controls";
import { DelayControls } from "./delay-controls";
import { DriveControls } from "./drive-controls";
import { EqControls } from "./eq-controls";
import { GateControls } from "./gate-controls";
import { LimiterControls } from "./limiter-controls";
import { ReverbControls } from "./reverb-controls";
import { TunerPanel } from "./tuner-panel";

interface InsertControlsProps {
  readonly slot: number;
  readonly index: number;
  readonly insert: ControlFxInsert;
  readonly active: boolean;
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
}

export function InsertControls({
  slot,
  index,
  insert,
  active,
  onUpdateInsert,
  onReadTuner,
  onReadSpectrum,
  onReadMeter,
}: InsertControlsProps): ReactElement | null {
  const update =
    onUpdateInsert === undefined
      ? undefined
      : (next: ControlFxInsertUpdate): void => {
          onUpdateInsert(slot, index, next);
        };
  const readTuner =
    onReadTuner === undefined
      ? undefined
      : (readSlot: number, readIndex: number): Promise<ControlFxTunerState> =>
          onReadTuner(readSlot, readIndex);
  const readSpectrum =
    onReadSpectrum === undefined
      ? undefined
      : (
          readSlot: number,
          readIndex: number,
        ): Promise<ControlFxSpectrumState> =>
          onReadSpectrum(readSlot, readIndex);
  const readMeter =
    onReadMeter === undefined
      ? undefined
      : (readSlot: number, readIndex: number): Promise<ControlFxMeterState> =>
          onReadMeter(readSlot, readIndex);

  switch (insert.type) {
    case "tuner":
      return (
        <TunerPanel
          slot={slot}
          index={index}
          active={active}
          {...(readTuner !== undefined ? { read: readTuner } : {})}
        />
      );
    case "drive":
      return (
        <DriveControls
          insert={insert}
          {...(update !== undefined ? { onUpdate: update } : {})}
        />
      );
    case "limiter":
      return (
        <LimiterControls
          slot={slot}
          index={index}
          insert={insert}
          active={active}
          {...(readMeter !== undefined ? { read: readMeter } : {})}
          {...(update !== undefined ? { onUpdate: update } : {})}
        />
      );
    case "gate":
      return (
        <GateControls
          slot={slot}
          index={index}
          insert={insert}
          active={active}
          {...(readMeter !== undefined ? { read: readMeter } : {})}
          {...(update !== undefined ? { onUpdate: update } : {})}
        />
      );
    case "deesser":
      return (
        <DeEsserControls
          slot={slot}
          index={index}
          insert={insert}
          active={active}
          {...(readMeter !== undefined ? { read: readMeter } : {})}
          {...(update !== undefined ? { onUpdate: update } : {})}
        />
      );
    case "chorus":
      return (
        <ChorusControls
          insert={insert}
          {...(update !== undefined ? { onUpdate: update } : {})}
        />
      );
    case "eq":
      return (
        <EqControls
          slot={slot}
          index={index}
          insert={insert}
          active={active}
          {...(readSpectrum !== undefined ? { readSpectrum } : {})}
          {...(update !== undefined ? { onUpdate: update } : {})}
        />
      );
    case "compressor":
      return (
        <CompressorControls
          insert={insert}
          {...(update !== undefined ? { onUpdate: update } : {})}
        />
      );
    case "delay":
      return (
        <DelayControls
          insert={insert}
          {...(update !== undefined ? { onUpdate: update } : {})}
        />
      );
    case "reverb":
      return (
        <ReverbControls
          insert={insert}
          {...(update !== undefined ? { onUpdate: update } : {})}
        />
      );
    default:
      return null;
  }
}
