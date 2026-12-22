import type { ReactElement } from "react";

import type { ControlState } from "../../../api/client";
import { FxToggleCell } from "./fx-toggle-cell";

export type MasterFxEntry = ControlState["master"]["fx"][number];

interface MasterFxToggleProps {
  readonly hot: number;
  readonly entry: MasterFxEntry | undefined;
  readonly onToggleBypass:
    ((index: number, bypassed: boolean) => void) | undefined;
  readonly onOpen: (() => void) | undefined;
}

export function MasterFxToggle({
  hot,
  entry,
  onToggleBypass,
  onOpen,
}: MasterFxToggleProps): ReactElement {
  const assigned = entry !== undefined && entry.id.length > 0;
  const bypassed = entry?.bypassed === true;
  const name = entry?.name || entry?.id || "";

  return (
    <FxToggleCell
      hot={hot}
      name={name}
      assigned={assigned}
      bypassed={bypassed}
      inactive={false}
      disabled={assigned ? onToggleBypass === undefined : onOpen === undefined}
      label={`Master FX ${String(hot + 1)}`}
      inactiveLabel="Unavailable"
      inactiveHint="No master bus"
      unassignedHint="Assign in Master FX"
      testIdPrefix="master"
      onPress={
        assigned
          ? onToggleBypass === undefined
            ? undefined
            : () => {
                onToggleBypass(entry.index, !bypassed);
              }
          : onOpen
      }
    />
  );
}
