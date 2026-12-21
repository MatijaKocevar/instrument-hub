import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { RefObject, UIEvent } from "react";

const ZOOM_MIN = 32;
const ZOOM_MAX = 2048;
const ZOOM_STEP = 1.25;
const INITIAL_ZOOM = 192;

export interface AudioEditorViewport {
  readonly gridRef: RefObject<HTMLDivElement | null>;
  readonly zoom: number;
  readonly scrollLeft: number;
  readonly viewportWidth: number;
  readonly contentWidth: number;
  readonly canZoomIn: boolean;
  readonly canZoomOut: boolean;
  readonly onGridScroll: (event: UIEvent<HTMLDivElement>) => void;
  readonly fitToWidth: () => void;
  readonly zoomIn: () => void;
  readonly zoomOut: () => void;
}

interface UseAudioEditorViewportOptions {
  readonly clipId: string;
  readonly lengthTicks: number;
  readonly ppq: number;
}

function clampZoom(value: number): number {
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, value));
}

function fitZoom(available: number, lengthTicks: number, ppq: number): number {
  const quarters = Math.max(0.25, lengthTicks / Math.max(1, ppq));

  return clampZoom(available / quarters);
}

export function useAudioEditorViewport({
  clipId,
  lengthTicks,
  ppq,
}: UseAudioEditorViewportOptions): AudioEditorViewport {
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoomState] = useState(INITIAL_ZOOM);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(0);
  const latestRef = useRef({ lengthTicks, ppq, zoom });
  const pendingScrollRef = useRef<number | null>(null);

  latestRef.current = { lengthTicks, ppq, zoom };

  const applyScroll = useCallback((next: number): void => {
    const element = gridRef.current;

    if (element === null) return;

    element.scrollLeft = Math.max(0, next);
    setScrollLeft(element.scrollLeft);
  }, []);

  const zoomAtClientX = useCallback(
    (factor: number, clientX: number | null): void => {
      const element = gridRef.current;
      const current = latestRef.current;

      if (element === null) return;

      const nextZoom = clampZoom(current.zoom * factor);

      if (nextZoom === current.zoom) return;

      const rect = element.getBoundingClientRect();
      const pointerX =
        clientX === null
          ? element.clientWidth / 2
          : Math.min(Math.max(0, clientX - rect.left), rect.width);
      const contentX = element.scrollLeft + pointerX;
      const tick =
        (contentX / Math.max(1, current.zoom)) * Math.max(1, current.ppq);
      const nextScroll =
        (tick / Math.max(1, current.ppq)) * nextZoom - pointerX;

      pendingScrollRef.current = Math.max(0, nextScroll);
      latestRef.current = { ...current, zoom: nextZoom };
      setZoomState(nextZoom);
    },
    [],
  );

  useLayoutEffect(() => {
    const element = gridRef.current;

    if (element === null) return;

    const available = Math.max(200, element.clientWidth - 8);
    const next = fitZoom(
      available,
      latestRef.current.lengthTicks,
      latestRef.current.ppq,
    );

    latestRef.current = { ...latestRef.current, zoom: next };
    setZoomState(next);
    element.scrollLeft = 0;
    setScrollLeft(0);
    setViewportWidth(element.clientWidth);
  }, [clipId]);

  useLayoutEffect(() => {
    const pending = pendingScrollRef.current;

    if (pending === null) return;

    pendingScrollRef.current = null;
    applyScroll(pending);
  }, [applyScroll, zoom, lengthTicks]);

  useEffect(() => {
    const element = gridRef.current;

    if (element === null) return undefined;

    const updateWidth = (): void => {
      setViewportWidth(element.clientWidth);
    };
    const observer = new ResizeObserver(updateWidth);

    observer.observe(element);
    updateWidth();

    const onWheel = (event: WheelEvent): void => {
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault();
        zoomAtClientX(
          event.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP,
          event.clientX,
        );
        return;
      }

      if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
        event.preventDefault();
        applyScroll(element.scrollLeft + event.deltaY);
      }
    };

    element.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      observer.disconnect();
      element.removeEventListener("wheel", onWheel);
    };
  }, [applyScroll, zoomAtClientX]);

  const onGridScroll = useCallback((event: UIEvent<HTMLDivElement>): void => {
    setScrollLeft(event.currentTarget.scrollLeft);
  }, []);

  const fitToWidth = useCallback((): void => {
    const element = gridRef.current;

    if (element === null) return;

    const current = latestRef.current;
    const available = Math.max(200, element.clientWidth - 8);
    const next = fitZoom(available, current.lengthTicks, current.ppq);

    if (next === current.zoom) {
      applyScroll(0);
      return;
    }

    pendingScrollRef.current = 0;
    latestRef.current = { ...current, zoom: next };
    setZoomState(next);
  }, [applyScroll]);

  const zoomIn = useCallback((): void => {
    zoomAtClientX(ZOOM_STEP, null);
  }, [zoomAtClientX]);

  const zoomOut = useCallback((): void => {
    zoomAtClientX(1 / ZOOM_STEP, null);
  }, [zoomAtClientX]);

  const safePpq = Math.max(1, ppq);
  const contentWidth = Math.max(1, (lengthTicks / safePpq) * zoom);

  return {
    gridRef,
    zoom,
    scrollLeft,
    viewportWidth,
    contentWidth,
    canZoomIn: zoom < ZOOM_MAX,
    canZoomOut: zoom > ZOOM_MIN,
    onGridScroll,
    fitToWidth,
    zoomIn,
    zoomOut,
  };
}
