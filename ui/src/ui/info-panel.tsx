import { useEffect, useRef, useState, type ReactElement } from "react";

import type { ShellRoute } from "../state/utils/router";

interface InfoContent {
  readonly title: string;
  readonly body: string;
}

const DEFAULTS: Record<ShellRoute, InfoContent> = {
  grid: {
    title: "Session View",
    body: "Select a track to load its instrument and effects below. Drag a device from the browser onto a track to insert it.",
  },
  arrangement: {
    title: "Arrangement View",
    body: "Record and arrange clips on the timeline. Drag a clip to move it, or drag its edge to trim it.",
  },
  audio: {
    title: "Audio & MIDI",
    body: "Choose the audio device, sample rate and buffer size. Changes apply to the running audio engine.",
  },
  plugins: {
    title: "Plug-ins",
    body: "Installed VST3 instruments and effects, and the patches that use them.",
  },
  settings: {
    title: "Settings & Account",
    body: "Manage tablet pairing, local network access and application information.",
  },
  remote: {
    title: "Remote",
    body: "Touch controls for performance tracks on a paired phone or tablet.",
  },
};

const INTERACTIVE_SELECTOR = [
  "button",
  "a[href]",
  "input",
  "select",
  "textarea",
  "[role='button']",
  "[role='slider']",
  "[role='tab']",
  "[role='menuitem']",
  "[role='checkbox']",
  "[role='switch']",
  "[role='row']",
  "[role='gridcell']",
].join(",");

function insideInfoPanel(node: Element): boolean {
  return node.closest("[data-info-panel]") !== null;
}

function explicitContent(node: Element): InfoContent | null {
  const help = node.getAttribute("data-help");
  const body = node.getAttribute("data-help-body");
  const title = node.getAttribute("data-help-title");

  if (help === null && body === null && title === null) return null;

  const label =
    title ??
    node.getAttribute("aria-label") ??
    node.getAttribute("title") ??
    node.textContent?.replace(/\s+/g, " ").trim().slice(0, 48) ??
    "";
  const text = body ?? help ?? "";

  if (label.length === 0 && text.length === 0) return null;

  return { title: label.length > 0 ? label : "Info", body: text };
}

function labelFor(node: Element): string {
  const aria = node.getAttribute("aria-label");
  if (aria !== null && aria.trim().length > 0) return aria.trim();

  const text = node.textContent?.replace(/\s+/g, " ").trim() ?? "";
  if (text.length > 0 && /[A-Za-z0-9]/.test(text))
    return text.length > 48 ? `${text.slice(0, 47)}…` : text;

  const title = node.getAttribute("title");
  if (title !== null && title.trim().length > 0) return title.trim();

  if (node instanceof HTMLInputElement) {
    if (node.placeholder.length > 0) return node.placeholder;
    if (node.name.length > 0) return node.name;
  }

  if (node instanceof HTMLSelectElement) {
    const selected = node.selectedOptions[0]?.textContent?.trim();
    return selected !== undefined && selected.length > 0
      ? selected
      : (node.getAttribute("name") ?? "Select");
  }

  return "Control";
}

function bodyFor(node: Element, label: string): string {
  const explicit = node.getAttribute("data-help-body");
  if (explicit !== null) return explicit;

  const title = node.getAttribute("title")?.trim() ?? "";
  if (title.length > 0 && title !== label) return title;

  const role = node.getAttribute("role");
  if (node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement)
    return "Edit the value directly. Press Enter or leave the field to apply it.";
  if (node instanceof HTMLSelectElement)
    return "Choose one of the available options.";
  if (role === "slider")
    return "Drag vertically to change the value. Double-click to reset.";
  if (
    node instanceof HTMLButtonElement ||
    role === "button" ||
    role === "menuitem"
  )
    return "Click to activate this control.";
  return "Click to open or select.";
}

function resolveContent(target: Element, route: ShellRoute): InfoContent {
  if (insideInfoPanel(target)) return DEFAULTS[route];

  const explicitHost = target.closest(
    "[data-help], [data-help-title], [data-help-body]",
  );
  if (explicitHost !== null && !insideInfoPanel(explicitHost)) {
    const content = explicitContent(explicitHost);
    if (content !== null) {
      return {
        title: content.title,
        body: content.body.length > 0 ? content.body : DEFAULTS[route].body,
      };
    }
  }

  const interactive = target.closest(INTERACTIVE_SELECTOR);
  if (interactive !== null && !insideInfoPanel(interactive)) {
    const label = labelFor(interactive);
    if (label.length > 0) {
      return { title: label, body: bodyFor(interactive, label) };
    }
  }

  return DEFAULTS[route];
}

