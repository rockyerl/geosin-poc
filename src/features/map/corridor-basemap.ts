// Self-hosted geographic bounds and vector landmass for the Combined Coastal–Hilly–Border Sector
// (Sebatik Bay – Northern Border Theater, WGS84 decimal degrees).
export interface CorridorBounds {
  minLon: number;
  maxLon: number;
  minLat: number;
  maxLat: number;
}

export const DEFAULT_VIEW_BOUNDS: CorridorBounds = {
  minLon: 117.68,
  maxLon: 117.94,
  minLat: 4.04,
  maxLat: 4.22,
};

export const VIEWBOX_WIDTH = 820;
export const VIEWBOX_HEIGHT = 680;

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

// Western & central landmass bounded on the east by Sebatik Bay / Celebes Sea coastal waters.
export const COASTLINE_LAND_RING: readonly (readonly [number, number])[] = [
  [117.68, 4.22],
  [117.872, 4.22],
  [117.868, 4.198],
  [117.882, 4.165],
  [117.896, 4.138],
  [117.892, 4.108],
  [117.878, 4.075],
  [117.855, 4.04],
  [117.68, 4.04],
];

// Hypsometric DEM elevation tint bands (Layer 2a: highland > 200 m & peak > 350 m).
export const DEM_HIGHLAND_RING: readonly (readonly [number, number])[] = [
  [117.68, 4.22],
  [117.822, 4.22],
  [117.812, 4.172],
  [117.785, 4.135],
  [117.732, 4.118],
  [117.68, 4.115],
];

export const DEM_PEAK_RING: readonly (readonly [number, number])[] = [
  [117.702, 4.162],
  [117.768, 4.16],
  [117.778, 4.192],
  [117.756, 4.212],
  [117.705, 4.208],
];
