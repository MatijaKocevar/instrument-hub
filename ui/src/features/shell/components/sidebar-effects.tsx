import { useMemo, useState, type ReactElement } from "react";

import type { ControlPlugin } from "../../../api/client";
import {
  BUILTIN_INSERT_TYPES,
  DRIVE_PRESETS,
  effectPlugins,
  insertLabel,
} from "../../instrument";
import { startEffectPointerDrag } from "../../grid";
import type { EffectDragKind, EffectDragPayload } from "../../grid";

interface SidebarEffectItem {
  readonly kind: EffectDragKind;
  readonly id: string;
  readonly label: string;
  readonly detail: string;
}

const EQ_AND_DYNAMICS = new Set([
  "eq",
  "compressor",
  "limiter",
  "gate",
  "deesser",
]);

const DELAY_AND_REVERB = new Set(["delay", "reverb"]);

function DraggableEffect({
  item,
}: {
  readonly item: SidebarEffectItem;
}): ReactElement {
  const payload: EffectDragPayload = { kind: item.kind, id: item.id };

  return (
    <button
      className="flex h-[19px] w-full flex-none items-center gap-[6px] border-0 bg-transparent px-[7px] pl-[17px] text-left text-[var(--ab-text)] hover:bg-[var(--ab-selected)] hover:text-[var(--ab-text-bright)] focus-visible:bg-[var(--ab-selected)] cursor-grab select-none [touch-action:none] active:cursor-grabbing shell__effect-item"
      type="button"
      data-testid="sidebar-effect-item"
      data-kind={item.kind}
      data-id={item.id}
      data-name={item.label}
      title={`Drag ${item.label} onto a track`}
      data-help={`${item.label} — ${item.detail}. Drag onto a track header or into the device chain to insert it.`}
      onPointerDown={(event) => {
        startEffectPointerDrag(event.nativeEvent, payload, item.label);
      }}
    >
      <span className="min-w-0 flex-auto truncate text-[11px] leading-[19px]">
        {item.label}
      </span>
      {item.detail !== "Built-in" ? (
        <span className="max-w-[72px] flex-none truncate text-[9px] leading-[19px] text-[var(--ab-dim)]">
          {item.detail}
        </span>
      ) : null}
    </button>
  );
}

function matches(item: SidebarEffectItem, terms: readonly string[]): boolean {
  if (terms.length === 0) return true;

  const haystack = `${item.label} ${item.detail}`.toLowerCase();

  return terms.every((term) => haystack.includes(term));
}

