import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefCallback,
} from "react";

import type { ControlTransport } from "../../../api/client";
import {
  DEFAULT_ZOOM,
  MAX_ZOOM,
  MIN_ZOOM,
  ZOOM_STEP,
  clampZoom,
  contentTicksFor,
  extendTicksFor,
  MAX_CONTENT_PIXELS,
  pxToTick,
  tickToPx,
  visibleTickRange,
  type TimeSignature,
  type VisibleTickRange,
} from "../utils/timeline-model";
import { useFollowPlayhead } from "./use-follow-playhead";

interface UseTimelineViewportOptions {
  readonly ppq: number;
  readonly timeSignature: TimeSignature;
  readonly maxClipEndTick: number;
  readonly loopEndTick: number;
  readonly transport: ControlTransport | null;
  readonly followEnabled: boolean;
  readonly projectKey: string;
}

export interface TimelineViewportModel {
  readonly viewportRef: RefCallback<HTMLDivElement | null>;
  readonly pixelsPerQuarter: number;
  readonly contentTicks: number;
  readonly scrollLeft: number;
  readonly viewportWidth: number;
  readonly visibleRange: VisibleTickRange;
  readonly canZoomIn: boolean;
  readonly canZoomOut: boolean;
  readonly zoomIn: () => void;
  readonly zoomOut: () => void;
  readonly resetZoom: () => void;
  readonly scrollToStart: () => void;
}

interface ZoomAnchor {
  readonly tick: number;
  readonly anchorPx: number;
}

