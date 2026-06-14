import { createContext, useContext } from "react";

export type CanvasViewportState = {
  zoom: number;
  viewportHeight: number;
};

const defaultState: CanvasViewportState = {
  zoom: 1,
  viewportHeight: 0,
};

const CanvasViewportContext = createContext<CanvasViewportState>(defaultState);

export function CanvasZoomProvider({
  zoom,
  viewportHeight = 0,
  children,
}: {
  zoom: number;
  viewportHeight?: number;
  children: React.ReactNode;
}) {
  return (
    <CanvasViewportContext.Provider value={{ zoom, viewportHeight }}>
      {children}
    </CanvasViewportContext.Provider>
  );
}

export function useCanvasViewport(): CanvasViewportState {
  return useContext(CanvasViewportContext);
}

export function useCanvasZoom(): number {
  return useContext(CanvasViewportContext).zoom;
}
