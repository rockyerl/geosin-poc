// Self-hosted geographic bounds and vector features for the Northern Coastal Corridor
// (Subang–Patimban, West Java, Indonesia — WGS84 decimal degrees).
export interface CorridorBounds {
  minLon: number;
  maxLon: number;
  minLat: number;
  maxLat: number;
}

export const DEFAULT_VIEW_BOUNDS: CorridorBounds = {
  minLon: 107.79,
  maxLon: 107.97,
  minLat: -6.32,
  maxLat: -6.2,
};

export const VIEWBOX_WIDTH = 780;
export const VIEWBOX_HEIGHT = 700;

export function projectPoint(
  lat: number,
  lon: number,
  bounds: CorridorBounds = DEFAULT_VIEW_BOUNDS,
): { x: number; y: number } {
  const x = ((lon - bounds.minLon) / (bounds.maxLon - bounds.minLon)) * VIEWBOX_WIDTH;
  const y = ((bounds.maxLat - lat) / (bounds.maxLat - bounds.minLat)) * VIEWBOX_HEIGHT;
  return { x, y };
}

export function unprojectPoint(
  x: number,
  y: number,
  bounds: CorridorBounds = DEFAULT_VIEW_BOUNDS,
): { lat: number; lon: number } {
  const lon = bounds.minLon + (x / VIEWBOX_WIDTH) * (bounds.maxLon - bounds.minLon);
  const lat = bounds.maxLat - (y / VIEWBOX_HEIGHT) * (bounds.maxLat - bounds.minLat);
  return { lat, lon };
}

export function polygonToSvgPoints(
  lonLatRing: readonly (readonly [number, number])[],
  bounds: CorridorBounds = DEFAULT_VIEW_BOUNDS,
): string {
  return lonLatRing
    .map(([lon, lat]) => {
      const { x, y } = projectPoint(lat, lon, bounds);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

// Simplified self-hosted OSM-derived coastline, river estuary, and arterial roads for the corridor.
export const COASTLINE_LAND_RING: readonly (readonly [number, number])[] = [
  [107.79, -6.238],
  [107.835, -6.234],
  [107.878, -6.241],
  [107.896, -6.237],
  [107.916, -6.239],
  [107.942, -6.249],
  [107.97, -6.254],
  [107.97, -6.32],
  [107.79, -6.32],
];

export const PANTURA_HIGHWAY: readonly (readonly [number, number])[] = [
  [107.79, -6.298],
  [107.835, -6.292],
  [107.862, -6.288],
  [107.905, -6.289],
  [107.948, -6.295],
  [107.97, -6.299],
];

export const PORT_ACCESS_CORRIDOR: readonly (readonly [number, number])[] = [
  [107.862, -6.288],
  [107.882, -6.271],
  [107.898, -6.256],
  [107.905, -6.245],
];

export const CIPUNAGARA_ESTUARY: readonly (readonly [number, number])[] = [
  [107.952, -6.32],
  [107.946, -6.292],
  [107.949, -6.27],
  [107.944, -6.25],
];
