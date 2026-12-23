import { useSyncExternalStore, type ReactElement } from "react";

import { useWakeLock } from "../remote";
import { midiPortLabel } from "./utils/web-midi";
import type { MidiBridgeController } from "./hooks/use-midi-bridge-controller";
import type { BridgeLinkStatus } from "./hooks/use-midi-bridge-link";

const LINK_LABEL: Record<BridgeLinkStatus, string> = {
  idle: "Off",
  connecting: "Linking…",
  linked: "Linked",
  reconnecting: "Reconnecting…",
  closed: "Closed",
  error: "Link error",
};

const LINK_TONE: Record<BridgeLinkStatus, string> = {
  idle: "text-[var(--bridge-muted)]",
  connecting: "text-[var(--bridge-warn)]",
  linked: "text-[var(--bridge-success)]",
  reconnecting: "text-[var(--bridge-warn)]",
  closed: "text-[var(--bridge-danger-text)]",
  error: "text-[var(--bridge-danger-text)]",
};

const PRIMARY_BUTTON =
  "w-[100%] min-h-[48px] p-[0_16px] rounded-[2px] [border:1px_solid_var(--bridge-accent)] font-bold cursor-pointer [background:var(--bridge-accent)] text-[var(--ih-on-accent)] [&:hover:not(:disabled)]:[border-color:var(--bridge-accent-bright)] [&:hover:not(:disabled)]:[background:var(--bridge-accent-bright)] min-[720px]:w-[auto] min-[720px]:min-w-[220px] min-[720px]:self-start";

const SECONDARY_BUTTON =
  "w-[100%] min-h-[48px] p-[0_16px] rounded-[2px] [border:1px_solid_var(--bridge-line)] font-bold cursor-pointer [background:var(--bridge-panel)] text-[var(--bridge-text)] [&:hover:not(:disabled)]:[border-color:var(--bridge-line-soft)] [&:hover:not(:disabled)]:[background:var(--bridge-hover)] min-[720px]:w-[auto] min-[720px]:min-w-[220px] min-[720px]:self-start";

export interface MidiBridgeStageProps {
  readonly controller: MidiBridgeController;
  readonly onBack: () => void;
}

