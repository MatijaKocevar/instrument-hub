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

      <span className="flex flex-[1] flex-col gap-[2px] min-w-[0] toast__copy">
        <span className="flex items-baseline gap-[6px] min-w-[0] toast__headline">
          <span className="text-[var(--toast-tone)] text-[13px] font-semibold leading-[1.3] [overflow-wrap:anywhere] [.toast-stack[data-surface=remote]_&]:text-[15px] toast__title">
            {toast.title}
          </span>
          {toast.repeat > 1 ? (
            <span className="flex-none text-[var(--ih-muted)] [font-family:var(--ih-mono)] text-[11px] [font-variant-numeric:tabular-nums] toast__repeat">
              ×{toast.repeat}
            </span>
          ) : null}
        </span>

        {expandable ? (
          <span
            className="overflow-hidden text-[var(--ih-muted)] text-[12px] leading-[1.35] text-ellipsis whitespace-nowrap [.toast-stack[data-surface=remote]_&]:text-[13px] toast__preview"
            title={toast.detail}
          >
            {toast.detail}
          </span>
        ) : null}
      </span>

      {expandable ? (
        <span
          className="flex-none mt-[1px] text-[var(--ih-muted)] text-[15px] leading-[1] [transition:transform_120ms_linear] [.toast[data-expanded=true]_&]:[transform:rotate(90deg)] motion-reduce:[transition:none] toast__chevron"
          aria-hidden="true"
        >
          ›
        </span>
      ) : null}
    </>
  );

  return (
    <article
      className={`[--toast-tone:var(--ih-info)] [--toast-soft:var(--ih-info-soft)] grid grid-cols-[minmax(0,_1fr)_auto] items-start gap-x-[4px] w-[100%] p-[8px_8px_8px_10px] [border:1px_solid_var(--ih-border-strong)] [border-left:3px_solid_var(--toast-tone)] rounded-[var(--ih-radius)] [background:linear-gradient(180deg,_var(--toast-soft)_0%,_#292929_72%)] shadow-[var(--ih-popover-shadow)] text-[var(--ih-text)] pointer-events-auto animate-[toast-in_140ms_ease-out] motion-reduce:animate-none toast ${variantClass("toast--", toast.severity)} toast--${toast.severity}`}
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
          className="flex items-start gap-[var(--ih-space-1)] min-w-[0] m-[0] p-[0] [border:0] [background:transparent] text-[inherit] [font:inherit] text-left [button&]:cursor-pointer [button&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [button&:focus-visible]:outline-offset-[2px] [button&:focus-visible]:rounded-[var(--ih-radius-sm)] toast__summary"
          type="button"
          aria-expanded={expanded}
          data-testid="toast-toggle"
          onClick={() => {
            setExpanded((current) => !current);
          }}
        >
          {summary}
        </button>
      ) : (
        <div className="flex items-start gap-[var(--ih-space-1)] min-w-[0] m-[0] p-[0] [border:0] [background:transparent] text-[inherit] [font:inherit] text-left [button&]:cursor-pointer [button&:focus-visible]:[outline:2px_solid_var(--ih-accent)] [button&:focus-visible]:outline-offset-[2px] [button&:focus-visible]:rounded-[var(--ih-radius-sm)] toast__summary">
          {summary}
        </div>
      )}

      <button
        className="grid [place-items:center] w-[28px] h-[28px] p-[0] [border:0] rounded-[var(--ih-radius-sm)] [background:transparent] text-[var(--ih-muted)] [font:inherit] text-[18px] leading-[1] cursor-pointer [&:hover]:[background:var(--ih-panel-hover)] [&:hover]:text-[var(--ih-text-bright)] [.toast-stack[data-surface=remote]_&]:w-[44px] [.toast-stack[data-surface=remote]_&]:h-[44px] toast__dismiss"
        type="button"
        aria-label={`Dismiss notification: ${toast.title}`}
        data-testid="toast-dismiss"
        onClick={() => {
          onDismiss(toast.id);
        }}
      >
        ×
      </button>

      {expanded ? (
        <div
          className="col-[1_/_-1] mt-[6px] pt-[6px] [border-top:1px_solid_var(--ih-border)] toast__body"
          data-testid="toast-body"
        >
          <p className="m-[0] text-[var(--ih-text)] text-[12px] leading-[1.45] [overflow-wrap:anywhere] whitespace-pre-wrap [.toast-stack[data-surface=remote]_&]:text-[13px] toast__detail">
            {toast.detail}
          </p>
          <p className="flex flex-wrap gap-[6px] m-[5px_0_0] text-[var(--ih-dim)] [font-family:var(--ih-mono)] text-[11px] [font-variant-numeric:tabular-nums] toast__meta">
            {toast.meta.length > 0 ? <span>{toast.meta}</span> : null}
            <span>{time}</span>
            {toast.sticky ? <span>Stays until resolved</span> : null}
          </p>
        </div>
      ) : null}
    </article>
  );
}
