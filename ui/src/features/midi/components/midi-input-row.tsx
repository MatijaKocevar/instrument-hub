import type { ReactElement } from "react";

import type {
  ControlMidiInput,
  ControlMidiInputUpdate,
} from "../../../api/client";
import { AbSelect, cx } from "../../../ui";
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
      className={cx(
        "grid grid-cols-[minmax(0,_1fr)_auto] items-center gap-[2px_8px] border border-l-[3px] border-[var(--ab-line)] px-[8px] py-[5px] max-[640px]:grid-cols-[1fr] midi__input",
        input.enabled
          ? "border-l-[var(--ab-orange)] bg-[var(--ih-panel-raised)] midi__input--enabled"
          : "border-l-[var(--ab-line)] bg-[var(--ab-stage)]",
        inert && "opacity-[0.65] midi__input--inert",
      )}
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
      <div className="flex min-w-0 items-start gap-[6px] midi__input-label">
        <input
          id={`midi-toggle-${input.id}`}
          type="checkbox"
          className="mt-[1px] h-[14px] w-[14px] flex-none [accent-color:var(--ab-orange)] [touch-action:manipulation]"
          data-testid="midi-input-toggle"
          data-id={input.id}
          data-help={
            inert
              ? "The DA port carries no pads or LEDs; the grid uses MI."
              : `Enable or disable ${input.name} as a MIDI input.`
          }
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

        <span className="flex min-w-0 flex-col gap-[2px] midi__input-main">
          <label
            className="cursor-pointer text-[11px] font-bold leading-[1.25] text-[var(--ab-text-bright)] [overflow-wrap:anywhere] midi__input-name"
            data-testid="midi-input-name"
            htmlFor={`midi-toggle-${input.id}`}
          >
            {input.name}
          </label>
          <span className="flex flex-wrap items-center gap-[3px_6px] text-[9px] text-[var(--ab-muted)] midi__input-meta">
            {launchpad ? (
              <span
                className="inline-flex h-[18px] items-center border border-[var(--ab-line)] bg-[var(--ab-deep)] px-[4px] text-[9px] font-bold uppercase tracking-[0.04em] text-[var(--ab-muted)] midi__role"
                data-testid="midi-input-role"
              >
                {midiRoleLabel(input.role)}
              </span>
            ) : (
              <AbSelect
                data-testid="midi-input-role"
                data-id={input.id}
                data-help="Route this input as a keyboard or as an 8x8 pad grid."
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
              </AbSelect>
            )}

            {input.port.length > 0 ? (
              <span
                className="inline-flex h-[18px] items-center border border-[var(--ab-line)] bg-[var(--ab-deep)] px-[4px] text-[9px] tracking-[0.04em] text-[var(--ab-muted)] midi__role"
                data-testid="midi-input-port"
              >
                {midiPortLabel(input.port)}
              </span>
            ) : null}

            <span
              className="text-[9px] text-[var(--ab-dim)] [font-family:var(--ih-mono)] [overflow-wrap:anywhere] midi__input-id"
              title={input.id}
            >
              {input.id}
            </span>
          </span>
        </span>
      </div>

      <span className="flex items-center justify-self-end gap-[3px] max-[640px]:justify-self-start max-[640px]:pl-[20px] midi__input-side">
        <span
          className={cx(
            "inline-flex h-[18px] items-center border px-[4px] text-[9px] font-bold uppercase tracking-[0.04em] whitespace-nowrap midi__state",
            input.enabled
              ? "border-[var(--ab-orange)] bg-transparent text-[var(--ab-orange)] midi__state--on"
              : "border-[var(--ab-line)] bg-[var(--ab-deep)] text-[var(--ab-dim)] midi__state--off",
          )}
          data-testid="midi-input-state"
        >
          {inert ? "MI only" : midiInputState(input)}
        </span>
        <span
          className={cx(
            "inline-flex h-[18px] items-center border px-[4px] text-[9px] whitespace-nowrap midi__handshake",
            input.handshake
              ? "border-[var(--ih-success)] text-[var(--ih-success)] midi__handshake--ok"
              : "border-[var(--ab-line)] bg-[var(--ab-deep)] text-[var(--ab-dim)]",
          )}
          data-testid="midi-input-handshake"
          data-handshake={input.handshake ? "true" : "false"}
          title="Protocol handshake status"
        >
          {midiHandshakeLabel(input)}
        </span>
        {input.leds ? (
          <span
            className="inline-flex h-[18px] items-center border border-[var(--ab-orange)] bg-transparent px-[4px] text-[9px] font-bold uppercase tracking-[0.04em] text-[var(--ab-orange-bright)] whitespace-nowrap midi__leds"
            data-testid="midi-input-leds"
          >
            LEDs
          </span>
        ) : null}
        {input.events > 0 ? (
          <span
            className="text-[9px] text-[var(--ab-muted)] [font-family:var(--ih-mono)] [font-variant-numeric:tabular-nums] midi__events"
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
          className="col-[1_/_-1] pl-[20px] text-[9px] text-[var(--ab-orange-bright)] [font-family:var(--ih-mono)] midi__last"
          data-testid="midi-input-last"
        >
          {input.lastEvent}
        </span>
      ) : null}
    </li>
  );
}
