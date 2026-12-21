import "@testing-library/jest-dom/vitest";

Object.defineProperty(window, "scrollTo", {
  writable: true,
  value: () => {},
});

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});

if (typeof HTMLCanvasElement !== "undefined") {
  HTMLCanvasElement.prototype.getContext = function () {
    return {
      fillRect: () => {},
      clearRect: () => {},
      getImageData: () => ({ data: [] }),
      putImageData: () => {},
      createImageData: () => [],
      setTransform: () => {},
      drawImage: () => {},
      save: () => {},
      fillText: () => {},
      restore: () => {},
      beginPath: () => {},
      moveTo: () => {},
      lineTo: () => {},
      closePath: () => {},
      stroke: () => {},
      translate: () => {},
      scale: () => {},
      rotate: () => {},
      arc: () => {},
      fill: () => {},
      roundRect: () => {},
      rect: () => {},
      clip: () => {},
      measureText: () => ({ width: 100 }),
      transform: () => {},
      resetTransform: () => {},
      ellipse: () => {},
      createLinearGradient: () => ({ addColorStop: () => {} }),
      createRadialGradient: () => ({ addColorStop: () => {} }),
      setLineDash: () => {},
    } as unknown as CanvasRenderingContext2D;
  } as any;

  HTMLCanvasElement.prototype.toDataURL = function () {
    return "data:image/png;base64,mockCanvasCompositePng";
  } as any;
}

// jsdom has no Path2D; the QR engine builds module/eye shapes with it.
// A no-op stand-in is enough because the canvas context above is mocked.
if (typeof globalThis.Path2D === "undefined") {
  class Path2DStub {
    constructor(_path?: string | Path2D) {}
    addPath() {}
    moveTo() {}
    lineTo() {}
    bezierCurveTo() {}
    quadraticCurveTo() {}
    arc() {}
    arcTo() {}
    ellipse() {}
    rect() {}
    roundRect() {}
    closePath() {}
  }
  globalThis.Path2D = Path2DStub as unknown as typeof Path2D;
}