export function useTimelineViewport(
  options: UseTimelineViewportOptions,
): TimelineViewportModel {
  const {
    ppq,
    timeSignature,
    maxClipEndTick,
    loopEndTick,
    transport,
    followEnabled,
    projectKey,
  } = options;
  const elementRef = useRef<HTMLDivElement | null>(null);
  const [element, setElement] = useState<HTMLDivElement | null>(null);
  const viewportRef = useCallback((node: HTMLDivElement | null): void => {
    elementRef.current = node;
    setElement(node);
  }, []);
  const [pixelsPerQuarter, setPixelsPerQuarter] = useState(DEFAULT_ZOOM);
  const [extraTicks, setExtraTicks] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(0);
  const anchorRef = useRef<ZoomAnchor | null>(null);
  const zoomRef = useRef(pixelsPerQuarter);
  const ppqRef = useRef(ppq);
  const signatureRef = useRef(timeSignature);
  const contentTicksRef = useRef(0);
  const widthRef = useRef(viewportWidth);
  const manualScrollUntilRef = useRef(0);
  const lastProgrammaticScrollRef = useRef(0);

  useFollowPlayhead({
    element,
    transport,
    ppq,
    pixelsPerQuarter,
    enabled: followEnabled,
    manualScrollUntilRef,
    lastProgrammaticScrollRef,
  });

  zoomRef.current = pixelsPerQuarter;
  ppqRef.current = ppq;
  signatureRef.current = timeSignature;
  widthRef.current = viewportWidth;

  const contentTicks = useMemo(
    () =>
      contentTicksFor({
        maxClipEndTick,
        loopEndTick,
        ppq,
        zoom: pixelsPerQuarter,
        timeSignature,
        extraTicks,
      }),
    [
      extraTicks,
      loopEndTick,
      maxClipEndTick,
      pixelsPerQuarter,
      ppq,
      timeSignature,
    ],
  );

  contentTicksRef.current = contentTicks;

  const zoomTo = useCallback((targetZoom: number, anchorPx: number): void => {
    const target = elementRef.current;
    const next = clampZoom(targetZoom);
    const current = zoomRef.current;

    if (next === current) return;

    const scroll = target?.scrollLeft ?? 0;
    const tick = pxToTick(scroll + anchorPx, ppqRef.current, current);

    anchorRef.current = { tick, anchorPx };
    setPixelsPerQuarter(next);
  }, []);

  const centerAnchor = useCallback((): number => {
    return (elementRef.current?.clientWidth ?? widthRef.current) / 2;
  }, []);

  const zoomIn = useCallback((): void => {
    zoomTo(zoomRef.current * ZOOM_STEP, centerAnchor());
  }, [centerAnchor, zoomTo]);

  const zoomOut = useCallback((): void => {
    zoomTo(zoomRef.current / ZOOM_STEP, centerAnchor());
  }, [centerAnchor, zoomTo]);

  const resetZoom = useCallback((): void => {
    zoomTo(DEFAULT_ZOOM, centerAnchor());
  }, [centerAnchor, zoomTo]);

  const scrollToStart = useCallback((): void => {
    const target = elementRef.current;

    if (target === null) return;

    target.scrollLeft = 0;
    lastProgrammaticScrollRef.current = 0;
    setScrollLeft(0);
  }, []);

  useEffect(() => {
    const target = element;

    if (target === null) return undefined;

    const measure = (): void => {
      setViewportWidth(target.clientWidth);
    };

    measure();

    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(measure);

    observer?.observe(target);

    let scrollFrame = 0;

    const syncScroll = (): void => {
      scrollFrame = 0;
      const next = target.scrollLeft;

      setScrollLeft((previous) => (previous === next ? previous : next));

      if (
        target.scrollLeft + target.clientWidth >= target.scrollWidth - 320 &&
        tickToPx(contentTicksRef.current, ppqRef.current, zoomRef.current) <
          MAX_CONTENT_PIXELS
      ) {
        setExtraTicks((previous) =>
          extendTicksFor(ppqRef.current, signatureRef.current, previous),
        );
      }
    };

    const onScroll = (): void => {
      if (scrollFrame === 0)
        scrollFrame = window.requestAnimationFrame(syncScroll);
    };

    const onWheel = (event: WheelEvent): void => {
      if (event.ctrlKey || event.metaKey) {
        event.preventDefault();

        const rect = target.getBoundingClientRect();
        const anchorPx = Math.max(
          0,
          Math.min(target.clientWidth, event.clientX - rect.left),
        );
        const factor = event.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP;

        zoomTo(zoomRef.current * factor, anchorPx);
        return;
      }

      if (event.shiftKey && event.deltaY !== 0) {
        event.preventDefault();
        target.scrollLeft += event.deltaY;
        return;
      }

      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
        event.preventDefault();
        target.scrollLeft += event.deltaX;
      }
    };

    target.addEventListener("scroll", onScroll, { passive: true });
    target.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      if (scrollFrame !== 0) window.cancelAnimationFrame(scrollFrame);
      observer?.disconnect();
      target.removeEventListener("scroll", onScroll);
      target.removeEventListener("wheel", onWheel);
    };
  }, [element, zoomTo]);

  useEffect(() => {
    if (element === null) return;
    const target = element;
    anchorRef.current = null;
    target.scrollLeft = 0;
    lastProgrammaticScrollRef.current = 0;
    setScrollLeft(0);
    setExtraTicks(0);
  }, [element, projectKey]);

  useLayoutEffect(() => {
    const target = elementRef.current;
    const anchor = anchorRef.current;

    if (target === null || anchor === null) return;

    anchorRef.current = null;

    const nextScroll = Math.max(
      0,
      tickToPx(anchor.tick, ppq, pixelsPerQuarter) - anchor.anchorPx,
    );

    target.scrollLeft = nextScroll;
    lastProgrammaticScrollRef.current = target.scrollLeft;
    setScrollLeft(target.scrollLeft);
  }, [pixelsPerQuarter, ppq]);

  const visibleRange = useMemo(
    () => visibleTickRange(scrollLeft, viewportWidth, ppq, pixelsPerQuarter),
    [pixelsPerQuarter, ppq, scrollLeft, viewportWidth],
  );

  return {
    viewportRef,
    pixelsPerQuarter,
    contentTicks,
    scrollLeft,
    viewportWidth,
    visibleRange,
    canZoomIn: pixelsPerQuarter < MAX_ZOOM,
    canZoomOut: pixelsPerQuarter > MIN_ZOOM,
    zoomIn,
    zoomOut,
    resetZoom,
    scrollToStart,
  };
}