export function SidebarEffects({
  plugins,
}: {
  readonly plugins: readonly ControlPlugin[] | null;
}): ReactElement {
  const [query, setQuery] = useState("");
  const [closed, setClosed] = useState<ReadonlySet<string>>(() => new Set());
  const terms = useMemo(
    () =>
      query
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .filter((term) => term.length > 0),
    [query],
  );

  const groups = useMemo(() => {
    const fxPlugins = effectPlugins(plugins ?? []);
    const builtin = (types: readonly string[]): SidebarEffectItem[] =>
      types.map((type) => ({
        kind: "builtin",
        id: type,
        label: insertLabel(type),
        detail: "Built-in",
      }));

    return [
      {
        id: "eq-dynamics",
        label: "EQ & Dynamics",
        items: builtin(
          BUILTIN_INSERT_TYPES.filter((type) => EQ_AND_DYNAMICS.has(type)),
        ),
      },
      {
        id: "delay-reverb",
        label: "Delay & Reverb",
        items: builtin(
          BUILTIN_INSERT_TYPES.filter((type) => DELAY_AND_REVERB.has(type)),
        ),
      },
      {
        id: "modulation",
        label: "Modulation",
        items: builtin(
          BUILTIN_INSERT_TYPES.filter(
            (type) => !EQ_AND_DYNAMICS.has(type) && !DELAY_AND_REVERB.has(type),
          ),
        ),
      },
      {
        id: "drive",
        label: "Drive",
        items: DRIVE_PRESETS.map((preset) => ({
          kind: "drive" as const,
          id: preset.id,
          label: preset.label,
          detail: "Pedal",
        })),
      },
      {
        id: "tools",
        label: "Tools",
        items: [
          {
            kind: "tuner" as const,
            id: "tuner",
            label: "Tuner",
            detail: "Tool",
          },
        ],
      },
      {
        id: "plugins",
        label: "Plug-ins",
        items: fxPlugins.map((plugin) => ({
          kind: "plugin" as const,
          id: plugin.id,
          label: plugin.name,
          detail: plugin.vendor.length > 0 ? plugin.vendor : "VST3",
        })),
      },
    ];
  }, [plugins]);

  const filtered = groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => matches(item, terms)),
    }))
    .filter((group) => terms.length === 0 || group.items.length > 0);
  const total = filtered.reduce(
    (count, group) => count + group.items.length,
    0,
  );

  return (
    <section
      className="flex min-h-0 flex-auto flex-col bg-[var(--ab-row)] shell__effects"
      aria-label="Effects browser"
      data-testid="sidebar-effects"
    >
      <div className="flex h-[22px] flex-none items-center justify-between border-b border-[var(--ab-line)] bg-[var(--ab-stage)] px-[7px]">
        <span className="text-[9px] font-bold uppercase tracking-[0.08em] text-[var(--ab-muted)]">
          Effects
        </span>
        <span className="[font-family:var(--ih-mono)] text-[9px] tabular-nums text-[var(--ab-dim)]">
          {total}
        </span>
      </div>

      <label className="relative block flex-none border-b border-[var(--ab-line)] bg-[var(--ab-deep)]">
        <span className="sr-only">Search effects</span>
        <svg
          className="pointer-events-none absolute left-[6px] top-1/2 -translate-y-1/2 text-[var(--ab-dim)]"
          viewBox="0 0 16 16"
          width="11"
          height="11"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          aria-hidden="true"
        >
          <circle cx="6.5" cy="6.5" r="4.5" />
          <path d="m10 10 4 4" />
        </svg>
        <input
          className="h-[24px] w-full border-0 bg-transparent pl-[21px] pr-[22px] text-[11px] text-[var(--ab-text-bright)] outline-none placeholder:text-[var(--ab-dim)] shell__effects-search"
          type="search"
          value={query}
          placeholder="Search effects"
          aria-label="Search effects"
          data-testid="sidebar-effects-search"
          onChange={(event) => {
            setQuery(event.currentTarget.value);
          }}
        />
        {query.length > 0 ? (
          <button
            className="absolute right-[3px] top-1/2 grid h-[18px] w-[18px] -translate-y-1/2 place-items-center border-0 bg-transparent text-[12px] leading-none text-[var(--ab-muted)] hover:text-[var(--ab-text-bright)]"
            type="button"
            aria-label="Clear effect search"
            onClick={() => {
              setQuery("");
            }}
          >
            ×
          </button>
        ) : null}
      </label>

      <div
        className="flex min-h-0 flex-auto flex-col overflow-y-auto py-[3px] shell__effects-list"
        data-testid="sidebar-effects-list"
      >
        {filtered.map((group) => {
          const isClosed = closed.has(group.id) && terms.length === 0;

          return (
            <section key={group.id} className="flex flex-none flex-col">
              <button
                type="button"
                className="flex h-[20px] w-full items-center gap-[4px] border-0 bg-transparent px-[6px] text-left text-[9px] font-bold uppercase tracking-[0.07em] text-[var(--ab-muted)] hover:text-[var(--ab-text-bright)]"
                aria-expanded={!isClosed}
                data-testid="sidebar-effects-group"
                data-group={group.id}
                data-help={`${group.label} — ${group.items.length} effects. Click to ${isClosed ? "expand" : "collapse"} this group.`}
                onClick={() => {
                  setClosed((previous) => {
                    const next = new Set(previous);

                    if (next.has(group.id)) next.delete(group.id);
                    else next.add(group.id);

                    return next;
                  });
                }}
              >
                <span
                  className="w-[7px] flex-none text-center text-[8px] text-[var(--ab-dim)]"
                  aria-hidden="true"
                >
                  {isClosed ? "▸" : "▾"}
                </span>
                <span className="min-w-0 flex-auto truncate">
                  {group.label}
                </span>
                <span className="flex-none [font-family:var(--ih-mono)] text-[9px] font-normal normal-case tracking-normal tabular-nums text-[var(--ab-dim)]">
                  {String(group.items.length)}
                </span>
              </button>
              {isClosed ? null : group.items.length > 0 ? (
                group.items.map((item) => (
                  <DraggableEffect
                    key={`${item.kind}-${item.id}`}
                    item={item}
                  />
                ))
              ) : (
                <p className="m-0 px-[17px] py-[3px] text-[10px] text-[var(--ab-dim)]">
                  {group.id === "plugins"
                    ? "No effect plug-ins installed"
                    : "No effects installed"}
                </p>
              )}
            </section>
          );
        })}
        {total === 0 ? (
          <p className="m-0 px-[10px] py-[8px] text-[10px] text-[var(--ab-dim)]">
            No matching effects
          </p>
        ) : null}
      </div>
    </section>
  );
}
