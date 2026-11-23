export type ApiMode = "mock" | "live";

// "vite --mode live" selects live; everything else is mock so a stray build never calls a gateway.
export const API_MODE: ApiMode =
  import.meta.env.MODE === "live" || import.meta.env.VITE_API_MODE === "live" ? "live" : "mock";
