export function liveRecordingUrlFor(baseUrl: string): string {
  try {
    const url = new URL(baseUrl);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    url.pathname = "/recording-live";
    url.search = "";
    url.hash = "";

    return url.toString();
  } catch {
    return "";
  }
}
