import type { ReactElement } from "react";

import { AB_BUTTON, cx } from "../../ui";
import { useAppSelector } from "../../state/app-store";
import * as actions from "../../state/actions";
import { ToastCard } from "./components/toast-card";

export interface ToastViewportProps {
  readonly surface?: "desktop" | "remote";
}

export function ToastViewport({
  surface = "desktop",
}: ToastViewportProps): ReactElement {
  const toasts = useAppSelector((state) => state.toasts);

  return (
    <section
      className="fixed right-[var(--ih-space-4)] bottom-[calc(var(--ih-space-4)_+_env(safe-area-inset-bottom,_0px))] z-[200] flex w-[min(24rem,_calc(100vw_-_2rem))] flex-col items-end gap-[4px] pointer-events-none max-[900px]:right-[auto] max-[900px]:bottom-[calc(76px_+_env(safe-area-inset-bottom,_0px))] max-[900px]:left-[50%] max-[900px]:w-[calc(100vw_-_2rem)] max-[900px]:[transform:translateX(-50%)] max-[900px]:items-stretch [&[data-surface=remote]]:top-[calc(var(--ih-space-3)_+_env(safe-area-inset-top,_0px))] [&[data-surface=remote]]:right-[auto] [&[data-surface=remote]]:bottom-[auto] [&[data-surface=remote]]:left-[50%] [&[data-surface=remote]]:w-[min(34rem,_calc(100vw_-_2rem))] [&[data-surface=remote]]:[transform:translateX(-50%)] [&[data-surface=remote]]:items-stretch toast-stack"
      data-surface={surface}
      data-count={toasts.length}
      data-testid="toast-viewport"
      aria-label="Notifications"
    >
      {toasts.length > 1 ? (
        <button
          className={cx(
            AB_BUTTON,
            "pointer-events-auto self-end max-[900px]:self-end [.toast-stack[data-surface=remote]_&]:!h-[44px] [.toast-stack[data-surface=remote]_&]:self-end [.toast-stack[data-surface=remote]_&]:px-[12px] toast-stack__clear",
          )}
          type="button"
          data-testid="toast-clear-all"
          data-help="Dismiss all notifications."
          onClick={actions.clearToasts}
        >
          Clear all
        </button>
      ) : null}

      <div className="flex w-full flex-col gap-[4px] toast-stack__list">
        {toasts.map((toast) => (
          <ToastCard
            key={toast.id}
            toast={toast}
            onDismiss={actions.dismissToast}
          />
        ))}
      </div>
    </section>
  );
}
