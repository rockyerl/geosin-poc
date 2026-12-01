import { create } from "@bufbuild/protobuf";
import { timestampFromDate } from "@bufbuild/protobuf/wkt";
import { type AuditRecord, AuditRecordSchema } from "@/gen/geosint/audit/v1/audit_pb";
import {
  type Case,
  CaseMemberSchema,
  CaseRole,
  CaseSchema,
  CaseState,
  type Note,
  NoteSchema,
  type PinnedEntity,
  PinnedEntitySchema,
} from "@/gen/geosint/cases/v1/cases_pb";
import {
  ConfidenceMethod,
  ConfidenceSchema,
  GeoPointSchema,
  ObjectRefSchema,
  SignalKind,
  SignalSchema,
  SourceRefSchema,
  Zone,
} from "@/gen/geosint/common/v1/common_pb";
import {
  type Entity,
  EntitySchema,
  EntityType,
  type Relationship,
  RelationshipSchema,
  RelationshipType,
} from "@/gen/geosint/entity/v1/entity_pb";
import { type GeoEvent, GeoEventSchema } from "@/gen/geosint/geo/v1/geo_pb";
import {
  RecordType,
  SourceMode,
  type SourceModeEntry,
  SourceModeEntrySchema,
} from "@/gen/geosint/records/v1/records_pb";
import {
  type TimelineEvent,
  TimelineEventKind,
  TimelineEventSchema,
} from "@/gen/geosint/timeline/v1/timeline_pb";

export interface FixtureDb {
  cases: Case[];
  entities: Entity[];
  relationships: Relationship[];
  pins: Map<string, PinnedEntity[]>;
  notes: Map<string, Note[]>;
  auditRecords: AuditRecord[];
  geoEvents: GeoEvent[];
  timelineEvents: TimelineEvent[];
  sourceModes: SourceModeEntry[];
}

// Fixed base time so two builds are byte-for-byte identical (no Date.now, no Math.random).
export const FIXTURE_BASE_MS = Date.UTC(2026, 10, 1);
const HOUR_MS = 3_600_000;
const at = (hours: number) => timestampFromDate(new Date(FIXTURE_BASE_MS + hours * HOUR_MS));

const SCORES = [0.84, 0.91, 0.88, 0.94, 0.79, 0.86, 0.82, 0.93];

