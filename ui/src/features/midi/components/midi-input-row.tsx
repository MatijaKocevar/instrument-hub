import { variantClass } from "../../../class-variants";
import type { ReactElement } from "react";

import type {
  ControlMidiInput,
  ControlMidiInputUpdate,
} from "../../../api/client";
import { MidiGridControls } from "./midi-grid-controls";
import {
  isLaunchpadDaInput,
  midiHandshakeLabel,
  midiInputState,
  midiPortLabel,
  midiRoleLabel,
} from "../utils/model";

interface MidiInputRowProps {
  readonly input: ControlMidiInput;
  readonly busy: boolean;
  readonly onChange?: ((patch: ControlMidiInputUpdate) => void) | undefined;
}

export function MidiInputRow({
  input,
  busy,
  onChange,
}: MidiInputRowProps): ReactElement {
  const inert = isLaunchpadDaInput(input);
  const launchpad = input.role === "launchpad";

  return (
    <li
      className={`grid grid-cols-[minmax(0,_1fr)_auto] gap-[2px_var(--ih-space-2)] items-center [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] p-[5px_8px] [background:var(--ih-panel-gradient)] shadow-[var(--ih-shadow)] max-[640px]:grid-cols-[1fr] midi__input${input.enabled ? " [border-left:3px_solid_var(--ih-success)] [background:var(--ih-panel-raised)] midi__input--enabled" : ""}${inert ? " opacity-[0.65] midi__input--inert" : ""}`}
      data-testid="midi-input"
      data-id={input.id}
      data-name={input.name}
      data-role={input.role}
      data-port={input.port}
      data-enabled={input.enabled ? "true" : "false"}
      data-open={input.open ? "true" : "false"}
      data-handshake={input.handshake ? "true" : "false"}
      data-leds={input.leds ? "true" : "false"}
      data-learn-active={input.learnActive ? "true" : "false"}
    >
      <div className="[.midi\_\_input--inert_&]:cursor-default flex items-start gap-[var(--ih-space-2)] min-w-[0] [&_input]:w-[18px] [&_input]:h-[18px] [&_input]:mt-[1px] [&_input]:[accent-color:var(--ih-success)] [&_input]:[touch-action:manipulation] midi__input-label">
        <input
          id={`midi-toggle-${input.id}`}
          type="checkbox"
          data-testid="midi-input-toggle"
          data-id={input.id}
          checked={input.enabled}
          disabled={busy || inert || onChange === undefined}
          title={
            inert
              ? "The DA port carries no pads or LEDs; the grid uses MI."
              : input.name
          }
          onChange={(event) => {
            onChange?.({ id: input.id, enabled: event.currentTarget.checked });
          }}
        />

        <span className="flex flex-col gap-[1px] min-w-[0] midi__input-main">
          <label
            className="text-[var(--ih-text-bright)] text-[14px] [overflow-wrap:anywhere] cursor-pointer midi__input-name"
            data-testid="midi-input-name"
            htmlFor={`midi-toggle-${input.id}`}
          >
            {input.name}
          </label>
          <span className="flex flex-wrap gap-[var(--ih-space-1)_var(--ih-space-2)] items-center text-[var(--ih-muted)] text-[11px] midi__input-meta">
            {launchpad ? (
              <span
                className="[border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] p-[1px_5px] text-[var(--ih-muted)] [font:inherit] text-[11px] tracking-[0.02em] [background:var(--ih-inset)] midi__role"
                data-testid="midi-input-role"
              >
                {midiRoleLabel(input.role)}
              </span>
            ) : (
              <select
                className="[border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] p-[1px_5px] text-[var(--ih-accent-bright)] [font:inherit] text-[11px] tracking-[0.02em] [background:var(--ih-inset)] cursor-pointer [border-color:var(--ih-accent)] [&:disabled]:cursor-not-allowed [&:disabled]:opacity-[0.6] [&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [&:focus-visible]:outline-offset-[1px] midi__role-select"
                data-testid="midi-input-role"
                data-id={input.id}
                value={input.role}
                disabled={busy || onChange === undefined}
                title="Use this input as a keyboard or as an 8x8 pad grid"
                onChange={(event) => {
                  const role = event.currentTarget.value;

                  if (role === "grid")
                    onChange?.({ id: input.id, role: "grid", enabled: true });
                  else onChange?.({ id: input.id, role: "keyboard" });
                }}
              >
                <option value="keyboard">Keyboard</option>
                <option value="grid">Pad grid</option>
              </select>
            )}

            {input.port.length > 0 ? (
              <span
                className="[border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] p-[1px_5px] text-[var(--ih-muted)] [font:inherit] text-[11px] tracking-[0.02em] [background:var(--ih-inset)] midi__role"
                data-testid="midi-input-port"
              >
                {midiPortLabel(input.port)}
              </span>
            ) : null}

            <span
              className="[font-family:var(--ih-mono)] text-[10px] [overflow-wrap:anywhere] midi__input-id"
              title={input.id}
            >
              {input.id}
            </span>
          </span>
        </span>
      </div>

      <span className="flex items-center gap-[var(--ih-space-1)] justify-self-end max-[640px]:justify-self-start max-[640px]:pl-[26px] midi__input-side">
        <span
          className={`[border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] p-[1px_5px] text-[var(--ih-muted)] text-[10px] font-bold tracking-[0.04em] uppercase whitespace-nowrap midi__state ${variantClass("midi__state--", input.enabled ? "on" : "off")} midi__state--${input.enabled ? "on" : "off"}`}
          data-testid="midi-input-state"
        >
          {inert ? "MI only" : midiInputState(input)}
        </span>
        <span
          className={`[border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] p-[1px_5px] text-[var(--ih-muted)] text-[10px] whitespace-nowrap midi__handshake${input.handshake ? " [border-color:var(--ih-success)] text-[var(--ih-success)] midi__handshake--ok" : ""}`}
          data-testid="midi-input-handshake"
          data-handshake={input.handshake ? "true" : "false"}
          title="Protocol handshake status"
        >
          {midiHandshakeLabel(input)}
        </span>
        {input.leds ? (
          <span
            className="[border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] p-[1px_5px] text-[var(--ih-accent-bright)] text-[10px] whitespace-nowrap [border-color:var(--ih-accent)] midi__leds"
            data-testid="midi-input-leds"
          >
            LEDs
          </span>
        ) : null}
        {input.events > 0 ? (
          <span
            className="text-[var(--ih-muted)] [font-family:var(--ih-mono)] text-[10px] [font-variant-numeric:tabular-nums] midi__events"
            data-testid="midi-input-events"
          >
            {input.events.toLocaleString("en-US")} msg
          </span>
        ) : null}
      </span>

      {input.role === "grid" ? (
        <MidiGridControls input={input} busy={busy} onChange={onChange} />
      ) : null}

      {input.lastEvent.length > 0 ? (
        <span
          className="col-[1_/_-1] text-[var(--ih-accent-bright)] [font-family:var(--ih-mono)] text-[11px] pl-[26px] midi__last"
          data-testid="midi-input-last"
        >
          {input.lastEvent}
        </span>
      ) : null}
    </li>
  );
}
