import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
} from "react";

import type {
  ControlAudioChannel,
  ControlPatch,
  ControlPatchSourceRequest,
  ControlPlugin,
} from "../../../api/client";
import { instrumentPlugins } from "../utils/selection";
import {
  sourceRequestForAudioInput,
  sourceRequestForEmpty,
  sourceRequestForInitTone,
  sourceRequestForPlugin,
} from "../utils/source";

const fallbackInputs: readonly ControlAudioChannel[] = [
  { index: 0, name: "channel 1", active: true },
  { index: 1, name: "channel 2", active: true },
];

const POPUP_MARGIN = 8;
const POPUP_GAP = 6;
const POPUP_ESTIMATED_HEIGHT = 156;

function popupPosition(trigger: HTMLButtonElement | null): CSSProperties {
  if (trigger === null) return {};

  const rect = trigger.getBoundingClientRect();
  const width = Math.min(
    Math.max(rect.width, 320),
    Math.max(240, window.innerWidth - POPUP_MARGIN * 2),
  );
  const left = Math.min(
    Math.max(POPUP_MARGIN, rect.left),
    Math.max(POPUP_MARGIN, window.innerWidth - width - POPUP_MARGIN),
  );
  const below = rect.bottom + POPUP_GAP;
  const openAbove =
    below + POPUP_ESTIMATED_HEIGHT > window.innerHeight - POPUP_MARGIN &&
    rect.top > POPUP_ESTIMATED_HEIGHT + POPUP_MARGIN;
  const top = openAbove
    ? Math.max(POPUP_MARGIN, rect.top - POPUP_GAP - POPUP_ESTIMATED_HEIGHT)
    : below;

  return { top, left, width };
}

interface SourcePickerProps {
  readonly patch: ControlPatch;
  readonly plugins?: readonly ControlPlugin[] | null;
  readonly pluginsUnavailable?: boolean;
  readonly audioInputs?: readonly ControlAudioChannel[] | null;
  readonly sourceBusy?: boolean;
  readonly onSourceChange?: (
    slot: number,
    source: ControlPatchSourceRequest,
  ) => void;
}

