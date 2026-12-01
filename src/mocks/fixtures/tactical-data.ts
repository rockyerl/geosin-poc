import type { MobilityRating, SubLayerId } from "@/lib/tactical-layers";

export type CoordPair = readonly [number, number]; // [lon, lat]

export interface TacticalPointFeature {
  id: string;
  subLayer: SubLayerId;
  code: string;
  label: string;
  lat: number;
  lon: number;
  entityId?: string;
  symbol:
    | "thermal"
    | "bridge"
    | "airstrip"
    | "dz"
    | "fording"
    | "port"
    | "obvitnas"
    | "logistics"
    | "medevac"
    | "command"
    | "bts"
    | "gsm_cp"
    | "ais"
    | "adsb"
    | "bft"
    | "red"
    | "idp"
    | "wind"
    | "tide";
  headingDeg?: number;
  sectorRangeKm?: number;
  sectorSpreadDeg?: number;
  meta: Record<string, string>;
}

export interface TacticalLineFeature {
  id: string;
  subLayer: SubLayerId;
  label: string;
  style:
    | "intl_border"
    | "maritime_border"
    | "admin_border"
    | "road_arterial"
    | "trail"
    | "rail"
    | "river"
    | "pipeline"
    | "powerline"
    | "infiltration_route"
    | "smuggling_route"
    | "ais_track"
    | "adsb_track"
    | "ocean_current"
    | "uav_route";
  points: readonly CoordPair[];
  meta: Record<string, string>;
}

export interface TacticalPolygonFeature {
  id: string;
  subLayer: SubLayerId;
  label: string;
  kind:
    | "aor"
    | "settlement"
    | "swamp"
    | "ccm_go"
    | "ccm_slow"
    | "ccm_nogo"
    | "steep_slope"
    | "clan_zone"
    | "sympathizer_zone"
    | "safe_zone"
    | "rain_cell"
    | "landing_beach";
  mobilityRating?: MobilityRating;
  ring: readonly CoordPair[];
  meta: Record<string, string>;
}

export interface ContourLine {
  elevationM: number;
  points: readonly CoordPair[];
}

export const CONTOUR_LINES: readonly ContourLine[] = [
  {
    elevationM: 100,
    points: [
      [117.69, 4.095],
      [117.755, 4.105],
      [117.815, 4.128],
      [117.848, 4.165],
      [117.855, 4.21],
    ],
  },
  {
    elevationM: 250,
    points: [
      [117.69, 4.138],
      [117.742, 4.142],
      [117.792, 4.158],
      [117.812, 4.195],
      [117.805, 4.215],
    ],
  },
  {
    elevationM: 400,
    points: [
      [117.708, 4.168],
      [117.748, 4.165],
      [117.772, 4.184],
      [117.758, 4.206],
      [117.716, 4.202],
      [117.708, 4.168],
    ],
  },
];

