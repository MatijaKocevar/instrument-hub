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
      className="flex w-[100%] flex-col gap-[1px] rounded-[var(--ih-radius-sm)] p-[4px_7px] text-left [border:0] [background:transparent] cursor-grab select-none [touch-action:none] [&:hover]:[background:var(--ih-panel-raised)] [&:active]:cursor-grabbing shell__effect-item"
      type="button"
      data-testid="sidebar-effect-item"
      data-kind={item.kind}
      data-id={item.id}
      data-name={item.label}
      title={`Drag ${item.label} onto a track`}
      onPointerDown={(event) => {
        startEffectPointerDrag(event.nativeEvent, payload, item.label);
      }}
    >
      <span className="overflow-hidden text-[var(--ih-text)] text-[12px] font-medium text-ellipsis whitespace-nowrap">
        {item.label}
      </span>
      <span className="overflow-hidden text-[var(--ih-dim)] text-[10px] text-ellipsis whitespace-nowrap">
        {item.detail}
      </span>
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
            (type) =>
              !EQ_AND_DYNAMICS.has(type) && !DELAY_AND_REVERB.has(type),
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
          detail: "Drive pedal",
        })),
      },
      {
        id: "tools",
        label: "Tools",
        items: [
          { kind: "tuner" as const, id: "tuner", label: "Tuner", detail: "Tool" },
        ],
      },
      {
        id: "plugins",
        label: "Plug-ins",
        items: fxPlugins.map((plugin) => ({
          kind: "plugin" as const,
          id: plugin.id,
          label: plugin.name,
          detail: plugin.vendor.length > 0 ? plugin.vendor : "VST3 effect",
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
  const total = filtered.reduce((count, group) => count + group.items.length, 0);

  return (
    <section
      className="flex min-h-[0] flex-auto flex-col gap-[var(--ih-space-1)] shell__effects"
      aria-label="Effects browser"
      data-testid="sidebar-effects"
    >
      <div className="flex items-center gap-[var(--ih-space-2)] px-[2px]">
        <svg
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="flex-none text-[var(--ih-muted)]"
        >
          <path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1" />
          <circle cx="15" cy="7" r="2" />
          <circle cx="9" cy="12" r="2" />
          <circle cx="17" cy="17" r="2" />
        </svg>
        <span className="text-[var(--ih-dim)] text-[12px] font-bold tracking-[0.12em] uppercase">
          Effects
        </span>
      </div>

      <label className="relative block">
        <span className="sr-only">Search effects</span>
        <input
          className="h-[28px] w-[100%] rounded-[var(--ih-radius-sm)] px-[8px] pr-[24px] text-[12px] text-[var(--ih-text)] [border:1px_solid_var(--ih-border)] [background:var(--ih-inset)] outline-none placeholder:text-[var(--ih-dim)] focus:[border-color:var(--ih-accent)] shell__effects-search"
          type="search"
          value={query}
          placeholder="Search effects…"
          aria-label="Search effects"
          data-testid="sidebar-effects-search"
          onChange={(event) => {
            setQuery(event.currentTarget.value);
          }}
        />
        {query.length > 0 ? (
          <button
            className="absolute top-[50%] right-[4px] grid h-[20px] w-[20px] -translate-y-[50%] place-items-center rounded-[4px] [border:0] [background:transparent] text-[13px] leading-[1] text-[var(--ih-muted)] cursor-pointer [&:hover]:text-[var(--ih-text-bright)]"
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
        className="flex min-h-[0] flex-auto flex-col gap-[2px] overflow-y-auto pr-[2px] [scrollbar-width:thin] shell__effects-list"
        data-testid="sidebar-effects-list"
      >
        {filtered.map((group) => {
          const isClosed = closed.has(group.id) && terms.length === 0;

          return (
            <section key={group.id} className="flex flex-col gap-[1px]">
              <button
                type="button"
                className="flex w-[100%] items-center gap-[4px] rounded-[4px] px-[4px] py-[3px] text-left text-[var(--ih-dim)] text-[10px] font-bold tracking-[0.1em] uppercase cursor-pointer [border:0] [background:transparent] [&:hover]:text-[var(--ih-muted)]"
                aria-expanded={!isClosed}
                data-testid="sidebar-effects-group"
                data-group={group.id}
                onClick={() => {
                  setClosed((previous) => {
                    const next = new Set(previous);

                    if (next.has(group.id)) next.delete(group.id);
                    else next.add(group.id);

                    return next;
                  });
                }}
              >
                <span aria-hidden="true">{isClosed ? "▸" : "▾"}</span>
                <span>{group.label}</span>
                <span className="ml-auto normal-case font-normal tracking-normal text-[var(--ih-dim)]">
                  {String(group.items.length)}
                </span>
              </button>
              {isClosed ? null : group.items.length > 0 ? (
                group.items.map((item) => (
                  <DraggableEffect key={`${item.kind}-${item.id}`} item={item} />
                ))
              ) : (
                <p className="m-[0] px-[7px] py-[4px] text-[var(--ih-dim)] text-[11px]">
                  {group.id === "plugins"
                    ? "No effect plug-ins installed"
                    : "No effects installed"}
                </p>
              )}
            </section>
          );
        })}
        {total === 0 ? (
          <p className="m-[0] px-[7px] py-[6px] text-[var(--ih-dim)] text-[11px]">
            No matching effects
          </p>
        ) : null}
      </div>
    </section>
  );
}