export function InfoPanel({
  route,
  layout = "sidebar",
}: {
  readonly route: ShellRoute;
  readonly layout?: "sidebar" | "dock";
}): ReactElement {
  const [content, setContent] = useState<InfoContent>(DEFAULTS[route]);
  const activeKey = useRef<string>(`default:${route}`);

  useEffect(() => {
    activeKey.current = `default:${route}`;
    setContent(DEFAULTS[route]);
  }, [route]);

  useEffect(() => {
    const update = (target: EventTarget | null): void => {
      if (!(target instanceof Element)) {
        setContent(DEFAULTS[route]);
        activeKey.current = `default:${route}`;
        return;
      }

      const next = resolveContent(target, route);
      const key =
        next.title === DEFAULTS[route].title &&
        next.body === DEFAULTS[route].body
          ? `default:${route}`
          : `${next.title}\u0000${next.body}`;

      if (key === activeKey.current) return;

      activeKey.current = key;
      setContent(next);
    };

    const onPointerOver = (event: PointerEvent): void => {
      update(event.target);
    };
    const onFocusIn = (event: FocusEvent): void => {
      update(event.target);
    };
    const onPointerLeave = (): void => {
      update(null);
    };

    document.addEventListener("pointerover", onPointerOver, true);
    document.addEventListener("focusin", onFocusIn, true);
    document.documentElement.addEventListener("pointerleave", onPointerLeave);

    return () => {
      document.removeEventListener("pointerover", onPointerOver, true);
      document.removeEventListener("focusin", onFocusIn, true);
      document.documentElement.removeEventListener(
        "pointerleave",
        onPointerLeave,
      );
    };
  }, [route]);

  if (layout === "dock") {
    return (
      <aside
        className="flex h-full w-[200px] flex-none flex-col overflow-hidden border-r border-[var(--ab-line)] bg-[var(--ab-canvas)] info-panel"
        data-testid="info-panel"
        data-info-panel="true"
        aria-label="Info view"
      >
        <div className="min-h-0 flex-auto overflow-y-auto px-[8px] py-[7px]">
          <div className="flex flex-none items-start gap-[5px]">
            <span
              className="mt-[2px] grid h-[11px] w-[11px] flex-none place-items-center rounded-full border border-[var(--ab-orange)] text-[8px] font-bold leading-none text-[var(--ab-orange)]"
              aria-hidden="true"
            >
              i
            </span>
            <p
              className="m-0 text-[11px] font-bold leading-[1.3] text-[var(--ab-text-bright)]"
              data-testid="info-panel-title"
            >
              {content.title}
            </p>
          </div>
          <p
            className="m-0 mt-[4px] text-[10px] leading-[1.4] text-[var(--ab-text)]"
            data-testid="info-panel-body"
          >
            {content.body}
          </p>
        </div>
      </aside>
    );
  }

  return (
    <aside
      className="flex h-[132px] flex-none flex-col border-t border-[var(--ab-line)] bg-[var(--ab-canvas)] info-panel"
      data-testid="info-panel"
      data-info-panel="true"
      aria-label="Info view"
    >
      <div className="flex h-[20px] flex-none items-center gap-[5px] border-b border-[var(--ab-line)] bg-[var(--ab-stage)] px-[6px]">
        <span
          className="grid h-[12px] w-[12px] place-items-center rounded-full border border-[var(--ab-orange)] text-[8px] font-bold leading-none text-[var(--ab-orange)]"
          aria-hidden="true"
        >
          i
        </span>
        <span className="text-[9px] font-bold uppercase tracking-[0.08em] text-[var(--ab-muted)]">
          Info View
        </span>
      </div>
      <div className="min-h-0 flex-auto overflow-y-auto px-[8px] py-[7px]">
        <p
          className="m-0 text-[11px] font-bold leading-[1.3] text-[var(--ab-text-bright)]"
          data-testid="info-panel-title"
        >
          {content.title}
        </p>
        <p
          className="m-0 mt-[4px] text-[10px] leading-[1.4] text-[var(--ab-text)]"
          data-testid="info-panel-body"
        >
          {content.body}
        </p>
      </div>
    </aside>
  );
}