export const TACTICAL_POLYGONS: readonly TacticalPolygonFeature[] = [
  // 2b: Steep slope (>30 deg)
  {
    id: "poly-slope-north",
    subLayer: "2b",
    label: "Slope > 32° Bukit 412",
    kind: "steep_slope",
    ring: [
      [117.712, 4.17],
      [117.768, 4.168],
      [117.774, 4.198],
      [117.716, 4.202],
      [117.712, 4.17],
    ],
    meta: { slope_deg: "32–41°", aspect: "SE (135°)", source_dem: "InSAR + LiDAR 5m" },
  },
  // 2c: Cross-Country Mobility (GO / SLOW_GO / NO_GO)
  {
    id: "poly-ccm-go",
    subLayer: "2c",
    label: "CCM GO — Sabuk Aluvial Timur",
    kind: "ccm_go",
    mobilityRating: "GO",
    ring: [
      [117.825, 4.065],
      [117.892, 4.072],
      [117.882, 4.132],
      [117.822, 4.124],
      [117.825, 4.065],
    ],
    meta: {
      ccm_status: "GO",
      land_cover: "Padang terbuka & kebun jarang",
      soil_cone_index: "CI 165 (Keras)",
    },
  },
  {
    id: "poly-ccm-slow",
    subLayer: "2c",
    label: "CCM SLOW-GO — Lembah Laterit Tengah",
    kind: "ccm_slow",
    mobilityRating: "SLOW_GO",
    ring: [
      [117.748, 4.105],
      [117.822, 4.112],
      [117.818, 4.158],
      [117.744, 4.152],
      [117.748, 4.105],
    ],
    meta: {
      ccm_status: "SLOW-GO",
      land_cover: "Kebun campuran & belukar",
      soil_cone_index: "CI 92 (Sedang)",
    },
  },
  {
    id: "poly-ccm-nogo",
    subLayer: "2c",
    label: "CCM NO-GO — Rawa Bakau & Lereng Curam",
    kind: "ccm_nogo",
    mobilityRating: "NO_GO",
    ring: [
      [117.855, 4.134],
      [117.898, 4.136],
      [117.892, 4.166],
      [117.852, 4.162],
      [117.855, 4.134],
    ],
    meta: {
      ccm_status: "NO-GO",
      land_cover: "Hutan bakau pasang surut",
      soil_cone_index: "CI 28 (Lunak)",
    },
  },
  // 3a: AOR Sector Delineation
  {
    id: "poly-aor-alpha",
    subLayer: "3a",
    label: "AOR Komando Sektor Gabungan Sebatik",
    kind: "aor",
    ring: [
      [117.7, 4.06],
      [117.925, 4.06],
      [117.925, 4.198],
      [117.7, 4.198],
      [117.7, 4.06],
    ],
    meta: {
      delineation: "AOR-SEKTOR-UTARA",
      echelon: "Satgas Gabungan",
      jurisdiction: "Darat & Laut 12 NM",
    },
  },
  // 3c: Swamp / Mangrove Hydrography
  {
    id: "poly-hydro-swamp",
    subLayer: "3c",
    label: "Rawa Pasang Surut Muara Nyamuk",
    kind: "swamp",
    ring: [
      [117.858, 4.136],
      [117.896, 4.138],
      [117.891, 4.158],
      [117.856, 4.155],
      [117.858, 4.136],
    ],
    meta: { hydro_type: "Rawa bakau", depth_high_tide: "1.8 m", passability: "Perahu karet saja" },
  },
  // 3d: Settlement & Urban Building Footprints
  {
    id: "poly-urban-1",
    subLayer: "3d",
    label: "Blok Pemukiman Utama Sungai Nyamuk",
    kind: "settlement",
    ring: [
      [117.832, 4.088],
      [117.868, 4.09],
      [117.866, 4.112],
      [117.83, 4.11],
      [117.832, 4.088],
    ],
    meta: {
      footprint_count: "1,420 bangunan",
      density: "Kawasan pesisir utama",
      public_facilities: "Pasar, Puskesmas, Sekolah",
    },
  },
  {
    id: "poly-urban-2",
    subLayer: "3d",
    label: "Pemukiman Pedalaman Desa Aji Kuning",
    kind: "settlement",
    ring: [
      [117.768, 4.162],
      [117.795, 4.164],
      [117.793, 4.18],
      [117.766, 4.178],
      [117.768, 4.162],
    ],
    meta: {
      footprint_count: "380 bangunan",
      density: "Menengah perbatasan",
      public_facilities: "Balai Adat, Pos Kesehatan",
    },
  },
  // 6a: Demographic & Clan Zone
  {
    id: "poly-clan-1",
    subLayer: "6a",
    label: "Wilayah Adat Tidung–Suluk Pesisir",
    kind: "clan_zone",
    ring: [
      [117.812, 4.072],
      [117.888, 4.076],
      [117.882, 4.148],
      [117.808, 4.142],
      [117.812, 4.072],
    ],
    meta: {
      ethno_linguistic: "Tidung / Suluk / Bugis",
      clan_relation: "Kekerabatan lintas selat",
      local_stance: "Kooperatif",
    },
  },
  // 6c: Sympathizer Pocket & Safe Humanitarian Zone
  {
    id: "poly-symp-west",
    subLayer: "6c",
    label: "Area Simpatisan Jalur Hutan Barat",
    kind: "sympathizer_zone",
    ring: [
      [117.708, 4.148],
      [117.752, 4.15],
      [117.748, 4.176],
      [117.705, 4.172],
      [117.708, 4.148],
    ],
    meta: {
      perception_index: "Waspada dukungan logistik",
      population_est: "~420 jiwa",
      verification: "Multi-sumber HUMINT/OSINT",
    },
  },
  {
    id: "poly-safe-zone",
    subLayer: "6c",
    label: "Zona Netral & Evakuasi Kemanusiaan S-1",
    kind: "safe_zone",
    ring: [
      [117.805, 4.078],
      [117.835, 4.08],
      [117.833, 4.104],
      [117.803, 4.102],
      [117.805, 4.078],
    ],
    meta: {
      status: "Zona Netral / Tanpa Senjata",
      shelter_capacity: "1,200 jiwa",
      water_medical: "Aktif",
    },
  },
  // 7a: Tactical Weather Rain / Low-Visibility Cell
  {
    id: "poly-metoc-rain",
    subLayer: "7a",
    label: "Sel Awan Konvektif & Hujan Lebat Barat Laut",
    kind: "rain_cell",
    ring: [
      [117.692, 4.165],
      [117.755, 4.172],
      [117.748, 4.212],
      [117.688, 4.208],
      [117.692, 4.165],
    ],
    meta: {
      cloud_cover: "88% CB/Stratus",
      rain_rate: "12.4 mm/jam",
      visibility: "3.1 km (Batas UAV)",
    },
  },
  // 7b: Amphibious Landing Beach Morphology
  {
    id: "poly-beach-landing",
    subLayer: "7b",
    label: "Pantai Pendaratan Amfibi Sektor Hijau-1",
    kind: "landing_beach",
    ring: [
      [117.882, 4.092],
      [117.898, 4.094],
      [117.893, 4.126],
      [117.878, 4.124],
      [117.882, 4.092],
    ],
    meta: {
      gradient: "1:45 pasir padat",
      surf_hs: "0.65 m",
      lcvp_window: "LAYAK saat pasang >= 1.8 m",
    },
  },
];

