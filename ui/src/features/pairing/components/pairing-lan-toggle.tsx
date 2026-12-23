import type { ReactElement } from "react";

import { AB_BUTTON, AB_BUTTON_ACTIVE, cx } from "../../../ui";

interface PairingLanToggleProps {
  readonly lanEnabled: boolean;
  readonly disabled: boolean;
  readonly onToggle?: ((enabled: boolean) => void) | undefined;
}

export function PairingLanToggle({
  lanEnabled,
  disabled,
  onToggle,
}: PairingLanToggleProps): ReactElement {
  return (
    <button
      className={cx(
        AB_BUTTON,
        lanEnabled && `${AB_BUTTON_ACTIVE} pairing__toggle--on`,
        "pairing__toggle",
      )}
      type="button"
      data-testid="lan-toggle"
      data-help={
        lanEnabled
          ? "Turn off LAN mode so only this computer can reach the engine."
          : "Turn on LAN mode to pair a tablet on the same network."
      }
      aria-pressed={lanEnabled}
      disabled={disabled}
      onClick={() => {
        onToggle?.(!lanEnabled);
      }}
    >
      {lanEnabled ? "Turn off LAN mode" : "Turn on LAN mode"}
    </button>
  );
}
