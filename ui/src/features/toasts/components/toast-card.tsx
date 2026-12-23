import { variantClass } from "../../../class-variants";
import { useState, type ReactElement } from "react";

import type { Toast } from "../../../state/types/toast-types";
import { ToastIcon } from "./toast-icon";
import { useAutoDismiss } from "../hooks/use-auto-dismiss";

export interface ToastCardProps {
  readonly toast: Toast;
  readonly onDismiss: (id: number) => void;
}

export function ToastCard({ toast, onDismiss }: ToastCardProps): ReactElement {
  const [expanded, setExpanded] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const expandable = toast.detail.length > 0;
  const role =
    toast.severity === "error" || toast.severity === "warning"
      ? "alert"
      : "status";
  const time = new Date(toast.updatedAt).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  useAutoDismiss(toast, expanded || hovered || focused, onDismiss);

  const summary = (
    <>
      <ToastIcon severity={toast.severity} />

      <span className="flex min-w-0 flex-[1] flex-col gap-[1px] toast__copy">
        <span className="flex min-w-0 items-baseline gap-[5px] toast__headline">
          <span className="text-[11px] font-bold leading-[1.3] text-[var(--toast-tone)] [overflow-wrap:anywhere] [.toast-stack[data-surface=remote]_&]:text-[15px] toast__title">
            {toast.title}
          </span>
          {toast.repeat > 1 ? (
            <span className="flex-none font-mono text-[10px] tabular-nums text-[var(--ab-muted)] toast__repeat">
              ×{toast.repeat}
            </span>
          ) : null}
        </span>

        {expandable ? (
          <span
            className="overflow-hidden text-ellipsis whitespace-nowrap text-[10px] leading-[1.35] text-[var(--ab-muted)] [.toast-stack[data-surface=remote]_&]:text-[13px] toast__preview"
            title={toast.detail}
          >
            {toast.detail}
          </span>
        ) : null}
      </span>

      {expandable ? (
        <span
          className="mt-[1px] flex-none text-[12px] leading-none text-[var(--ab-muted)] [transition:transform_120ms_linear] [.toast[data-expanded=true]_&]:[transform:rotate(90deg)] motion-reduce:[transition:none] toast__chevron"
          aria-hidden="true"
        >
          ›
        </span>
      ) : null}
    </>
  );

  return (
    <article
      className={`grid w-full grid-cols-[minmax(0,_1fr)_auto] items-start gap-x-[4px] border border-[var(--ab-line)] [border-left:2px_solid_var(--toast-tone,var(--ab-orange))] bg-[var(--ab-row)] p-[6px_6px_6px_8px] text-[var(--ab-text)] shadow-[0_2px_8px_rgb(0_0_0_/_35%)] pointer-events-auto animate-[toast-in_140ms_ease-out] motion-reduce:animate-none toast ${variantClass("toast--", toast.severity)} toast--${toast.severity}`}
      role={role}
      data-testid="toast"
      data-severity={toast.severity}
      data-key={toast.key}
      data-expanded={expanded ? "true" : "false"}
      data-sticky={toast.sticky ? "true" : "false"}
      onMouseEnter={() => {
        setHovered(true);
      }}
      onMouseLeave={() => {
        setHovered(false);
      }}
      onFocus={() => {
        setFocused(true);
      }}
      onBlur={() => {
        setFocused(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") onDismiss(toast.id);
      }}
    >
      {expandable ? (
        <button
          className="m-0 flex min-w-0 items-start gap-[5px] border-0 bg-transparent p-0 text-left text-[inherit] [font:inherit] [button&]:cursor-pointer [button&:focus-visible]:[outline:1px_solid_var(--ab-orange)] [button&:focus-visible]:outline-offset-[-1px] toast__summary"
          type="button"
          aria-expanded={expanded}
          data-testid="toast-toggle"
          data-help="Show or hide the notification details."
          onClick={() => {
            setExpanded((current) => !current);
          }}
        >
          {summary}
        </button>
      ) : (
        <div className="m-0 flex min-w-0 items-start gap-[5px] border-0 bg-transparent p-0 text-left text-[inherit] [font:inherit] toast__summary">
          {summary}
        </div>
      )}

      <button
        className="grid h-[22px] w-[22px] cursor-pointer place-items-center border-0 bg-transparent p-0 text-[16px] leading-none text-[var(--ab-muted)] [&:hover]:bg-[var(--ab-hover)] [&:hover]:text-[var(--ab-text-bright)] [&:focus-visible]:[outline:1px_solid_var(--ab-orange)] [&:focus-visible]:outline-offset-[-1px] [.toast-stack[data-surface=remote]_&]:h-[44px] [.toast-stack[data-surface=remote]_&]:w-[44px] toast__dismiss"
        type="button"
        aria-label={`Dismiss notification: ${toast.title}`}
        data-testid="toast-dismiss"
        data-help="Dismiss this notification."
        onClick={() => {
          onDismiss(toast.id);
        }}
      >
        ×
      </button>

      {expanded ? (
        <div
          className="col-[1_/_-1] mt-[5px] border-t border-[var(--ab-line)] pt-[5px] toast__body"
          data-testid="toast-body"
        >
          <p className="m-0 whitespace-pre-wrap text-[10px] leading-[1.4] text-[var(--ab-text)] [overflow-wrap:anywhere] [.toast-stack[data-surface=remote]_&]:text-[13px] toast__detail">
            {toast.detail}
          </p>
          <p className="m-0 mt-[4px] flex flex-wrap gap-[5px] font-mono text-[9px] tabular-nums text-[var(--ab-dim)] toast__meta">
            {toast.meta.length > 0 ? <span>{toast.meta}</span> : null}
            <span>{time}</span>
            {toast.sticky ? <span>Stays until resolved</span> : null}
          </p>
        </div>
      ) : null}
    </article>
  );
}
