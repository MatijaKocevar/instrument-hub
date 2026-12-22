import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "./app";
import { createControlApi } from "./api/client";
import { loadPairingToken } from "./features/pairing";
import { RemoteRoute, isRemotePath } from "./features/remote";
import { ToastViewport } from "./features/toasts";
import { initializeAppStore, refresh, start } from "./state/store";
import "./styles.css";

function defaultApiBaseUrl(): string {
  const protocol = window.location.protocol;
  const localhost =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";

  if (localhost && window.location.port === "5173") {
    return "http://127.0.0.1:8080";
  }

  return protocol === "http:" || protocol === "https:"
    ? window.location.origin
    : "http://127.0.0.1:8080";
}

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? defaultApiBaseUrl();
const token = import.meta.env.VITE_API_TOKEN ?? loadPairingToken();

const isRemoteRoute = isRemotePath(window.location.pathname);

initializeAppStore(createControlApi({ baseUrl: apiBaseUrl, token }), {
  storage: typeof localStorage === "undefined" ? null : localStorage,
});

const container = document.getElementById("root");

if (container === null)
  throw new Error("Instrument Hub UI: #root container is missing");

createRoot(container).render(
  <StrictMode>
    {isRemoteRoute ? <RemoteRoute /> : <App />}
    <ToastViewport surface={isRemoteRoute ? "remote" : "desktop"} />
  </StrictMode>,
);

start();

if (typeof window !== "undefined") {
  window.addEventListener("online", () => {
    void refresh();
  });
  window.addEventListener("focus", () => {
    void refresh();
  });
}
