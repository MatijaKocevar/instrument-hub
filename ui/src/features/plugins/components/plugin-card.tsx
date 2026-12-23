import type { ReactElement } from "react";

import type { ControlPlugin } from "../../../api/client";
import {
  pluginKind,
  usedByPlugin,
  type PluginAssignment,
} from "../utils/model";
import { PluginUsedBy } from "./plugin-used-by";

interface PluginCardProps {
  readonly plugin: ControlPlugin;
  readonly assignments: readonly PluginAssignment[];
}

export function PluginCard({
  plugin,
  assignments,
}: PluginCardProps): ReactElement {
  const usage = usedByPlugin(assignments, plugin);
  const kindTone = plugin.isInstrument
    ? "border-[var(--ab-green)] text-[var(--ab-green)] plugins__kind--instrument"
    : plugin.isEffect
      ? "border-[var(--ab-orange)] text-[var(--ab-orange)] plugins__kind--effect"
      : "border-[var(--ab-line-soft)] text-[var(--ab-muted)]";

  return (
    <li
      className="flex min-w-0 flex-col gap-[4px] border border-[var(--ab-line)] bg-[var(--ab-row)] p-[6px_8px] plugins__card"
      data-testid="plugin-row"
      data-plugin-id={plugin.id}
      data-name={plugin.name}
      data-vendor={plugin.vendor}
      data-kind={pluginKind(plugin)}
      data-instrument={plugin.isInstrument ? "true" : "false"}
      data-effect={plugin.isEffect ? "true" : "false"}
      data-used-by={usage.length}
    >
      <header className="flex flex-wrap items-start justify-between gap-[4px] plugins__card-head">
        <div className="flex min-w-[0] flex-[1] flex-wrap items-baseline gap-x-[6px] gap-y-[1px] plugins__identity">
          <h3
            className="m-0 text-[11px] font-bold leading-[1.25] text-[var(--ab-text-bright)] [overflow-wrap:anywhere] plugins__name"
            data-testid="plugin-name"
          >
            {plugin.name}
          </h3>
          <p
            className="m-0 text-[10px] text-[var(--ab-muted)] [overflow-wrap:anywhere] plugins__vendor"
            data-testid="plugin-vendor"
          >
            {plugin.vendor.length > 0 ? plugin.vendor : "Unknown vendor"}
          </p>
        </div>
        <span
          className={`flex-none border bg-[var(--ab-stage)] px-[4px] py-[1px] text-[9px] font-bold uppercase leading-[1.2] tracking-[0.04em] whitespace-nowrap plugins__kind ${kindTone}`}
          data-testid="plugin-kind"
          data-instrument={plugin.isInstrument ? "true" : "false"}
          data-effect={plugin.isEffect ? "true" : "false"}
        >
          {pluginKind(plugin)}
        </span>
      </header>

      {plugin.description.length > 0 ? (
        <p
          className="m-0 text-[10px] leading-[1.4] text-[var(--ab-muted)] plugins__description"
          data-testid="plugin-description"
        >
          {plugin.description}
        </p>
      ) : null}

      <dl className="m-0 flex flex-wrap items-baseline gap-x-[10px] gap-y-[2px] plugins__meta">
        <div className="flex min-w-0 items-baseline gap-[4px]">
          <dt className="text-[9px] uppercase tracking-[0.06em] text-[var(--ab-dim)]">
            Version
          </dt>
          <dd
            className="m-0 font-mono text-[10px] tabular-nums text-[var(--ab-text)] [overflow-wrap:anywhere]"
            data-testid="plugin-version"
          >
            {plugin.version.length > 0 ? plugin.version : "—"}
          </dd>
        </div>
        <div className="flex min-w-0 items-baseline gap-[4px]">
          <dt className="text-[9px] uppercase tracking-[0.06em] text-[var(--ab-dim)]">
            Category
          </dt>
          <dd
            className="m-0 font-mono text-[10px] tabular-nums text-[var(--ab-text)] [overflow-wrap:anywhere]"
            data-testid="plugin-category"
          >
            {plugin.category.length > 0 ? plugin.category : "—"}
          </dd>
        </div>
        <div className="flex min-w-0 items-baseline gap-[4px]">
          <dt className="text-[9px] uppercase tracking-[0.06em] text-[var(--ab-dim)]">
            Format
          </dt>
          <dd
            className="m-0 font-mono text-[10px] tabular-nums text-[var(--ab-text)] [overflow-wrap:anywhere]"
            data-testid="plugin-format"
          >
            {plugin.format}
          </dd>
        </div>
      </dl>

      <p
        className="m-0 flex min-w-[0] items-baseline gap-[5px] plugins__path"
        data-testid="plugin-path"
        title={plugin.path}
      >
        <span className="flex-none text-[9px] uppercase tracking-[0.06em] text-[var(--ab-dim)] plugins__path-label">
          Bundle
        </span>
        <code className="min-w-0 truncate font-mono text-[10px] text-[var(--ab-muted)] plugins__path-value">
          {plugin.path}
        </code>
      </p>

      <PluginUsedBy usage={usage} />
    </li>
  );
}
