import { appStore } from "./app-store";
import type { Toast, ToastInput } from "./toast-types";

const MAX_VISIBLE = 5;

function identity(input: ToastInput): string {
  return (
    input.key ??
    `${input.severity}\u0000${input.title}\u0000${input.detail ?? ""}`
  );
}

export class ToastCenter {
  private nextId = 1;

  getSnapshot = (): readonly Toast[] => appStore.getState().toasts;

  notify = (input: ToastInput): void => {
    const key = identity(input);
    const current = appStore.getState().toasts;
    const existing = current.find((toast) => toast.key === key);

    if (existing !== undefined) {
      const detail = input.detail ?? "";
      const repeat =
        existing.severity === input.severity &&
        existing.title === input.title &&
        existing.detail === detail
          ? existing.repeat + 1
          : 1;

      this.commit(
        current.map((toast) =>
          toast.key === key
            ? {
                ...toast,
                severity: input.severity,
                title: input.title,
                detail,
                meta: input.meta ?? "",
                sticky: input.sticky ?? false,
                repeat,
                updatedAt: Date.now(),
              }
            : toast,
        ),
      );

      return;
    }

    const toast: Toast = {
      id: this.nextId,
      key,
      severity: input.severity,
      title: input.title,
      detail: input.detail ?? "",
      meta: input.meta ?? "",
      sticky: input.sticky ?? false,
      repeat: 1,
      updatedAt: Date.now(),
    };

    this.nextId += 1;
    this.commit([...current, toast]);
  };

  resolve = (key: string, input: ToastInput): void => {
    const current = appStore.getState().toasts;

    if (!current.some((toast) => toast.key === key)) return;

    this.commit(
      current.map((toast) =>
        toast.key === key
          ? {
              ...toast,
              severity: input.severity,
              title: input.title,
              detail: input.detail ?? "",
              meta: input.meta ?? "",
              sticky: input.sticky ?? false,
              updatedAt: Date.now(),
            }
          : toast,
      ),
    );
  };

  dismiss = (id: number): void => {
    const current = appStore.getState().toasts;

    if (!current.some((toast) => toast.id === id)) return;

    this.commit(current.filter((toast) => toast.id !== id));
  };

  dismissKey = (key: string): void => {
    const current = appStore.getState().toasts;

    if (!current.some((toast) => toast.key === key)) return;

    this.commit(current.filter((toast) => toast.key !== key));
  };

  clear = (): void => {
    if (appStore.getState().toasts.length === 0) return;

    this.commit([]);
  };

  private commit(next: readonly Toast[]): void {
    appStore.setState({ toasts: this.cap(next) });
  }

  private cap(next: readonly Toast[]): readonly Toast[] {
    if (next.length <= MAX_VISIBLE) return next;

    let overflow = next.length - MAX_VISIBLE;
    const kept = next.filter((toast) => {
      if (overflow === 0 || toast.sticky) return true;

      overflow -= 1;
      return false;
    });

    return kept.length <= MAX_VISIBLE
      ? kept
      : kept.slice(kept.length - MAX_VISIBLE);
  }
}