export function SourcePicker({
  patch,
  plugins,
  pluginsUnavailable = false,
  audioInputs = null,
  sourceBusy,
  onSourceChange,
}: SourcePickerProps): ReactElement {
  const [selection, setSelection] = useState("");
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<CSSProperties>({});
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const assignable = instrumentPlugins(plugins ?? []);
  const inputs =
    audioInputs === null
      ? fallbackInputs
      : audioInputs.filter((channel) => channel.active);

  const openMenu = (): void => {
    setPosition(popupPosition(trigger.current));
    setOpen(true);
  };

  const closeMenu = (): void => {
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;

    const dismiss = (event: PointerEvent): void => {
      const target = event.target as Node | null;

      if (target === null) return;
      if (trigger.current?.contains(target) === true) return;
      if (menu.current?.contains(target) === true) return;

      setOpen(false);
    };

    const relocate = (): void => {
      setPosition(popupPosition(trigger.current));
    };

    const escape = (event: globalThis.KeyboardEvent): void => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    window.addEventListener("resize", relocate);
    window.addEventListener("scroll", relocate, true);

    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("resize", relocate);
      window.removeEventListener("scroll", relocate, true);
    };
  }, [open]);

  const choose = (): void => {
    if (selection === "empty") {
      onSourceChange?.(patch.slot, sourceRequestForEmpty());
      return;
    }

    if (selection === "init-tone") {
      onSourceChange?.(patch.slot, sourceRequestForInitTone());
      return;
    }

    if (selection.startsWith("audio-input:")) {
      const channel = Number(selection.slice("audio-input:".length));

      if (Number.isInteger(channel) && channel >= 0) {
        onSourceChange?.(patch.slot, sourceRequestForAudioInput(channel));
      }

      return;
    }

    const plugin = assignable.find((candidate) => candidate.path === selection);

    if (plugin !== undefined)
      onSourceChange?.(patch.slot, sourceRequestForPlugin(plugin));
  };

  return (
    <div
      className="flex flex-none flex-col instrument__details"
      data-testid="source-change"
    >
      <button
        ref={trigger}
        className="flex h-[22px] w-[100%] items-center justify-between gap-[4px] px-[5px] [border:1px_solid_var(--ab-line)] [background:var(--ab-row)] text-[var(--ab-orange-bright)] [font:inherit] text-[10px] leading-none cursor-pointer [touch-action:manipulation] [&:hover]:[border-color:var(--ab-line-soft)] [&:hover]:[background:var(--ab-hover)] [&:hover]:text-[var(--ab-orange)] instrument__summary"
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        data-help="Choose a plug-in, built-in tone or live audio input for this instrument."
        title="Change source"
        onClick={() => {
          if (open) {
            closeMenu();
          } else {
            openMenu();
          }
        }}
      >
        <span className="inline-flex items-center gap-[4px] overflow-hidden text-ellipsis whitespace-nowrap">
          <span aria-hidden="true">▸</span>
          Change source
        </span>
        <span className="text-[var(--ab-muted)] text-[9px]" aria-hidden="true">
          {open ? "▴" : "▾"}
        </span>
      </button>

      {open ? (
        <div
          ref={menu}
          className="fixed z-[1000] flex flex-col gap-[5px] p-[6px] [border:1px_solid_var(--ab-line)] [background:var(--ab-row)] instrument__picker"
          data-testid="source-change-menu"
          role="dialog"
          aria-label="Change instrument source"
          style={position}
        >
          <label
            className="flex flex-col gap-[3px] text-[var(--ab-muted)] text-[9px] uppercase tracking-[0.06em] instrument__field"
            htmlFor="instrument-source-select"
          >
            <span className="instrument__field-label">Installed source</span>
            <select
              id="instrument-source-select"
              className="h-[22px] w-[100%] px-[4px] [border:1px_solid_var(--ab-line)] [background:var(--ab-deep)] text-[var(--ab-text)] [font:inherit] text-[11px] [&:focus-visible]:[border-color:var(--ab-orange)] [&:focus-visible]:outline-none instrument__select"
              data-testid="source-select"
              data-help="Select the source to assign to this instrument."
              value={selection}
              onChange={(event) => {
                setSelection(event.currentTarget.value);
              }}
            >
              <option value="">Choose a source…</option>
              <option value="empty">Unassigned (silent)</option>
              <option value="init-tone">Built-in tone</option>
              {inputs.map((channel) => (
                <option
                  key={channel.index}
                  value={`audio-input:${String(channel.index)}`}
                >
                  Live audio input · Input {String(channel.index + 1)}
                </option>
              ))}
              {inputs.length === 0 ? (
                <option value="audio-none" disabled>
                  No active audio inputs
                </option>
              ) : null}
              {assignable.map((plugin) => (
                <option key={plugin.id} value={plugin.path}>
                  {plugin.name} · {plugin.vendor}
                </option>
              ))}
            </select>
          </label>

          <button
            className="inline-flex h-[22px] items-center justify-center gap-[4px] px-[6px] [border:1px_solid_var(--ab-line)] [background:var(--ab-stage)] text-[var(--ab-text)] [font:inherit] text-[11px] leading-none cursor-pointer [touch-action:manipulation] [&:hover:not(:disabled)]:[border-color:var(--ab-line-soft)] [&:hover:not(:disabled)]:[background:var(--ab-hover)] [&:hover:not(:disabled)]:text-[var(--ab-text-bright)] [&:disabled]:opacity-[0.45] [&:disabled]:cursor-not-allowed instrument__button"
            type="button"
            data-testid="source-apply"
            data-busy={sourceBusy === true ? "true" : "false"}
            data-help="Apply the selected source to this instrument."
            title="Apply source"
            disabled={
              selection.length === 0 ||
              sourceBusy === true ||
              onSourceChange === undefined
            }
            onClick={() => {
              choose();
              closeMenu();
            }}
          >
            Apply source
          </button>

          {assignable.length === 0 ? (
            <p
              className="m-[0] text-[var(--ab-muted)] text-[10px] leading-[1.35] instrument__field-hint"
              data-testid="source-empty"
            >
              {pluginsUnavailable
                ? "Plug-in list unavailable."
                : "No instrument plug-ins are installed."}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
