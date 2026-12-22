import { useState, type ReactElement } from "react";

import type {
  ControlFxInsertRequest,
  ControlPlugin,
} from "../../../api/client";
import { DRIVE_PRESETS, insertRequestForDrivePreset } from "../utils/drive";
import {
  BUILTIN_INSERT_TYPES,
  insertLabel,
  insertRequestForBuiltin,
  insertRequestForPlugin,
  type BuiltinInsertType,
} from "../utils/inserts";
import { InsertPicker, type InsertPickerGroup } from "./insert-picker";
import { effectPlugins } from "../utils/selection";
import { insertRequestForTuner } from "../utils/tuner";

interface InsertAddProps {
  readonly slot: number;
  readonly showTuner?: boolean;
  readonly plugins?: readonly ControlPlugin[] | null;
  readonly existingIds?: readonly string[];
  readonly chainBusy?: boolean;
  readonly onAddInsert?: (slot: number, insert: ControlFxInsertRequest) => void;
}

export function InsertAdd({
  slot,
  showTuner = true,
  plugins,
  existingIds = [],
  chainBusy,
  onAddInsert,
}: InsertAddProps): ReactElement {
  const [selection, setSelection] = useState<string>(
    `drive:${DRIVE_PRESETS[0].id}`,
  );
  const effects = effectPlugins(plugins ?? []);
  const groups: InsertPickerGroup[] = [
    {
      label: "Drive",
      options: DRIVE_PRESETS.map((preset) => ({
        value: `drive:${preset.id}`,
        label: preset.label,
      })),
    },
    {
      label: "Built-in",
      options: BUILTIN_INSERT_TYPES.map((type) => ({
        value: `builtin:${type}`,
        label: insertLabel(type),
      })),
    },
  ];

  if (showTuner)
    groups.push({
      label: "Tools",
      options: [{ value: "tuner", label: "Tuner" }],
    });

  if (effects.length > 0)
    groups.push({
      label: "Plug-ins",
      options: effects.map((plugin) => ({
        value: `plugin:${plugin.id}`,
        label: `${plugin.name} · ${plugin.vendor}`,
      })),
    });

  const add = (): void => {
    if (selection === "tuner") {
      onAddInsert?.(slot, insertRequestForTuner(existingIds));
      return;
    }

    if (selection.startsWith("drive:")) {
      const presetId = selection.slice("drive:".length);
      const preset = DRIVE_PRESETS.find(
        (candidate) => candidate.id === presetId,
      );

      if (preset !== undefined)
        onAddInsert?.(slot, insertRequestForDrivePreset(preset, existingIds));

      return;
    }

    if (selection.startsWith("builtin:")) {
      const type = selection.slice("builtin:".length) as BuiltinInsertType;

      if ((BUILTIN_INSERT_TYPES as readonly string[]).includes(type))
        onAddInsert?.(slot, insertRequestForBuiltin(type));

      return;
    }

    if (selection.startsWith("plugin:")) {
      const plugin = effects.find(
        (candidate) => candidate.id === selection.slice("plugin:".length),
      );

      if (plugin !== undefined)
        onAddInsert?.(slot, insertRequestForPlugin(plugin));
    }
  };

  return (
    <div
      className="flex flex-[0_0_264px] w-[264px] flex-col justify-center gap-[var(--ih-space-2)] p-[10px] [border:1px_dashed_var(--ih-border-strong)] rounded-[var(--ih-radius)] [background:var(--ih-inset)] max-[720px]:basis-[240px] max-[720px]:w-[240px] instrument__add"
      data-testid="fx-add"
    >
      <span className="text-[var(--ih-muted)] text-[13px] font-bold tracking-[0.08em] uppercase instrument__add-title">
        Load insert
      </span>
      <div className="flex flex-col gap-[3px] instrument__add-field">
        <span
          className="text-[var(--ih-muted)] text-[13px] [.instrument\_\_add_&]:text-[13px] instrument__field-label"
          id="instrument-insert-select-label"
        >
          Insert
        </span>
        <InsertPicker
          id="instrument-insert-select"
          value={selection}
          groups={groups}
          testId="fx-add-select"
          labelledBy="instrument-insert-select-label"
          onChange={setSelection}
        />
      </div>

      <button
        className="min-h-[44px] min-w-[44px] p-[4px_10px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-raised)] text-[var(--ih-text)] [font:inherit] text-[13px] cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ih-border-strong)] [&:hover:not(:disabled)]:[background:var(--ih-panel-hover)] [&:hover:not(:disabled)]:text-[var(--ih-text-bright)] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-not-allowed inline-flex items-center justify-center gap-[var(--ih-space-1)] [.instrument\_\_add_&]:w-[100%] [.stage\_\_instrument_.instrument\_\_source-card_&]:min-h-[34px] [.stage\_\_instrument_.instrument\_\_source-card_&]:p-[2px_8px] [.stage\_\_instrument_.instrument\_\_source-card_&]:text-[12px] instrument__button"
        type="button"
        data-testid="fx-add-button"
        disabled={chainBusy === true || onAddInsert === undefined}
        onClick={add}
      >
        + Add insert
      </button>
    </div>
  );
}