export function MidiBridgeStage({
  controller,
  onBack,
}: MidiBridgeStageProps): ReactElement {
  const wakeLock = useWakeLock();
  const telemetry = useSyncExternalStore(
    controller.telemetry.subscribe,
    controller.telemetry.getSnapshot,
    controller.telemetry.getSnapshot,
  );
  const canToggle =
    controller.permission === "ready" && controller.selectedId !== null;
  const linkReady = controller.linkStatus === "linked";
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const toggleClass = controller.bridgeOn
    ? "w-[100%] min-h-[48px] p-[0_16px] rounded-[2px] [border:1px_solid_var(--bridge-accent)] font-bold cursor-pointer [background:transparent] text-[var(--bridge-accent)] [&:hover:not(:disabled)]:[background:var(--bridge-accent-soft)] min-[720px]:w-[auto] min-[720px]:min-w-[220px] min-[720px]:self-start midi-bridge__primary midi-bridge__primary--stop"
    : `${PRIMARY_BUTTON} midi-bridge__primary`;

  return (
    <main
      className="[--bridge-bg:var(--ab-deep)] [--bridge-panel:var(--ab-row)] [--bridge-panel-strong:var(--ab-stage)] [--bridge-line:var(--ab-line)] [--bridge-line-soft:var(--ab-line-soft)] [--bridge-hover:var(--ab-hover)] [--bridge-text:var(--ab-text-bright)] [--bridge-muted:var(--ab-muted)] [--bridge-accent:var(--ab-orange)] [--bridge-accent-bright:var(--ab-orange-bright)] [--bridge-accent-soft:var(--ab-orange-soft)] [--bridge-success:var(--ih-success)] [--bridge-warn:var(--ih-warning)] [--bridge-danger:var(--ih-danger)] [--bridge-danger-text:var(--ih-danger-text)] border-box min-h-[100dvh] flex flex-col gap-[14px] p-[max(14px,_env(safe-area-inset-top))_max(14px,_env(safe-area-inset-right))_max(18px,_env(safe-area-inset-bottom))_max(14px,_env(safe-area-inset-left))] [background:var(--bridge-bg)] text-[var(--bridge-text)] [font-family:var(--ih-font)] [&_*]:border-box [&_button]:[font:inherit] [&_code]:p-[2px_6px] [&_code]:rounded-[2px] [&_code]:[border:1px_solid_var(--bridge-line)] [&_code]:[background:var(--bridge-panel-strong)] [&_code]:text-[0.9em] [&_code]:[word-break:break-all] [&_select]:w-[100%] [&_select]:min-h-[48px] [&_select]:p-[0_12px] [&_select]:rounded-[2px] [&_select]:[border:1px_solid_var(--bridge-line)] [&_select]:[background:var(--bridge-bg)] [&_select]:text-[var(--bridge-text)] [&_select]:[font:inherit] [&_select]:normal-case [&_select]:tracking-[normal] [&_button:disabled]:opacity-[0.45] [&_button:disabled]:cursor-not-allowed min-[720px]:max-w-[760px] min-[720px]:m-[0_auto] min-[720px]:pt-[28px] midi-bridge"
      aria-label="MIDI over WiFi"
      data-testid="midi-bridge"
      data-support={controller.support}
      data-link={controller.linkStatus}
      data-bridge={controller.bridgeOn ? "on" : "off"}
    >
      <header className="flex items-center gap-[12px] flex-wrap midi-bridge__header">
        <button
          className="[font:inherit] min-h-[44px] p-[0_14px] rounded-[2px] [border:1px_solid_var(--bridge-line)] [background:var(--bridge-panel)] text-[var(--bridge-text)] font-semibold cursor-pointer [&:hover]:[border-color:var(--bridge-line-soft)] [&:hover]:[background:var(--bridge-hover)] midi-bridge__back"
          type="button"
          data-testid="midi-bridge-back"
          onClick={onBack}
        >
          ← Stage
        </button>

        <div className="flex-[1] min-w-[0] midi-bridge__heading">
          <p className="m-[0] text-[var(--bridge-muted)] text-[0.72rem] font-bold tracking-[0.14em] uppercase midi-bridge__eyebrow">
            Instrument Hub
          </p>
          <h1 className="m-[2px_0_0] text-[clamp(1.35rem,_5vw,_1.8rem)] leading-[1.1] midi-bridge__title">
            MIDI over WiFi
          </h1>
        </div>

        <span
          className={`inline-flex items-center gap-[8px] min-h-[34px] p-[0_12px] rounded-[2px] [border:1px_solid_var(--bridge-line)] [background:var(--bridge-panel)] text-[0.82rem] font-bold whitespace-nowrap [&::before]:content-[''] [&::before]:w-[8px] [&::before]:h-[8px] [&::before]:rounded-[50%] [&::before]:[background:currentColor] midi-bridge__link midi-bridge__link--${controller.linkStatus} ${LINK_TONE[controller.linkStatus]}`}
          data-testid="midi-bridge-link"
          data-status={controller.linkStatus}
        >
          {LINK_LABEL[controller.linkStatus]}
        </span>
      </header>

      {controller.support === "insecure" ? (
        <section className="flex flex-col gap-[12px] p-[16px] [border:1px_solid_var(--bridge-warn)] rounded-[2px] [background:var(--bridge-panel)] [&_h2]:m-[0] [&_h2]:text-[0.82rem] [&_h2]:tracking-[0.12em] [&_h2]:uppercase [&_h2]:text-[var(--bridge-warn)] [&_p]:m-[0] [&_p]:leading-[1.5] midi-bridge__card midi-bridge__card--warning">
          <h2>Open the secure page</h2>
          <p>
            Web MIDI only runs on HTTPS. This page is loaded from{" "}
            <code>{origin}</code>, so the browser hides MIDI.
          </p>
          <p>
            On the desktop, open the pairing panel, keep LAN mode on, and scan
            the QR code or open the HTTPS address shown there.
          </p>
        </section>
      ) : null}

      {controller.support === "unsupported" ? (
        <section className="flex flex-col gap-[12px] p-[16px] [border:1px_solid_var(--bridge-warn)] rounded-[2px] [background:var(--bridge-panel)] [&_h2]:m-[0] [&_h2]:text-[0.82rem] [&_h2]:tracking-[0.12em] [&_h2]:uppercase [&_h2]:text-[var(--bridge-warn)] [&_p]:m-[0] [&_p]:leading-[1.5] midi-bridge__card midi-bridge__card--warning">
          <h2>This browser cannot read MIDI</h2>
          <p>
            Use Chrome on Android. Safari on iPhone has no Web MIDI, and Chrome
            on iOS uses the same engine.
          </p>
        </section>
      ) : null}

      {controller.support === "available" ? (
        <section className="flex flex-col gap-[12px] p-[16px] [border:1px_solid_var(--bridge-line)] rounded-[2px] [background:var(--bridge-panel)] [&_h2]:m-[0] [&_h2]:text-[0.82rem] [&_h2]:tracking-[0.12em] [&_h2]:uppercase [&_h2]:text-[var(--bridge-muted)] [&_p]:m-[0] [&_p]:leading-[1.5] midi-bridge__card">
          <h2>Keyboard</h2>

          {controller.permission === "idle" ? (
            <>
              <p>
                Connect the keyboard to the phone with a USB OTG adapter, then
                allow MIDI access.
              </p>
              <button
                className={`${PRIMARY_BUTTON} midi-bridge__primary`}
                type="button"
                data-testid="midi-allow"
                onClick={() => {
                  void controller.requestAccess();
                }}
              >
                Allow MIDI devices
              </button>
            </>
          ) : null}

          {controller.permission === "requesting" ? (
            <p data-testid="midi-permission">Waiting for MIDI permission…</p>
          ) : null}

          {controller.permission === "denied" ? (
            <>
              <p
                className="text-[var(--bridge-danger-text)] midi-bridge__error"
                data-testid="midi-error"
              >
                {controller.error ?? "MIDI access was denied"}
              </p>
              <button
                className={`${PRIMARY_BUTTON} midi-bridge__primary`}
                type="button"
                onClick={() => {
                  void controller.requestAccess();
                }}
              >
                Try again
              </button>
            </>
          ) : null}

          {controller.permission === "ready" &&
          controller.ports.length === 0 ? (
            <p data-testid="midi-empty">
              No MIDI input yet. Plug the keyboard into the phone and power it
              on; it should appear here without a reload.
            </p>
          ) : null}

          {controller.permission === "ready" && controller.ports.length > 0 ? (
            <label
              className="flex flex-col gap-[6px] text-[0.82rem] font-bold tracking-[0.08em] uppercase text-[var(--bridge-muted)] midi-bridge__field"
              htmlFor="midi-input"
            >
              <span>Input</span>
              <select
                id="midi-input"
                data-testid="midi-input-select"
                value={controller.selectedId ?? ""}
                onChange={(event) => {
                  controller.selectPort(
                    event.currentTarget.value.length > 0
                      ? event.currentTarget.value
                      : null,
                  );
                }}
              >
                {controller.ports.map((port) => (
                  <option key={port.id} value={port.id}>
                    {midiPortLabel(port)}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {controller.permission === "ready" ? (
            <>
              <button
                className={toggleClass}
                type="button"
                data-testid="midi-bridge-toggle"
                disabled={!canToggle && !controller.bridgeOn}
                onClick={() => {
                  controller.setBridgeOn(!controller.bridgeOn);
                }}
              >
                {controller.bridgeOn
                  ? "Turn off WiFi MIDI"
                  : "Turn on WiFi MIDI"}
              </button>

              <p
                className="text-[var(--bridge-muted)] text-[0.9rem] midi-bridge__readout"
                data-testid="midi-readout"
              >
                {!controller.bridgeOn
                  ? "Turn it on once, then switch tracks freely."
                  : !linkReady
                    ? "WiFi MIDI is on; waiting for the desktop link before sending."
                    : `${String(telemetry.count)} messages sent · last ${telemetry.lastEvent}`}
              </p>

              {controller.bridgeOn ? (
                <p className="p-[10px_12px] [border:1px_solid_var(--bridge-line)] [border-left:3px_solid_var(--bridge-accent)] rounded-[2px] [background:var(--bridge-accent-soft)] text-[var(--bridge-text)] text-[0.9rem] midi-bridge__sticky">
                  WiFi MIDI stays on while you switch to the stage and change
                  tracks.
                </p>
              ) : null}
            </>
          ) : null}
        </section>
      ) : null}

      <section className="flex flex-col gap-[10px] p-[16px] [border:1px_solid_var(--bridge-line)] rounded-[2px] [background:var(--bridge-panel)] [&_h2]:m-[0] [&_h2]:text-[0.82rem] [&_h2]:tracking-[0.12em] [&_h2]:uppercase [&_h2]:text-[var(--bridge-muted)] [&_p]:m-[0] [&_p]:leading-[1.5] midi-bridge__card midi-bridge__card--status">
        <h2>Link</h2>
        <dl className="grid grid-cols-[repeat(auto-fit,_minmax(120px,_1fr))] gap-[10px] m-[0] [&_div]:p-[10px_12px] [&_div]:rounded-[2px] [&_div]:[border:1px_solid_var(--bridge-line)] [&_div]:[background:var(--bridge-panel-strong)] [&_dt]:m-[0_0_4px] [&_dt]:text-[var(--bridge-muted)] [&_dt]:text-[0.7rem] [&_dt]:font-bold [&_dt]:tracking-[0.1em] [&_dt]:uppercase [&_dd]:m-[0] [&_dd]:font-semibold midi-bridge__facts">
          <div>
            <dt>Desktop</dt>
            <dd data-testid="midi-link-status">
              {LINK_LABEL[controller.linkStatus]}
            </dd>
          </div>
          <div>
            <dt>Client</dt>
            <dd>{controller.clientId.slice(0, 8)}</dd>
          </div>
          <div>
            <dt>Screen</dt>
            <dd>{wakeLock === "active" ? "Kept on" : "May sleep when idle"}</dd>
          </div>
        </dl>

        {controller.linkError !== null ? (
          <p className="text-[var(--bridge-danger-text)] midi-bridge__error">
            {controller.linkError}
          </p>
        ) : null}

        <button
          className={`${SECONDARY_BUTTON} midi-bridge__secondary`}
          type="button"
          disabled={!controller.bridgeOn || !linkReady}
          onClick={controller.panic}
        >
          Panic — all notes off
        </button>

        <button
          className={`${SECONDARY_BUTTON} midi-bridge__secondary`}
          type="button"
          disabled={!controller.bridgeOn}
          onClick={controller.reconnect}
        >
          Reconnect
        </button>
      </section>

      <p className="m-[4px_2px_0] text-[var(--bridge-muted)] text-[0.85rem] leading-[1.45] midi-bridge__hint">
        Keep this tab open and visible. Chrome throttles background tabs, and
        the engine releases held notes when the link drops.
      </p>
    </main>
  );
}