export const TACTICAL_LINES: readonly TacticalLineFeature[] = [
  // 1c: UAV Tactical Recon Route
  {
    id: "line-uav-route",
    subLayer: "1c",
    label: "Rute Ortofoto UAV Taktis Sortie-04",
    style: "uav_route",
    points: [
      [117.792, 4.084],
      [117.762, 4.178],
      [117.838, 4.142],
      [117.888, 4.112],
    ],
    meta: { gsd: "4.5 cm/px", sensor: "EO/IR Gimbal + Ortofoto", altitude_agl: "450 m" },
  },
  // 3a: International Land & Maritime Borders + District Line
  {
    id: "line-border-land",
    subLayer: "3a",
    label: "Tapal Batas Negara Darat (Patok 4°10' LU)",
    style: "intl_border",
    points: [
      [117.68, 4.198],
      [117.868, 4.198],
    ],
    meta: {
      boundary_type: "Batas Negara Darat",
      pillars: "Patok Timur 1–14",
      treaty_status: "Demarkasi Bersama",
    },
  },
  {
    id: "line-border-maritime",
    subLayer: "3a",
    label: "Garis Batas Maritim Teritorial",
    style: "maritime_border",
    points: [
      [117.868, 4.198],
      [117.912, 4.188],
      [117.938, 4.172],
    ],
    meta: {
      boundary_type: "Batas Laut Teritorial",
      datum: "WGS84 Nautika",
      patrol_sector: "Alur Timur",
    },
  },
  {
    id: "line-border-admin",
    subLayer: "3a",
    label: "Batas Distrik Sebatik Tengah – Utara",
    style: "admin_border",
    points: [
      [117.685, 4.132],
      [117.785, 4.135],
      [117.886, 4.128],
    ],
    meta: { boundary_type: "Batas Kecamatan/Distrik", admin_level: "Tingkat III" },
  },
  // 3b: Arterial Road, Forest Trail & Logistics Rail Spur
  {
    id: "line-road-main",
    subLayer: "3b",
    label: "Jalan Lingkar Sabuk Pesisir (Aspal Kelas II)",
    style: "road_arterial",
    points: [
      [117.755, 4.068],
      [117.835, 4.095],
      [117.882, 4.115],
      [117.852, 4.172],
      [117.778, 4.182],
    ],
    meta: { surface: "Aspal 7 m", max_axle_load: "25 Ton", all_weather: "Ya" },
  },
  {
    id: "line-trail-forest",
    subLayer: "3b",
    label: "Jalur Tanah / Setapak Hutan Bukit Barat",
    style: "trail",
    points: [
      [117.718, 4.125],
      [117.748, 4.154],
      [117.762, 4.178],
      [117.778, 4.182],
    ],
    meta: {
      surface: "Tanah laterit 2.2 m",
      passability: "Roda dua / jalan kaki",
      wet_risk: "Licin saat hujan > 10 mm",
    },
  },
  {
    id: "line-rail-port",
    subLayer: "3b",
    label: "Rel Lori Logistik Pelabuhan – Gudang",
    style: "rail",
    points: [
      [117.845, 4.095],
      [117.872, 4.104],
      [117.892, 4.11],
    ],
    meta: { gauge: "1,067 mm logistik", status: "Aktif terbatas" },
  },
  // 3c: Major River with Width, Depth & Seasonal Discharge
  {
    id: "line-river-nyamuk",
    subLayer: "3c",
    label: "Aliran Sungai Nyamuk",
    style: "river",
    points: [
      [117.705, 4.162],
      [117.768, 4.15],
      [117.838, 4.142],
      [117.892, 4.145],
    ],
    meta: {
      width_m: "28–45 m",
      depth_m: "1.4 m (kemarau) / 3.2 m (hujan)",
      discharge_m3s: "42 m³/dtk",
    },
  },
  // 4a: Oil/Gas Pipeline & High-Voltage Power Transmission
  {
    id: "line-obvit-pipe",
    subLayer: "4a",
    label: "Jaringan Pipa Distribusi BBM Pesisir",
    style: "pipeline",
    points: [
      [117.888, 4.112],
      [117.845, 4.095],
      [117.812, 4.134],
    ],
    meta: { obvit_class: "Obvitnas Energi", diameter_in: "16 inci baja", pressure_bar: "48 bar" },
  },
  {
    id: "line-obvit-grid",
    subLayer: "4a",
    label: "Saluran Transmisi Listrik 150 kV",
    style: "powerline",
    points: [
      [117.812, 4.134],
      [117.838, 4.102],
      [117.778, 4.182],
    ],
    meta: {
      obvit_class: "Obvitnas Ketenagalistrikan",
      voltage: "150 kV",
      redundancy: "Jalur tunggal",
    },
  },
  // 5b: AIS Maritime & ADS-B Air Tracks
  {
    id: "line-ais-track-1",
    subLayer: "5b",
    label: "Trek AIS MMSI 525019440",
    style: "ais_track",
    points: [
      [117.932, 4.078],
      [117.918, 4.106],
      [117.905, 4.132],
    ],
    meta: { mmsi: "525019440", speed_kt: "11.4 kt", ais_anomaly: "Perlambatan dekat muara" },
  },
  {
    id: "line-adsb-track-1",
    subLayer: "5b",
    label: "Trek ADS-B ICAO 8A04F2",
    style: "adsb_track",
    points: [
      [117.865, 4.055],
      [117.895, 4.118],
      [117.922, 4.175],
    ],
    meta: {
      icao_hex: "8A04F2",
      flight_level: "FL065",
      mission_profile: "Patroli Pengamatan Udara",
    },
  },
  // 5c: Red Force Infiltration / Escape Corridor
  {
    id: "line-red-infil",
    subLayer: "5c",
    label: "Rute Infiltrasi / Pelarian Lintas Punggungan",
    style: "infiltration_route",
    points: [
      [117.742, 4.204],
      [117.762, 4.178],
      [117.796, 4.152],
      [117.882, 4.115],
    ],
    meta: { force_side: "red", concealment: "Kanopi primer 85%", travel_time_foot: "4.5 jam" },
  },
  // 6b: Clandestine Logistics / Smuggling Corridor
  {
    id: "line-smuggling-1",
    subLayer: "6b",
    label: "Jalur Penyelundupan Logistik Muara – Perbatasan",
    style: "smuggling_route",
    points: [
      [117.905, 4.132],
      [117.868, 4.146],
      [117.818, 4.175],
      [117.798, 4.202],
    ],
    meta: {
      contraband_type: "BBM ilegal & perbekalan taktis",
      transit_mode: "Speedboat malam -> pikul darat",
    },
  },
  // 7b: Coastal Ocean Current Vector
  {
    id: "line-metoc-current",
    subLayer: "7b",
    label: "Arus Pantai Utara–Selatan (1.3 kt)",
    style: "ocean_current",
    points: [
      [117.916, 4.165],
      [117.908, 4.122],
      [117.902, 4.082],
    ],
    meta: {
      current_speed: "1.3 knot",
      direction: "SSW (195°)",
      drift_note: "Koreksi kemudi sekoci +8°",
    },
  },
];

