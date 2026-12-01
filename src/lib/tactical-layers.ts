// Pure domain definitions and deterministic geospatial calculations for the 7-Layer Tactical GEOSINT COP.
// Lives in src/lib/ so both mock services and UI views can share types and math cleanly.

export type LayerGroupId = "L1" | "L2" | "L3" | "L4" | "L5" | "L6" | "L7";

export type SubLayerId =
  | "1a" // Citra Satelit Optik (VHR/Multispektral)
  | "1b" // Synthetic Aperture Radar (SAR)
  | "1c" // Foto Udara & UAV/Drone Ortofoto
  | "1d" // Thermal & Inframerah (SWIR/TIR)
  | "2a" // DEM / DTM / DSM Elevasi
  | "2b" // Kontur, Slope, Hillshade & Viewshed (LOS)
  | "2c" // Mobilitas & Penetrasi Medan (Cross-Country Mobility)
  | "3a" // Batas Administrasi, Maritim & Wilayah Operasi (AOR/AOI)
  | "3b" // Jaringan Transportasi (Jalan, Trail, Jembatan, Rel, Pelabuhan, Airstrip, DZ)
  | "3c" // Hidrografi (Sungai, Danau, Rawa, Fording Sites)
  | "3d" // Tutupan Bangunan & Pemukiman
  | "4a" // Objek Vital Nasional (Obvitnas: Migas, Listrik, Bendungan, Telko)
  | "4b" // Infrastruktur Logistik & Medis (Gudang, Depot BBM, RS, Medevac)
  | "4c" // Pusat Pemerintahan, Pos Pamtas & Instalasi Pertahanan
  | "5a" // Sinyal Telekomunikasi (BTS Cell ID/LAC/MCC/MNC, Azimuth, Checkpost GSM)
  | "5b" // Sistem Pelacakan Otomatis (AIS Kapal & ADS-B Penerbangan)
  | "5c" // Plotting Pasukan Kawan (BFT) & Lawan (Red Force + Rute Infiltrasi)
  | "6a" // Demografi, Sosiokultural & Relasi Antar-Klan
  | "6b" // Peta Konflik, Insiden Historis & Jalur Penyelundupan
  | "6c" // Persepsi Sosial, Pengungsi (IDP) & Zona Netral/Aman
  | "7a" // Meteorologi & Cuaca Taktis (Angin, Awan, Visibilitas, Curah Hujan)
  | "7b"; // Oseanografi & Morfologi Pantai Pendaratan (Pasang Surut, Gelombang, Arus)

export type ImagerySensorMode = "optical" | "sar" | "uav" | "thermal";

export type VehicleMobilityMode = "tracked" | "wheeled4x4" | "foot";

export type MobilityRating = "GO" | "SLOW_GO" | "NO_GO";

export type OperationalReadiness = "GO" | "MARGINAL" | "NO_GO";

export type IndonesiaTimezone = "UTC" | "WIB" | "WITA" | "WIT";

export interface LayerGroupSpec {
  id: LayerGroupId;
  subLayers: readonly SubLayerId[];
}

export const LAYER_GROUPS: readonly LayerGroupSpec[] = [
  { id: "L1", subLayers: ["1a", "1b", "1c", "1d"] },
  { id: "L2", subLayers: ["2a", "2b", "2c"] },
  { id: "L3", subLayers: ["3a", "3b", "3c", "3d"] },
  { id: "L4", subLayers: ["4a", "4b", "4c"] },
  { id: "L5", subLayers: ["5a", "5b", "5c"] },
  { id: "L6", subLayers: ["6a", "6b", "6c"] },
  { id: "L7", subLayers: ["7a", "7b"] },
];

export const ALL_SUB_LAYERS: readonly SubLayerId[] = LAYER_GROUPS.flatMap((g) => g.subLayers);

