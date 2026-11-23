// Controllable window.matchMedia stub for jsdom (which has none). Only the light-scheme query
// can match; tests flip it with setPrefersLight() and the "change" listeners fire.
const LIGHT_QUERY = "(prefers-color-scheme: light)";

type ChangeListener = (event: MediaQueryListEvent) => void;

let prefersLight = false;
const listeners = new Set<ChangeListener>();

function matchMedia(query: string): MediaQueryList {
  const list = {
    get matches() {
      return query === LIGHT_QUERY && prefersLight;
    },
    media: query,
    onchange: null,
    addEventListener(type: string, listener: unknown) {
      if (type === "change" && query === LIGHT_QUERY && typeof listener === "function") {
        listeners.add(listener as ChangeListener);
      }
    },
    removeEventListener(type: string, listener: unknown) {
      if (type === "change" && typeof listener === "function") {
        listeners.delete(listener as ChangeListener);
      }
    },
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  };
  return list as unknown as MediaQueryList;
}

export function installMatchMedia(): void {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: matchMedia,
  });
}

export function setPrefersLight(value: boolean): void {
  prefersLight = value;
  const event = { matches: value, media: LIGHT_QUERY } as unknown as MediaQueryListEvent;
  for (const listener of [...listeners]) listener(event);
}

export function matchMediaListenerCount(): number {
  return listeners.size;
}

export function resetMatchMedia(): void {
  prefersLight = false;
  listeners.clear();
}
