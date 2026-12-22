import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { RefObject, UIEvent } from "react";

import { centerScrollTopForPitch } from "../utils/midi-roll-geometry";

const ZOOM_MIN = 32;
const ZOOM_MAX = 1024;
const ZOOM_STEP = 1.25;
const INITIAL_ZOOM = 192;

export interface MidiRollViewport {
  readonly gridRef: RefObject<HTMLDivElement | null>;
  readonly zoom: number;
  readonly scrollLeft: number;
  readonly scrollTop: number;
  readonly contentWidth: number;
  readonly canZoomIn: boolean;
  readonly canZoomOut: boolean;
  readonly onGridScroll: (event: UIEvent<HTMLDivElement>) => void;
  readonly fitToWidth: () => void;
  readonly zoomIn: () => void;
  readonly zoomOut: () => void;
}

interface UseMidiRollViewportOptions {
  readonly clipId: string;
  readonly lengthTicks: number;
  readonly ppq: number;
  readonly centerPitch: number;
}

function clampZoom(value: number): number {
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, value));
}

function fitZoom(available: number, lengthTicks: number, ppq: number): number {
  const quarters = Math.max(0.25, lengthTicks / Math.max(1, ppq));

  return Math.min(480, Math.max(ZOOM_MIN, available / quarters));
}

export function useMidiRollViewport({
  clipId,
  lengthTicks,
  ppq,
  centerPitch,
}: UseMidiRollViewportOptions): MidiRollViewport {
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [zoom, setZoom] = useState(INITIAL_ZOOM);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [scrollTop, setScrollTop] = useState(0);
  const geometryRef = useRef({ lengthTicks, ppq, centerPitch });

  geometryRef.current = { lengthTicks, ppq, centerPitch };

  useLayoutEffect(() => {
    const element = gridRef.current;

    if (element === null) return;

    const geometry = geometryRef.current;
    const available = Math.max(200, element.clientWidth - 8);
    const next = fitZoom(available, geometry.lengthTicks, geometry.ppq);
    const top = centerScrollTopForPitch(
      geometry.centerPitch,
      element.clientHeight || 180,
    );

    setZoom(next);
    element.scrollLeft = 0;
    element.scrollTop = top;
    setScrollLeft(0);
    setScrollTop(top);
  }, [clipId]);

  const onGridScroll = useCallback((event: UIEvent<HTMLDivElement>): void => {
    setScrollLeft(event.currentTarget.scrollLeft);
    setScrollTop(event.currentTarget.scrollTop);
  }, []);

  const fitToWidth = useCallback((): void => {
    const element = gridRef.current;

    if (element === null) return;

    const geometry = geometryRef.current;
    const available = Math.max(200, element.clientWidth - 8);

    setZoom(fitZoom(available, geometry.lengthTicks, geometry.ppq));
    element.scrollLeft = 0;
    setScrollLeft(0);
  }, []);

  const zoomIn = useCallback((): void => {
    setZoom((current) => clampZoom(current * ZOOM_STEP));
  }, []);

  const zoomOut = useCallback((): void => {
    setZoom((current) => clampZoom(current / ZOOM_STEP));
  }, []);

  const safePpq = Math.max(1, ppq);
  const contentWidth = Math.max(1, (lengthTicks / safePpq) * zoom);

  return {
    gridRef,
    zoom,
    scrollLeft,
    scrollTop,
    contentWidth,
    canZoomIn: zoom < ZOOM_MAX,
    canZoomOut: zoom > ZOOM_MIN,
    onGridScroll,
    fitToWidth,
    zoomIn,
    zoomOut,
  };
}