export const DEFAULT_ACTIVE_SUB_LAYERS: ReadonlySet<SubLayerId> = new Set<SubLayerId>([
  "1a",
  "1d",
  "2b",
  "2c",
  "3a",
  "3b",
  "3c",
  "4a",
  "4b",
  "4c",
  "5a",
  "5b",
  "5c",
  "6b",
  "6c",
  "7a",
  "7b",
]);

export type ObserverNameKey =
  | "map.terrain.opBukit412"
  | "map.terrain.opPunggungan"
  | "map.terrain.opMenaraPantai";

export interface ObserverPost {
  id: string;
  code: string;
  nameKey: ObserverNameKey;
  lat: number;
  lon: number;
  groundElevM: number;
  defaultTowerM: number;
}

export const OBSERVER_POSTS: readonly ObserverPost[] = [
  {
    id: "op-bukit-412",
    code: "OP-412",
    nameKey: "map.terrain.opBukit412",
    lat: 4.186,
    lon: 117.752,
    groundElevM: 412,
    defaultTowerM: 12,
  },
  {
    id: "op-punggungan-tengah",
    code: "OP-265",
    nameKey: "map.terrain.opPunggungan",
    lat: 4.148,
    lon: 117.808,
    groundElevM: 265,
    defaultTowerM: 15,
  },
  {
    id: "op-menara-pantai",
    code: "OP-048",
    nameKey: "map.terrain.opMenaraPantai",
    lat: 4.108,
    lon: 117.878,
    groundElevM: 48,
    defaultTowerM: 24,
  },
];

// Continuous synthetic DEM over the Combined Coastal–Hilly–Border Sector (4.04..4.22 N, 117.68..117.94 E).
// East of ~117.895 is coastal water (0 m); northwest rises to a 560 m forested border ridge with a secondary peak.
export function computeSpotElevationMeters(lat: number, lon: number): number {
  const coastLon = 117.905 - (lat - 4.04) * 0.18;
  if (lon >= coastLon) return 0;

  const inlandKm = (coastLon - lon) * 111;
  const baseRamp = Math.min(260, inlandKm * 12.5);

  // NW primary ridge (Peak ~4.185 N, 117.738 E)
  const dPeak1 = Math.hypot((lat - 4.185) * 111, (lon - 117.738) * 111);
  const peak1 = 340 * Math.exp(-(dPeak1 * dPeak1) / 38);

  // Central spur blocking northern dead-ground (4.162 N, 117.785 E)
  const dSpur = Math.hypot((lat - 4.162) * 111, (lon - 117.785) * 111);
  const spur = 215 * Math.exp(-(dSpur * dSpur) / 18);

  // River valley incision along ~4.135 N
  const dValley = Math.abs(lat - (4.155 - (lon - 117.7) * 0.22)) * 111;
  const valleyCut = 65 * Math.exp(-(dValley * dValley) / 4.5);

  return Math.max(2, Math.round(baseRamp + peak1 + spur - valleyCut));
}

export interface ViewshedRay {
  azimuthDeg: number;
  visibleDistKm: number;
  maxRangeKm: number;
  endLat: number;
  endLon: number;
  tipLat: number;
  tipLon: number;
  obstructed: boolean;
}

export interface ViewshedAnalysis {
  observer: ObserverPost;
  observerHeightM: number;
  rangeKm: number;
  coveragePct: number;
  rays: readonly ViewshedRay[];
}

