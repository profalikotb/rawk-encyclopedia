export type Verification = "original" | "academic" | "preliminary" | "conflict" | "missing";
export type PlaceStatus = "continuing" | "extinct" | "unlocated" | "undetermined";
export interface PlaceName { name: string; kind: "principal" | "alternative" | "modern"; source_id: string; ref?: string }
export interface Candidate { name: string; lat: number; lng: number; basis: string; source_id: string; state: "proposed" | "accepted" | "rejected" }
export interface Place {
  id: string; name: string; name_current: string | null; governorate: string | null; markaz: string | null;
  status: PlaceStatus; lat: number | null; lng: number | null;
  location_confidence: "confirmed" | "probable" | null; location_source_id: string | null;
  latin: string | null; parts: string[]; names: PlaceName[]; candidates: Candidate[]; notes: string | null; review_state: "approved" | "pending"; external_id: string | null;
}
export interface Variant { field: string; ms: string; value: string }
export interface Attestation {
  id: string; place_id: string; era_id: string; year_ce: number | null; source_id: string; page: string | null; province: string | null;
  feddan: number | null; rizaq: number | null; ibra: number | null; ibra_note: string | null; kharaj: number | null; population: number | null;
  holder: string | null; tenure: string[]; text: string | null; raw_text: string | null; variants: Variant[]; uncertain: string[];
  note: string | null; scan_url: string | null; url: string | null; verification: Verification;
}
export interface Correction { id: string; attestation_id: string; field: string; original: string; corrected: string; corrected_on: string; reference: string; by_whom: string }
export interface Source { id: string; title: string; author: string | null; kind: string; year: string | null; url: string | null; license: string | null; note: string | null; access: string | null }
export interface Era { id: string; name: string; ah: string; ce: string; sort: number; kind: string; note: string | null }
export interface TextPage { id: string; source_id: string; page: number; content: string; scan_url: string | null; level: number }
export interface ProvinceTotal { province: string; section: string; ibra: number; fraction: string | null; villages: number | null; page: number; note: string | null }
export interface Dataset { version: string; sources: Source[]; eras: Era[]; provinceTotals: ProvinceTotal[]; places: Place[]; attestations: Attestation[]; corrections: Correction[]; texts: TextPage[] }