export function buildFixtureDb(): FixtureDb {
  const entities: Entity[] = [];
  const relationships: Relationship[] = [];
  let index = 0;

  const deterministicHex64 = (seed: string) => {
    let acc = "";
    for (let i = 0; acc.length < 64; i++) {
      let h = 2166136261 ^ i;
      for (let c = 0; c < seed.length; c++) {
        h ^= seed.charCodeAt(c);
        h = Math.imul(h, 16777619);
      }
      acc += (h >>> 0).toString(16).padStart(8, "0");
    }
    return acc.slice(0, 64);
  };

  const confidence = (
    method: ConfidenceMethod = ConfidenceMethod.RULE,
    explicitScore?: number,
    signalKind: SignalKind = SignalKind.NETWORK,
    detail = "Fusi multi-sensor geospasial dan pelaporan taktis",
  ) => {
    const score = explicitScore ?? SCORES[index++ % SCORES.length] ?? 0.85;
    return create(ConfidenceSchema, {
      score,
      method,
      modelVersion: method === ConfidenceMethod.ML_MODEL ? "geosint-fusion-v2.0" : "",
      signals: [
        create(SignalSchema, {
          kind: signalKind,
          weight: score,
          detail,
        }),
      ],
    });
  };

  const source = (connector: string, id: string) =>
    create(SourceRefSchema, {
      sourceId: id,
      connector,
      rawObject: create(ObjectRefSchema, {
        bucket: "geosint-raw-dummy",
        key: `${connector}/${id}.json`,
        sha256: deterministicHex64(`${connector}:${id}`),
        sizeBytes: 4096n,
        contentType: "application/json",
      }),
      collectedAt: at(index),
      isDummy: true,
    });

  const link = (
    id: string,
    from: string,
    to: string,
    type: RelationshipType,
    connector = "intel.fusion",
    score?: number,
    signalKind: SignalKind = SignalKind.NETWORK,
  ) =>
    relationships.push(
      create(RelationshipSchema, {
        id,
        fromId: from,
        toId: to,
        type,
        confidence: confidence(ConfidenceMethod.RULE, score, signalKind),
        sources: [source(connector, id)],
        firstSeen: at(6),
        lastSeen: at(46),
      }),
    );

  // Operational Sector Corridors (mapped to NARRATIVE slot to keep vendored contracts unchanged).
  entities.push(
    create(EntitySchema, {
      id: "ent-nar-001",
      type: EntityType.NARRATIVE,
      displayName: "Sektor Pesisir & Alur Pendaratan Timur (dummy)",
      confidence: confidence(
        ConfidenceMethod.ML_MODEL,
        0.92,
        SignalKind.NARRATIVE_OVERLAP,
        "Fusi anomali AIS muara, citra VHR pantai, dan sabotase jaringan pipa pesisir",
      ),
      sources: [source("intel.cop", "ent-nar-001"), source("sat.optical", "ent-nar-001-vhr")],
      attrs: {
        layer_code: "L1-L7",
        aor_code: "AOR-TIMUR-01",
        topic_cluster: "coastal_landing_and_obvitnas",
        simhash64: "a4f19c02e81b77d0",
      },
      createdAt: at(2),
      updatedAt: at(36),
    }),
    create(EntitySchema, {
      id: "ent-nar-002",
      type: EntityType.NARRATIVE,
      displayName: "Sektor Perbukitan & Tapal Batas Utara (dummy)",
      confidence: confidence(
        ConfidenceMethod.STATISTICAL,
        0.88,
        SignalKind.TEMPORAL_SYNC,
        "Korelasi deteksi SAR kanopi, anomali termal SWIR/TIR, dan checkpost GSM lintas batas",
      ),
      sources: [source("intel.cop", "ent-nar-002"), source("sat.sar", "ent-nar-002-sar")],
      attrs: {
        layer_code: "L1-L6",
        aor_code: "AOR-UTARA-02",
        topic_cluster: "border_ridge_infiltration",
        simhash64: "b7d20e44c91a33f1",
      },
      createdAt: at(4),
      updatedAt: at(34),
    }),
  );

  // Layer 1: Remote Sensing & Imagery Products (Optical, SAR, UAV, Thermal SWIR/TIR).
  const imageryProducts = [
    {
      id: "ent-img-opt-01",
      name: "Citra Satelit Optik VHR Sektor Pantai Timur (dummy)",
      connector: "sat.optical",
      lat: 4.112,
      lon: 117.888,
      attrs: {
        kind: "scene",
        layer_group: "1a Citra Satelit Optik",
        resolution_gsd: "0.5 m VHR Multispektral",
        content_sha256: deterministicHex64("opt-scene-01"),
      },
    },
    {
      id: "ent-img-sar-01",
      name: "Citra X-Band SAR Penetrasi Kanopi Bukit 412 (dummy)",
      connector: "sat.sar",
      lat: 4.178,
      lon: 117.762,
      attrs: {
        kind: "scene",
        layer_group: "1b Synthetic Aperture Radar",
        polarization: "VV/VH All-Weather InSAR",
        anomaly_note: "3 pantulan sudut kendaraan di bawah kanopi",
      },
    },
    {
      id: "ent-img-uav-01",
      name: "Ortofoto UAV Taktis Sortie-04 Jembatan & Muara (dummy)",
      connector: "uav.recon",
      lat: 4.142,
      lon: 117.838,
      attrs: {
        kind: "scene",
        layer_group: "1c Foto Udara & UAV",
        resolution_gsd: "4.5 cm/px Ortofoto",
        route_corridor: "Airstrip -> Bukit 412 -> Muara Timur",
      },
    },
    {
      id: "ent-img-tir-01",
      name: "Citra SWIR/TIR Anomali Panas Kamp Hutan (dummy)",
      connector: "sat.thermal",
      lat: 4.178,
      lon: 117.762,
      attrs: {
        kind: "scene",
        layer_group: "1d Thermal & Inframerah",
        temp_delta: "+14.2 C malam hari",
        simhash64: "a4f19c02e81b77d0",
      },
    },
  ] as const;

  for (const img of imageryProducts) {
    entities.push(
      create(EntitySchema, {
        id: img.id,
        type: EntityType.MEDIA,
        displayName: img.name,
        confidence: confidence(ConfidenceMethod.ML_MODEL, 0.91),
        sources: [source(img.connector, img.id)],
        attrs: img.attrs,
        location: create(GeoPointSchema, { lat: img.lat, lon: img.lon }),
        createdAt: at(18),
        updatedAt: at(34),
      }),
    );
  }

  // Layers 2, 3, 4: Terrain Posts, Transport Nodes, Obvitnas, Logistics/Medevac & Command Posts
  // (includes one < 0.5 low-confidence estimated cache site for Spec 004 FR-009).
  const tacticalLocations = [
    {
      id: "ent-loc-obvit-bbm",
      name: "OBV Terminal BBM & Stasiun Pipa Pantai Timur",
      lat: 4.112,
      lon: 117.888,
      score: 0.95,
      method: ConfidenceMethod.RULE,
      attrs: {
        layer_group: "4a Objek Vital",
        facility_class: "Kilang / Terminal BBM & Pipa Migas",
        capacity: "18,000 KL · Tekanan 48 bar",
      },
    },
    {
      id: "ent-loc-obvit-gardu",
      name: "OBV Gardu Induk 150 kV & Bendungan Air Sebatik",
      lat: 4.134,
      lon: 117.812,
      score: 0.93,
      method: ConfidenceMethod.RULE,
      attrs: {
        layer_group: "4a Objek Vital",
        facility_class: "Transmisi Listrik & Bendungan",
        capacity: "45 MW · Waduk 3.2 Juta m3",
      },
    },
    {
      id: "ent-loc-medevac",
      name: "Depot Perbekalan & Fasilitas Medevac HLZ-1",
      lat: 4.095,
      lon: 117.845,
      score: 0.94,
      method: ConfidenceMethod.RULE,
      attrs: {
        layer_group: "4b Logistik & Medis",
        facility_class: "Gudang Logistik, Depot BBM & RS Role-2",
        helipad_spec: "Siang/Malam Bell-412 / H225M",
      },
    },
    {
      id: "ent-loc-pamtas",
      name: "Pos Pamtas Bukit Keramat & Komando Taktis",
      lat: 4.182,
      lon: 117.778,
      score: 0.96,
      method: ConfidenceMethod.RULE,
      attrs: {
        layer_group: "4c Pemerintahan & Komando",
        facility_class: "Pos Pengamanan Perbatasan",
        elevation_mdpl: "318 m mdpl · Menara Tinjau 18 m",
      },
    },
    {
      id: "ent-loc-bridge",
      name: "Jembatan Sungai Nyamuk (Kapasitas MLC 25 Ton)",
      lat: 4.142,
      lon: 117.838,
      score: 0.91,
      method: ConfidenceMethod.RULE,
      attrs: {
        layer_group: "3b Jaringan Transportasi",
        bridge_mlc: "25 Ton · Bentang 36 m baja",
        river_fording_alt: "Fording hulu 0.75 m saat surut",
      },
    },
    {
      id: "ent-loc-airstrip",
      name: "Airstrip Perintis Nunukan-U & Drop Zone Bravo",
      lat: 4.084,
      lon: 117.792,
      score: 0.92,
      method: ConfidenceMethod.RULE,
      attrs: {
        layer_group: "3b Jaringan Transportasi",
        runway_spec: "RWY 07/25 · 1,150 m aspal keras",
        dz_status: "DZ Bravo 600x450 m siap terjun",
      },
    },
    {
      id: "ent-loc-cache-est",
      name: "Titik Timbunan Logistik Hutan Barat (estimasi)",
      lat: 4.174,
      lon: 117.724,
      score: 0.38,
      method: ConfidenceMethod.STATISTICAL,
      attrs: {
        layer_group: "2c Mobilitas & Penetrasi Medan",
        ccm_rating: "SLOW-GO kanopi rapat",
        verification: "Indikasi awal pantulan SAR lemah",
      },
    },
  ] as const;

  for (const loc of tacticalLocations) {
    entities.push(
      create(EntitySchema, {
        id: loc.id,
        type: EntityType.LOCATION,
        displayName: loc.name,
        confidence: confidence(loc.method, loc.score),
        sources: [source("intel.geo", loc.id)],
        attrs: loc.attrs,
        location: create(GeoPointSchema, { lat: loc.lat, lon: loc.lon }),
        createdAt: at(1),
        updatedAt: at(28),
      }),
    );
  }

  // Layer 5a & 5b: Telecom SIGINT (BTS Tower, GSM Checkpost) & Automated Tracking (AIS, ADS-B).
  const sigintAndTrackingNodes = [
    {
      id: "ent-sig-bts-01",
      name: "BTS Tower 510-10 LAC 402 CID 881 (Azimuth 65°)",
      connector: "sigint.cell",
      lat: 4.118,
      lon: 117.866,
      attrs: {
        layer_group: "5a Sinyal Telekomunikasi",
        mcc_mnc: "510-10",
        lac_cid: "LAC 402 / Cell ID 881",
        sector_azimuth: "65 deg · Radius 4.8 km",
      },
    },
    {
      id: "ent-sig-gsm-cp1",
      name: "Checkpost GSM Pos Pantau Lintas Utara CP-01",
      connector: "sigint.checkpost",
      lat: 4.176,
      lon: 117.792,
      attrs: {
        layer_group: "5a Sinyal Telekomunikasi",
        checkpost_code: "GSM-CP-01",
        burst_hits: "14 transmisi sinkron (20:00-22:00 WITA)",
        band_mhz: "GSM 900 / LTE 1800",
      },
    },
    {
      id: "ent-trk-ais-01",
      name: "AIS MMSI 525019440 — MV Karang Jaya",
      connector: "track.ais",
      lat: 4.132,
      lon: 117.905,
      attrs: {
        layer_group: "5b Pelacakan AIS & ADS-B",
        mmsi: "525019440",
        kinematics: "11.4 knot · Haluan 318 deg",
        vessel_note: "Melambat di luar alur resmi dekat muara",
      },
    },
    {
      id: "ent-trk-adsb-01",
      name: "ADS-B ICAO 8A04F2 — Patroli Udara Maritim",
      connector: "track.adsb",
      lat: 4.175,
      lon: 117.922,
      attrs: {
        layer_group: "5b Pelacakan AIS & ADS-B",
        icao_hex: "8A04F2",
        kinematics: "6,500 ft · 165 knot · Haluan 022 deg",
        squawk: "4421",
      },
    },
  ] as const;

  for (const node of sigintAndTrackingNodes) {
    entities.push(
      create(EntitySchema, {
        id: node.id,
        type: EntityType.DEVICE,
        displayName: node.name,
        confidence: confidence(ConfidenceMethod.RULE, 0.89),
        sources: [source(node.connector, node.id)],
        attrs: node.attrs,
        location: create(GeoPointSchema, { lat: node.lat, lon: node.lon }),
        createdAt: at(3),
        updatedAt: at(36),
      }),
    );
  }

  // Layer 5c: Blue Force Tracking (BFT) & Red Force Plotting.
  const tacticalUnits = [
    {
      id: "ent-force-bft-1",
      name: "Satgas Patroli BFT Alpha-1 (Pasukan Kawan)",
      connector: "bft.command",
      lat: 4.156,
      lon: 117.824,
      score: 0.98,
      attrs: {
        layer_group: "5c Plotting BFT & Red Force",
        force_side: "Blue Force (Kawan)",
        echelon: "1 Peleton Mekanis 4x4",
        task_status: "Pengamanan Jembatan Nyamuk & Koridor Tengah",
      },
    },
    {
      id: "ent-force-bft-2",
      name: "Unsur Pendarat Amfibi BFT Marinir-2 (Pasukan Kawan)",
      connector: "bft.command",
      lat: 4.104,
      lon: 117.916,
      score: 0.98,
      attrs: {
        layer_group: "5c Plotting BFT & Red Force",
        force_side: "Blue Force (Kawan)",
        echelon: "1 Kompi Pendarat Amfibi",
        task_status: "Siaga pendaratan Pantai Hijau-1 saat pasang >= 1.8 m",
      },
    },
    {
      id: "ent-force-red-1",
      name: "Kelompok Infiltrasi Red-Cell Bukit Utara (Lawan)",
      connector: "intel.fusion",
      lat: 4.174,
      lon: 117.758,
      score: 0.82,
      attrs: {
        layer_group: "5c Plotting BFT & Red Force",
        force_side: "Red Force (Indikasi Lawan)",
        strength_est: "12-18 personel bersenjata ringan",
        escape_route: "Punggungan Bukit 412 menuju Patok Utara",
      },
    },
  ] as const;

  for (const unit of tacticalUnits) {
    entities.push(
      create(EntitySchema, {
        id: unit.id,
        type: EntityType.PERSON,
        displayName: unit.name,
        confidence: confidence(ConfidenceMethod.STATISTICAL, unit.score),
        sources: [source(unit.connector, unit.id)],
        attrs: unit.attrs,
        location: create(GeoPointSchema, { lat: unit.lat, lon: unit.lon }),
        createdAt: at(4),
        updatedAt: at(36),
      }),
    );
  }

  // Layer 6: Human Geography, Clan Ties, Sympathizer Pockets & IDP Safe Zones.
  const humanGeoGroups = [
    {
      id: "ent-hum-clan-01",
      name: "Komunitas Adat Pesisir Tidung–Suluk (Relasi Klan)",
      lat: 4.106,
      lon: 117.852,
      score: 0.89,
      attrs: {
        layer_group: "6a Demografi & Sosiokultural",
        ethno_linguistic: "Suku Tidung & Suluk · Bahasa Tidung Pesisir",
        clan_tie: "Kekerabatan lintas selat & nelayan muara",
        social_stance: "Kooperatif terbuka",
      },
    },
    {
      id: "ent-hum-idp-01",
      name: "Titik Konsentrasi Pengungsi (IDP) Balai Sei Pancang",
      lat: 4.092,
      lon: 117.818,
      score: 0.94,
      attrs: {
        layer_group: "6c Persepsi & Dinamika Sosial",
        displaced_volume: "145 KK / 530 jiwa",
        zone_classification: "Zona Netral & Evakuasi Kemanusiaan S-1",
        relief_status: "Logistik air & medis mencukupi 72 jam",
      },
    },
    {
      id: "ent-hum-symp-01",
      name: "Kantong Simpatisan Logistik Hutan Barat",
      lat: 4.16,
      lon: 117.73,
      score: 0.74,
      attrs: {
        layer_group: "6c Persepsi & Dinamika Sosial",
        clan_tie: "Jejaring pelintas jalur setapak barat",
        social_stance: "Waspada dukungan perbekalan",
      },
    },
  ] as const;

  for (const grp of humanGeoGroups) {
    entities.push(
      create(EntitySchema, {
        id: grp.id,
        type: EntityType.ACCOUNT,
        displayName: grp.name,
        confidence: confidence(ConfidenceMethod.STATISTICAL, grp.score),
        sources: [source("humgeo.survey", grp.id)],
        attrs: grp.attrs,
        location: create(GeoPointSchema, { lat: grp.lat, lon: grp.lon }),
        createdAt: at(2),
        updatedAt: at(30),
      }),
    );
  }

  // Layer 6b & Layer 1d: Historical & Active Tactical Incidents (mirrored in db.geoEvents).
  const eventSpecs = [
    {
      id: "ent-event-1",
      eventType: "sabotage",
      title: "Kontak Taktis & Sabotase Pipa BBM Pantai Timur (dummy)",
      lat: 4.115,
      lon: 117.882,
      hour: 36,
      connector: "intel.incident",
    },
    {
      id: "ent-event-2",
      eventType: "thermal_anomaly",
      title: "Deteksi Panas SWIR/TIR Kamp Kanopi Bukit 412 (dummy)",
      lat: 4.178,
      lon: 117.762,
      hour: 32,
      connector: "sat.thermal",
    },
    {
      id: "ent-event-3",
      eventType: "smuggling",
      title: "Transshipment Ilegal AIS & Penyelundupan Muara (dummy)",
      lat: 4.132,
      lon: 117.905,
      hour: 34,
      connector: "track.ais",
    },
    {
      id: "ent-event-4",
      eventType: "protest",
      title: "Konsentrasi Massa Akses Dermaga Selatan (dummy)",
      lat: 4.088,
      lon: 117.852,
      hour: 40,
      connector: "humgeo.incident",
    },
  ] as const;

  const geoEvents: GeoEvent[] = [];
  for (const ev of eventSpecs) {
    const point = create(GeoPointSchema, { lat: ev.lat, lon: ev.lon });
    const src = source(ev.connector, ev.id);
    entities.push(
      create(EntitySchema, {
        id: ev.id,
        type: EntityType.EVENT,
        displayName: ev.title,
        confidence: confidence(ConfidenceMethod.RULE, 0.91),
        sources: [src],
        attrs: { event_type: ev.eventType, layer_group: "6b Konflik & Insiden" },
        location: point,
        createdAt: at(ev.hour),
        updatedAt: at(ev.hour),
      }),
    );
    geoEvents.push(
      create(GeoEventSchema, {
        eventId: ev.id,
        eventType: ev.eventType,
        title: ev.title,
        location: point,
        occurredAt: at(ev.hour),
        sources: [src],
      }),
    );
  }

  // Multi-INT Tactical, SIGINT, Supply & Clan Relationships (for GraphView & ShortestPath).
  link(
    "rel-red-gsm",
    "ent-force-red-1",
    "ent-sig-gsm-cp1",
    RelationshipType.USES_DEVICE,
    "sigint.checkpost",
    0.88,
    SignalKind.TEMPORAL_SYNC,
  );
  link(
    "rel-gsm-ais-sync",
    "ent-sig-gsm-cp1",
    "ent-trk-ais-01",
    RelationshipType.CO_ACTIVE_WITH,
    "intel.fusion",
    0.91,
    SignalKind.CO_ACTIVITY,
  );
  link(
    "rel-bts-ais-sync",
    "ent-sig-bts-01",
    "ent-trk-ais-01",
    RelationshipType.CO_ACTIVE_WITH,
    "sigint.cell",
    0.85,
    SignalKind.CO_ACTIVITY,
  );
  link(
    "rel-ais-smug",
    "ent-trk-ais-01",
    "ent-event-3",
    RelationshipType.PARTICIPATED_IN,
    "track.ais",
    0.9,
  );
  link(
    "rel-red-sabotage",
    "ent-force-red-1",
    "ent-event-1",
    RelationshipType.PARTICIPATED_IN,
    "intel.incident",
    0.84,
  );
  link(
    "rel-red-camp",
    "ent-force-red-1",
    "ent-event-2",
    RelationshipType.LOCATED_AT,
    "sat.thermal",
    0.89,
  );
  link(
    "rel-symp-red",
    "ent-hum-symp-01",
    "ent-force-red-1",
    RelationshipType.SHARES_CONTENT,
    "humgeo.survey",
    0.76,
  );
  link(
    "rel-symp-nar1",
    "ent-hum-symp-01",
    "ent-nar-001",
    RelationshipType.SHARES_CONTENT,
    "intel.cop",
    0.81,
  );
  link(
    "rel-clan-nar1",
    "ent-hum-clan-01",
    "ent-nar-001",
    RelationshipType.SHARES_CONTENT,
    "intel.cop",
    0.86,
  );
  link(
    "rel-clan-idp",
    "ent-hum-clan-01",
    "ent-hum-idp-01",
    RelationshipType.FOLLOWS,
    "humgeo.survey",
    0.92,
  );
  link(
    "rel-idp-medevac",
    "ent-hum-idp-01",
    "ent-loc-medevac",
    RelationshipType.LOCATED_AT,
    "intel.geo",
    0.95,
  );
  link(
    "rel-bft1-bridge",
    "ent-force-bft-1",
    "ent-loc-bridge",
    RelationshipType.LOCATED_AT,
    "bft.command",
    0.97,
  );
  link(
    "rel-bft2-obvit",
    "ent-force-bft-2",
    "ent-loc-obvit-bbm",
    RelationshipType.LOCATED_AT,
    "bft.command",
    0.96,
  );
  link("rel-nar1-ev1", "ent-nar-001", "ent-event-1", RelationshipType.MENTIONS, "intel.cop", 0.93);
  link(
    "rel-nar1-img1",
    "ent-nar-001",
    "ent-img-opt-01",
    RelationshipType.SHARES_CONTENT,
    "sat.optical",
    0.91,
  );
  link("rel-nar2-ev2", "ent-nar-002", "ent-event-2", RelationshipType.MENTIONS, "intel.cop", 0.9);
  link(
    "rel-nar2-sar",
    "ent-nar-002",
    "ent-img-sar-01",
    RelationshipType.SHARES_CONTENT,
    "sat.sar",
    0.89,
  );
  link(
    "rel-ev1-obvit",
    "ent-event-1",
    "ent-loc-obvit-bbm",
    RelationshipType.LOCATED_AT,
    "intel.incident",
    0.94,
  );

  const member = (userId: string, role: CaseRole) =>
    create(CaseMemberSchema, { userId, role, addedAt: at(0) });
  const cases: Case[] = [
    create(CaseSchema, {
      id: "case-001",
      title: "Operasi Gabungan Pesisir & Perbatasan Sebatik (dummy)",
      description:
        "Fusi 7 lapis geospasial: citra optik/SAR/UAV/termal, analisis medan LOS/CCM, obvitnas, SIGINT/AIS/BFT, sosio-geografi, dan METOC.",
      state: CaseState.OPEN,
      ownerId: "mock-user",
      members: [member("mock-user", CaseRole.OWNER)],
      createdAt: at(0),
      updatedAt: at(36),
    }),
    create(CaseSchema, {
      id: "case-002",
      title: "Pemantauan Alur Maritim Selat Makassar (dummy)",
      description: "Pemantauan AIS maritim, oseanografi pantai, dan objek vital pesisir.",
      state: CaseState.OPEN,
      ownerId: "mock-user",
      members: [member("mock-user", CaseRole.OWNER)],
      createdAt: at(1),
      updatedAt: at(25),
    }),
    // Not visible to analysts: only a supervisor sees it (ASSUMPTION CQ-001).
    create(CaseSchema, {
      id: "case-003",
      title: "Arsip Latihan Gabungan 2025 (dummy)",
      description: "Arsip operasi selesai.",
      state: CaseState.CLOSED,
      ownerId: "other-user",
      members: [member("other-user", CaseRole.OWNER)],
      createdAt: at(2),
      updatedAt: at(26),
    }),
  ];

  const pinnedIds = ["ent-nar-001", "ent-force-red-1", "ent-sig-gsm-cp1", "ent-trk-ais-01"];
  const pins = new Map<string, PinnedEntity[]>([
    [
      "case-001",
      pinnedIds.map((entityId) =>
        create(PinnedEntitySchema, { entityId, pinnedBy: "mock-user", pinnedAt: at(3) }),
      ),
    ],
  ]);

  const notes = new Map<string, Note[]>([
    [
      "case-001",
      [
        create(NoteSchema, {
          id: "note-001",
          version: 1,
          markdown:
            "Deteksi panas SWIR/TIR di Bukit 412 muncul 4 jam sebelum kontak sabotase pipa pesisir.",
          authorId: "mock-user",
          createdAt: at(4),
        }),
        create(NoteSchema, {
          id: "note-002",
          version: 1,
          markdown:
            "Lonjakan sinyal Checkpost GSM CP-01 sinkron dengan perlambatan AIS MV Karang Jaya di muara.",
          authorId: "mock-user",
          createdAt: at(5),
        }),
      ],
    ],
  ]);

  const actions = [
    "geosint.entity.v1.EntityService/SearchEntities",
    "geosint.entity.v1.EntityService/GetEntity",
    "geosint.cases.v1.CaseService/GetCase",
    "geosint.graph.v1.GraphService/Expand",
    "geosint.timeline.v1.TimelineService/GetTimeline",
    "geosint.geo.v1.GeoService/ListEvents",
  ];
  const auditRecords = actions.map((action, i) =>
    create(AuditRecordSchema, {
      id: `audit-${String(i + 1).padStart(3, "0")}`,
      requestId: `mock-req-${String(i + 1).padStart(6, "0")}`,
      caseId: "case-001",
      userId: "mock-user",
      action,
      targetRefs: [],
      purpose: "Analisis operasi geospasial multi-lapis dan kesiapan taktis (dummy)",
      resultCount: i + 1,
      occurredAt: at(10 + i),
      zone: Zone.ANALYSIS,
    }),
  );

  // Synchronized multi-sensor & tactical event bursts across pinned operational entities.
  const burstHours = [12, 13, 32, 33, 34, 35];
  const summaryByEntity: Record<string, string> = {
    "ent-nar-001": "Peringatan fusi multi-sensor Sektor Pesisir Timur",
    "ent-force-red-1": "Indikasi pergerakan kelompok infiltrasi di punggungan hutan",
    "ent-sig-gsm-cp1": "Deteksi pancaran sinyal Checkpost GSM lintas perbatasan",
    "ent-trk-ais-01": "Anomali manuver lambat AIS kapal di luar alur muara",
  };
  const timelineEvents = pinnedIds.flatMap((entityId, entityIdx) =>
    burstHours.map((hour, n) =>
      create(TimelineEventSchema, {
        id: `tl-${entityId}-${n}`,
        entityId,
        kind: n % 2 === 0 ? TimelineEventKind.POST : TimelineEventKind.SHARE,
        occurredAt: at(hour + (n === 5 ? entityIdx : 0)),
        relatedEntityId: "ent-nar-001",
        summary: `${summaryByEntity[entityId] ?? "Deteksi sensor taktis"} #${n + 1} (dummy)`,
        sources: [source("intel.fusion", `tl-${entityId}-${n}`)],
      }),
    ),
  );

  const sourceModes = [RecordType.PERSON, RecordType.PHONE].map((type) =>
    create(SourceModeEntrySchema, {
      type,
      mode: SourceMode.DUMMY,
      changedAt: at(0),
      changedBy: "system",
    }),
  );

  return {
    cases,
    entities,
    relationships,
    pins,
    notes,
    auditRecords,
    geoEvents,
    timelineEvents,
    sourceModes,
  };
}
