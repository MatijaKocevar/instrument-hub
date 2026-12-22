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

  return (
    <li
      className="flex flex-col gap-[var(--ih-space-2)] min-w-[0] p-[var(--ih-space-2)] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius)] [background:var(--ih-panel-gradient)] shadow-[var(--ih-shadow)] plugins__card"
      data-testid="plugin-row"
      data-plugin-id={plugin.id}
      data-name={plugin.name}
      data-vendor={plugin.vendor}
      data-kind={pluginKind(plugin)}
      data-instrument={plugin.isInstrument ? "true" : "false"}
      data-effect={plugin.isEffect ? "true" : "false"}
      data-used-by={usage.length}
    >
      <header className="flex items-start justify-between gap-[var(--ih-space-2)] pb-[5px] [border-bottom:1px_solid_var(--ih-border)] plugins__card-head">
        <div className="min-w-[0] plugins__identity">
          <h3
            className="m-[0] text-[var(--ih-text-bright)] text-[14px] font-semibold [overflow-wrap:anywhere] plugins__name"
            data-testid="plugin-name"
          >
            {plugin.name}
          </h3>
          <p
            className="m-[1px_0_0] text-[var(--ih-muted)] text-[12px] [overflow-wrap:anywhere] plugins__vendor"
            data-testid="plugin-vendor"
          >
            {plugin.vendor.length > 0 ? plugin.vendor : "Unknown vendor"}
          </p>
        </div>
        <span
          className={`flex-none p-[1px_5px] [border:1px_solid_var(--ih-border)] rounded-[var(--ih-radius-sm)] text-[var(--ih-muted)] text-[10px] font-bold tracking-[0.06em] uppercase whitespace-nowrap plugins__kind${plugin.isInstrument ? " [border-color:var(--ih-success)] text-[var(--ih-success)] plugins__kind--instrument" : ""}`}
          data-testid="plugin-kind"
          data-instrument={plugin.isInstrument ? "true" : "false"}
          data-effect={plugin.isEffect ? "true" : "false"}
        >
          {pluginKind(plugin)}
        </span>
      </header>

      {plugin.description.length > 0 ? (
        <p
          className="m-[0] text-[var(--ih-muted)] text-[13px] leading-[1.45] plugins__description"
          data-testid="plugin-description"
        >
          {plugin.description}
        </p>
      ) : null}

      <dl className="grid grid-cols-[repeat(auto-fit,_minmax(5rem,_1fr))] gap-[var(--ih-space-1)_var(--ih-space-2)] m-[0] [&_div]:min-w-[0] [&_dt]:text-[var(--ih-muted)] [&_dt]:text-[10px] [&_dt]:tracking-[0.08em] [&_dt]:uppercase [&_dd]:m-[1px_0_0] [&_dd]:text-[var(--ih-text)] [&_dd]:[font-family:var(--ih-mono)] [&_dd]:text-[11px] [&_dd]:[font-variant-numeric:tabular-nums] [&_dd]:[overflow-wrap:anywhere] plugins__meta">
        <div>
          <dt>Version</dt>
          <dd data-testid="plugin-version">
            {plugin.version.length > 0 ? plugin.version : "—"}
          </dd>
        </div>
        <div>
          <dt>Category</dt>
          <dd data-testid="plugin-category">
            {plugin.category.length > 0 ? plugin.category : "—"}
          </dd>
        </div>
        <div>
          <dt>Format</dt>
          <dd data-testid="plugin-format">{plugin.format}</dd>
        </div>
      </dl>

      <p
        className="flex flex-col gap-[1px] m-[0] min-w-[0] [&_code]:text-[var(--ih-text)] [&_code]:[font-family:var(--ih-mono)] [&_code]:text-[11px] [&_code]:[overflow-wrap:anywhere] plugins__path"
        data-testid="plugin-path"
        title={plugin.path}
      >
        <span className="text-[var(--ih-muted)] text-[10px] tracking-[0.08em] uppercase plugins__path-label">
          Bundle
        </span>
        <code>{plugin.path}</code>
      </p>

      <PluginUsedBy usage={usage} />
    </li>
  );
}
