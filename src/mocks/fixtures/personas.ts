// Stand-in for the records 001/03 persona manifest until it ships (web 001/02, soft dependency).
export const EXPECTED_SCHEMA_VERSION = "0.1.0-draft";

export interface Persona {
  persona_id: string;
  display_names: string[];
  handles: Record<string, string>;
  device: { make: string; model: string; serial: string };
  posting_hours: number[];
  photo_gps: { lat: number; lon: number }[];
}

export interface PersonaManifest {
  schema_version: string;
  personas: Persona[];
}

function fail(what: string): never {
  throw new Error(`Persona manifest is malformed: ${what}`);
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function parsePersona(raw: unknown): Persona {
  if (!isRecord(raw)) fail("persona");
  const { persona_id, display_names, handles, device, posting_hours, photo_gps } = raw;
  if (typeof persona_id !== "string") fail("persona_id");
  if (!Array.isArray(display_names) || !display_names.every((n) => typeof n === "string")) {
    fail("display_names");
  }
  if (!isRecord(handles) || !Object.values(handles).every((h) => typeof h === "string")) {
    fail("handles");
  }
  if (
    !isRecord(device) ||
    typeof device.make !== "string" ||
    typeof device.model !== "string" ||
    typeof device.serial !== "string"
  ) {
    fail("device");
  }
  if (!Array.isArray(posting_hours) || !posting_hours.every((h) => typeof h === "number")) {
    fail("posting_hours");
  }
  if (
    !Array.isArray(photo_gps) ||
    !photo_gps.every((p) => isRecord(p) && typeof p.lat === "number" && typeof p.lon === "number")
  ) {
    fail("photo_gps");
  }
  return {
    persona_id,
    display_names,
    handles: handles as Record<string, string>,
    device: { make: device.make, model: device.model, serial: device.serial },
    posting_hours,
    photo_gps: photo_gps as { lat: number; lon: number }[],
  };
}

export function parsePersonaManifest(raw: unknown): PersonaManifest {
  if (!isRecord(raw)) fail("root");
  const v = raw.schema_version;
  if (v !== EXPECTED_SCHEMA_VERSION) {
    throw new Error(
      `Persona manifest schema_version ${String(v)} is not supported (expected ${EXPECTED_SCHEMA_VERSION})`,
    );
  }
  if (!Array.isArray(raw.personas)) fail("personas");
  return { schema_version: v, personas: raw.personas.map(parsePersona) };
}