export const TACTICAL_POINTS: readonly TacticalPointFeature[] = [
  // 1d: Thermal / SWIR-TIR Hotspots
  {
    id: "pt-tir-camp",
    subLayer: "1d",
    code: "TIR-01",
    label: "Anomali Panas Kamp Tersembunyi Bukit 412",
    lat: 4.178,
    lon: 117.762,
    entityId: "ent-event-2",
    symbol: "thermal",
    meta: {
      temp_delta_c: "+14.2 °C di atas latar hutan",
      sensor: "SWIR/TIR Malam",
      target_type: "Tenda & generator",
    },
  },
  {
    id: "pt-tir-convoy",
    subLayer: "1d",
    code: "TIR-02",
    label: "Jejak Panas Mesin Kendaraan Jalur Tengah",
    lat: 4.149,
    lon: 117.798,
    symbol: "thermal",
    meta: { temp_delta_c: "+21.0 °C", sensor: "UAV FLIR", target_type: "2x Kendaraan aktif" },
  },
  // 3b: Bridge, Port, Airstrip & Drop Zone
  {
    id: "pt-bridge-nyamuk",
    subLayer: "3b",
    code: "BRG-25T",
    label: "Jembatan Taktis Sungai Nyamuk (MLC 25T)",
    lat: 4.142,
    lon: 117.838,
    entityId: "ent-loc-bridge",
    symbol: "bridge",
    meta: { load_class: "MLC 25 Ton", span_m: "36 m rangka baja", clearance_w: "6.2 m" },
  },
  {
    id: "pt-port-east",
    subLayer: "3b",
    code: "PRT-01",
    label: "Pelabuhan & Dermaga Taktis Pantai Timur",
    lat: 4.108,
    lon: 117.892,
    symbol: "port",
    meta: { draft_m: "6.5 m LWS", berth_length: "140 m", crane_cap: "30 Ton" },
  },
  {
    id: "pt-airstrip-1",
    subLayer: "3b",
    code: "airstrip-N1",
    label: "Airstrip Perintis Nunukan-Utara (1,150 m)",
    lat: 4.084,
    lon: 117.792,
    entityId: "ent-loc-airstrip",
    symbol: "airstrip",
    meta: {
      runway: "07/25 · 1,150 x 23 m",
      surface: "Aspal keras",
      aircraft_suitability: "CN-235 / C-212 / Male UAV",
    },
  },
  {
    id: "pt-dz-bravo",
    subLayer: "3b",
    code: "DZ-BRAVO",
    label: "Drop Zone (DZ) Bravo Lembah Terbuka",
    lat: 4.118,
    lon: 117.768,
    symbol: "dz",
    meta: {
      dimensions_m: "600 x 450 m",
      obstacle_clearance: "Bebas tiang/pohon tinggi",
      max_wind_drop: "13 knot",
    },
  },
  // 3c: Wet Fording Site
  {
    id: "pt-fording-1",
    subLayer: "3c",
    code: "FRD-01",
    label: "Titik Penyeberangan Basah (Fording) Hulu",
    lat: 4.152,
    lon: 117.782,
    symbol: "fording",
    meta: {
      depth_dry_m: "0.75 m",
      bank_slope: "12° kerikil keras",
      vehicle_limit: "Taktis 4x4 & Roda Rantai",
    },
  },
  // 4a: Obvitnas
  {
    id: "pt-obvit-bbm",
    subLayer: "4a",
    code: "OBV-BBM",
    label: "Terminal BBM & Stasiun Pompa Migas",
    lat: 4.112,
    lon: 117.888,
    entityId: "ent-loc-obvit-bbm",
    symbol: "obvitnas",
    meta: {
      obvit_sector: "Energi & Migas",
      storage_kl: "18,000 KL",
      protection_tier: "Prioritas I",
    },
  },
  {
    id: "pt-obvit-gardu",
    subLayer: "4a",
    code: "OBV-GI",
    label: "Gardu Induk 150 kV & Bendungan Air Baku",
    lat: 4.134,
    lon: 117.812,
    entityId: "ent-loc-obvit-gardu",
    symbol: "obvitnas",
    meta: {
      obvit_sector: "Listrik & Sumber Daya Air",
      capacity_mw: "45 MW",
      dam_volume: "3.2 Juta m³",
    },
  },
  // 4b: Logistics & Medical / Medevac
  {
    id: "pt-log-depot",
    subLayer: "4b",
    code: "LOG-01",
    label: "Gudang Perbekalan & Depot BBM Taktis",
    lat: 4.095,
    lon: 117.845,
    entityId: "ent-loc-medevac",
    symbol: "logistics",
    meta: { supply_days: "14 hari operasi", fuel_jp8_diesel: "240,000 L", cold_chain: "Aktif" },
  },
  {
    id: "pt-medevac-hlz",
    subLayer: "4b",
    code: "MED-HLZ",
    label: "RS Rujukan Lapangan & Medevac HLZ-1",
    lat: 4.091,
    lon: 117.826,
    entityId: "ent-loc-medevac",
    symbol: "medevac",
    meta: {
      trauma_role: "Role 2 Bedah Lapangan",
      helipad: "Bell-412 / H225M Siang-Malam",
      golden_hour_radius: "45 km",
    },
  },
  // 4c: Command, Government & Pos Pamtas
  {
    id: "pt-cmd-pamtas",
    subLayer: "4c",
    code: "PAMTAS-01",
    label: "Pos Pamtas Bukit Keramat & Komando Sektor",
    lat: 4.182,
    lon: 117.778,
    entityId: "ent-loc-pamtas",
    symbol: "command",
    meta: {
      unit_type: "Pos Pengamanan Perbatasan",
      comms: "VHF/HF + Satcom Offline",
      watchtower: "18 m",
    },
  },
  {
    id: "pt-cmd-gov",
    subLayer: "4c",
    code: "GOV-01",
    label: "Kantor Otoritas Distrik & Posko Terpadu",
    lat: 4.098,
    lon: 117.856,
    symbol: "command",
    meta: {
      authority: "Pemerintahan Kecamatan & Koordinasi Sipil",
      backup_power: "Genset 250 kVA",
    },
  },
  // 5a: Telecom SIGINT (BTS Azimuth & GSM Checkpost)
  {
    id: "pt-bts-east",
    subLayer: "5a",
    code: "BTS-881",
    label: "BTS 510-10 LAC 402 CID 881 (Azimuth 65°)",
    lat: 4.118,
    lon: 117.866,
    entityId: "ent-sig-bts-01",
    symbol: "bts",
    headingDeg: 65,
    sectorRangeKm: 4.8,
    sectorSpreadDeg: 110,
    meta: {
      mcc: "510",
      mnc: "10",
      lac: "402",
      cell_id: "881",
      azimuth: "65° / 185° / 305°",
      band: "LTE 1800 / GSM 900",
    },
  },
  {
    id: "pt-bts-north",
    subLayer: "5a",
    code: "BTS-419",
    label: "BTS 510-11 LAC 405 CID 419 (Azimuth 330°)",
    lat: 4.168,
    lon: 117.804,
    symbol: "bts",
    headingDeg: 330,
    sectorRangeKm: 4.2,
    sectorSpreadDeg: 100,
    meta: {
      mcc: "510",
      mnc: "11",
      lac: "405",
      cell_id: "419",
      azimuth: "330° lintas batas",
      band: "GSM 900",
    },
  },
  {
    id: "pt-gsm-cp1",
    subLayer: "5a",
    code: "GSM-CP1",
    label: "Checkpost GSM Pos Pantau Lintas Utara",
    lat: 4.176,
    lon: 117.792,
    entityId: "ent-sig-gsm-cp1",
    symbol: "gsm_cp",
    meta: {
      sensor_role: "Passive GSM Checkpost",
      burst_detections: "14 sinyal terenkripsi (20:00–22:00)",
      alert: "Sinkron dengan AIS muara",
    },
  },
  // 5b: AIS & ADS-B Live Positions
  {
    id: "pt-ais-1",
    subLayer: "5b",
    code: "AIS-440",
    label: "MV Karang Jaya (MMSI 525019440)",
    lat: 4.132,
    lon: 117.905,
    entityId: "ent-trk-ais-01",
    symbol: "ais",
    headingDeg: 318,
    meta: { mmsi: "525019440", sog_cog: "11.4 kt / 318°", status: "Holding di luar alur resmi" },
  },
  {
    id: "pt-adsb-1",
    subLayer: "5b",
    code: "ADSB-4F2",
    label: "Intai Maritim (ICAO 8A04F2 · 6,500 ft)",
    lat: 4.175,
    lon: 117.922,
    entityId: "ent-trk-adsb-01",
    symbol: "adsb",
    headingDeg: 22,
    meta: { icao_hex: "8A04F2", alt_speed: "6,500 ft · 165 kt", squawk: "4421" },
  },
  // 5c: Blue Force Tracking (BFT) & Red Force Plotting
  {
    id: "pt-bft-alpha",
    subLayer: "5c",
    code: "BFT-A1",
    label: "Satgas Patroli BFT Alpha-1",
    lat: 4.156,
    lon: 117.824,
    entityId: "ent-force-bft-1",
    symbol: "bft",
    headingDeg: 310,
    meta: {
      force_side: "Kawan (Blue Force)",
      echelon: "1 Peleton Mekanis Ringan",
      comms_bft: "Update tiap 30 dtk",
    },
  },
  {
    id: "pt-bft-amphib",
    subLayer: "5c",
    code: "BFT-M2",
    label: "Unsur Pendarat BFT Marinir-2",
    lat: 4.104,
    lon: 117.916,
    entityId: "ent-force-bft-2",
    symbol: "bft",
    headingDeg: 275,
    meta: {
      force_side: "Kawan (Blue Force)",
      echelon: "1 Kompi Pendarat",
      objective: "Pantai Hijau-1",
    },
  },
  {
    id: "pt-red-cell-1",
    subLayer: "5c",
    code: "RED-U1",
    label: "Indikasi Kelompok Lawan Bukit Utara",
    lat: 4.174,
    lon: 117.758,
    entityId: "ent-force-red-1",
    symbol: "red",
    headingDeg: 135,
    meta: {
      force_side: "Lawan (Red Force)",
      est_strength: "12–18 personel bersenjata ringan",
      escape_vector: "Ke utara Patok 7",
    },
  },
  // 6c: IDP Camp Concentration
  {
    id: "pt-idp-camp",
    subLayer: "6c",
    code: "IDP-01",
    label: "Titik Konsentrasi Pengungsi (IDP) Sei Pancang",
    lat: 4.092,
    lon: 117.818,
    entityId: "ent-hum-idp-01",
    symbol: "idp",
    meta: {
      displaced_count: "145 KK / 530 jiwa",
      shelter_state: "Terlindung di Zona Netral S-1",
      medical_need: "Air bersih & klinik anak",
    },
  },
  // 7a & 7b: Weather Station & Tide Gauge
  {
    id: "pt-metoc-wind",
    subLayer: "7a",
    code: "WX-01",
    label: "AWS Cuaca Taktis: Angin 115° / 11 kt · Vis 12 km",
    lat: 4.076,
    lon: 117.848,
    symbol: "wind",
    headingDeg: 115,
    meta: {
      wind: "ESE (115°) 11 kt",
      temp_rh: "29 °C / RH 79%",
      ceiling_vis: "Ceiling 1,800 m · Vis 12 km",
    },
  },
  {
    id: "pt-metoc-tide",
    subLayer: "7b",
    code: "TIDE-01",
    label: "Stasiun Pasut: Pasang +2.3 m · Hs 0.65 m",
    lat: 4.112,
    lon: 117.906,
    symbol: "tide",
    meta: {
      tide_stage: "Pasang naik (+2.3 m)",
      wave_hs: "0.65 m periode 6 dtk",
      beach_status: "HIJAU — Layak Pendaratan",
    },
  },
];