export function computeViewshed(
  observer: ObserverPost,
  observerHeightM: number,
  rangeKm: number,
): ViewshedAnalysis {
  const safeRange = Math.max(2, Math.min(14, rangeKm));
  const eyeElevM = observer.groundElevM + Math.max(2, observerHeightM);
  const steps = 16;
  const rays: ViewshedRay[] = [];
  let visibleSamples = 0;
  let totalSamples = 0;

  for (let az = 0; az < 360; az += 10) {
    const rad = (az * Math.PI) / 180;
    const dLatPerKm = Math.cos(rad) / 110.57;
    const dLonPerKm = Math.sin(rad) / (111.32 * Math.cos((observer.lat * Math.PI) / 180));

    let maxSlopeAngle = -Infinity;
    let firstBlockedKm = safeRange;
    let obstructed = false;

    for (let s = 1; s <= steps; s++) {
      const distKm = (s / steps) * safeRange;
      const sampleLat = observer.lat + dLatPerKm * distKm;
      const sampleLon = observer.lon + dLonPerKm * distKm;
      const terrainM = computeSpotElevationMeters(sampleLat, sampleLon);
      const slope = (terrainM - eyeElevM) / (distKm * 1000);
      totalSamples++;
      if (slope >= maxSlopeAngle) {
        maxSlopeAngle = slope;
        visibleSamples++;
      } else if (!obstructed) {
        obstructed = true;
        firstBlockedKm = distKm;
      }
    }

    const visKm = obstructed ? Math.max(1.2, firstBlockedKm) : safeRange;
    rays.push({
      azimuthDeg: az,
      visibleDistKm: Number(visKm.toFixed(2)),
      maxRangeKm: safeRange,
      endLat: observer.lat + dLatPerKm * visKm,
      endLon: observer.lon + dLonPerKm * visKm,
      tipLat: observer.lat + dLatPerKm * safeRange,
      tipLon: observer.lon + dLonPerKm * safeRange,
      obstructed,
    });
  }

  const coveragePct = totalSamples > 0 ? Math.round((visibleSamples / totalSamples) * 100) : 100;
  return {
    observer,
    observerHeightM,
    rangeKm: safeRange,
    coveragePct,
    rays,
  };
}

export type MobilityZoneNameKey =
  | "map.ccm.zoneCoastalFirm"
  | "map.ccm.zoneValley"
  | "map.ccm.zoneMangrove"
  | "map.ccm.zoneSteepRidge";

export type MobilitySoilKey =
  | "map.ccm.soilAlluvialFirm"
  | "map.ccm.soilLaterite"
  | "map.ccm.soilPeatSoft"
  | "map.ccm.soilKarstSteep";

export interface MobilityZoneSummary {
  zoneId: string;
  nameKey: MobilityZoneNameKey;
  soilKey: MobilitySoilKey;
  rating: MobilityRating;
  slopeDeg: number;
  speedKmh: number;
}

const MOBILITY_BASE: readonly {
  zoneId: string;
  nameKey: MobilityZoneNameKey;
  soilKey: MobilitySoilKey;
  rating: MobilityRating;
  slopeDeg: number;
  speeds: Record<VehicleMobilityMode, number>;
}[] = [
  {
    zoneId: "ccm-coastal-firm",
    nameKey: "map.ccm.zoneCoastalFirm",
    soilKey: "map.ccm.soilAlluvialFirm",
    rating: "GO",
    slopeDeg: 4,
    speeds: { tracked: 38, wheeled4x4: 52, foot: 4.8 },
  },
  {
    zoneId: "ccm-plantation-valley",
    nameKey: "map.ccm.zoneValley",
    soilKey: "map.ccm.soilLaterite",
    rating: "SLOW_GO",
    slopeDeg: 16,
    speeds: { tracked: 21, wheeled4x4: 18, foot: 3.4 },
  },
  {
    zoneId: "ccm-mangrove-swamp",
    nameKey: "map.ccm.zoneMangrove",
    soilKey: "map.ccm.soilPeatSoft",
    rating: "NO_GO",
    slopeDeg: 2,
    speeds: { tracked: 0, wheeled4x4: 0, foot: 1.2 },
  },
  {
    zoneId: "ccm-steep-canopy",
    nameKey: "map.ccm.zoneSteepRidge",
    soilKey: "map.ccm.soilKarstSteep",
    rating: "NO_GO",
    slopeDeg: 36,
    speeds: { tracked: 0, wheeled4x4: 0, foot: 1.6 },
  },
];

