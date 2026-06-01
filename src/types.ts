export type Party = "1st" | "3rd";
export type HeaderStatus = "present" | "weak" | "absent";
export type GradeLetter = "A" | "B" | "C" | "D" | "F";

export interface ScriptEntry {
  url: string | null;
  inline: boolean;
  origin: string | null;
  party: Party;
  sri: boolean;
  hash: string | null;
}

export interface NetworkEntry {
  url: string;
  method: string;
  resourceType: string;
  domain: string;
  party: Party;
}

export interface HeaderGrade {
  name: string;
  value: string | null;
  status: HeaderStatus;
}

export interface CookieEntry {
  name: string;
  domain: string;
  party: Party;
  httpOnly: boolean;
  secure: boolean;
  sameSite: string;
}

export interface LibraryEntry {
  name: string;
  version: string | null;
}

export interface VulnEntry {
  library: string;
  version: string;
  severity: string;
  advisoryId: string;
}

export interface TechEntry {
  name: string;
  category: string;
  confidence: number;
}

export interface GradeFactor {
  id: string;
  label: string;
  impact: number; // points deducted
}

export interface GradeResult {
  letter: GradeLetter;
  score: number;
  factors: GradeFactor[];
}

export interface ScanResult {
  schemaVersion: number;
  url: string;
  finalUrl: string;
  scannedAt: string; // ISO timestamp
  scripts: ScriptEntry[];
  network: { thirdPartyDomains: string[]; requests: NetworkEntry[] };
  headers: HeaderGrade[];
  cookies: CookieEntry[];
  trackers: string[];
  libraries: LibraryEntry[];
  vulnerabilities: VulnEntry[];
  techStack: TechEntry[];
  grade: GradeResult;
  errors: string[];
}

// ---- Raw capture (internal; produced by the Playwright layer) ----

export interface RawRequest {
  url: string;
  method: string;
  resourceType: string;
}

export interface RawResponse {
  url: string;
  status: number;
  headers: Record<string, string>;
}

export interface RawScript {
  url: string | null;
  inline: boolean;
  content: string | null; // inline body, when available
  sri: boolean;
}

export interface RawCookie {
  name: string;
  domain: string;
  httpOnly: boolean;
  secure: boolean;
  sameSite: string;
}

export interface RawCapture {
  url: string;
  finalUrl: string;
  scannedAt: string;
  mainStatus: number;
  mainResponseHeaders: Record<string, string>;
  requests: RawRequest[];
  responses: RawResponse[];
  scripts: RawScript[];
  cookies: RawCookie[];
  globals: string[]; // candidate window property names present
  libraryVersions: Record<string, string>; // best-effort versions read in-page
  metaGenerator: string | null;
  errors: string[];
}

export const SCHEMA_VERSION = 1;