export function computeMobilitySummaries(mode: VehicleMobilityMode): MobilityZoneSummary[] {
  return MOBILITY_BASE.map((z) => ({
    zoneId: z.zoneId,
    nameKey: z.nameKey,
    soilKey: z.soilKey,
    rating: z.rating,
    slopeDeg: z.slopeDeg,
    speedKmh: z.speeds[mode],
  }));
}

export const TIMEZONE_OFFSET_HOURS: Record<IndonesiaTimezone, number> = {
  UTC: 0,
  WIB: 7,
  WITA: 8,
  WIT: 9,
};

export interface MetocWindowSlot {
  offsetHour: number;
  displayLabel: string;
  windKt: number;
  windDirDeg: number;
  cloudPct: number;
  visibilityKm: number;
  rainMmHr: number;
  tempC: number;
  humidityPct: number;
  tideMeters: number;
  waveHsMeters: number;
  currentKt: number;
  uavReadiness: OperationalReadiness;
  landingReadiness: OperationalReadiness;
}

// Builds a deterministic 16-slot (3-hour step = 48 hours) tactical METOC forecast & tidal series.
export function buildMetocWindowSeries(timezone: IndonesiaTimezone): MetocWindowSlot[] {
  const tzOffset = TIMEZONE_OFFSET_HOURS[timezone];
  const slots: MetocWindowSlot[] = [];

  for (let i = 0; i < 16; i++) {
    const offsetHour = i * 3;
    const localHour = (offsetHour + tzOffset) % 24;
    const dayNum = Math.floor((offsetHour + tzOffset) / 24) + 1;
    const displayLabel = `H${dayNum} ${String(localHour).padStart(2, "0")}:00`;

    // Deterministic tropical diurnal + semi-diurnal tidal cycle
    const phase = (offsetHour / 12.4) * Math.PI * 2;
    const tideMeters = Number((1.65 + 1.05 * Math.sin(phase)).toFixed(2));
    const squall = offsetHour >= 18 && offsetHour <= 24;
    const preEventClear = offsetHour >= 30 && offsetHour <= 39;

    const windKt = squall ? 24 : preEventClear ? 9 : 13 + (i % 4) * 2;
    const windDirDeg = squall ? 245 : 115 + (i % 3) * 10;
    const rainMmHr = squall ? 14.5 : preEventClear ? 0 : i % 5 === 0 ? 2.4 : 0;
    const cloudPct = squall ? 92 : preEventClear ? 18 : 38 + (i % 4) * 11;
    const visibilityKm = squall ? 2.8 : preEventClear ? 14.0 : 9.5;
    const tempC = localHour >= 11 && localHour <= 16 ? 31 : 25;
    const humidityPct = squall ? 94 : 78;
    const waveHsMeters = Number((squall ? 1.95 : 0.55 + (windKt - 8) * 0.04).toFixed(2));
    const currentKt = Number((0.6 + Math.abs(Math.cos(phase)) * 1.1).toFixed(1));

    const uavReadiness: OperationalReadiness =
      windKt > 20 || visibilityKm < 4 || rainMmHr > 8
        ? "NO_GO"
        : windKt > 15 || cloudPct > 75
          ? "MARGINAL"
          : "GO";

    const landingReadiness: OperationalReadiness =
      waveHsMeters > 1.5 || currentKt > 1.6
        ? "NO_GO"
        : tideMeters >= 1.8 && waveHsMeters <= 0.9
          ? "GO"
          : "MARGINAL";

    slots.push({
      offsetHour,
      displayLabel,
      windKt,
      windDirDeg,
      cloudPct,
      visibilityKm,
      rainMmHr,
      tempC,
      humidityPct,
      tideMeters,
      waveHsMeters,
      currentKt,
      uavReadiness,
      landingReadiness,
    });
  }

  return slots;
}
