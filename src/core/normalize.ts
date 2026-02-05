import { normalizeState } from "./states.js";

const DIR_MAP: Record<string, string> = {
  "north": "N",
  "south": "S",
  "east": "E",
  "west": "W",
  "northeast": "NE",
  "northwest": "NW",
  "southeast": "SE",
  "southwest": "SW"
};

const SUFFIX_MAP: Record<string, string> = {
  "street": "St",
  "st": "St",
  "st.": "St",
  "avenue": "Ave",
  "ave": "Ave",
  "ave.": "Ave",
  "road": "Rd",
  "rd": "Rd",
  "rd.": "Rd",
  "boulevard": "Blvd",
  "blvd": "Blvd",
  "blvd.": "Blvd",
  "drive": "Dr",
  "dr": "Dr",
  "dr.": "Dr",
  "lane": "Ln",
  "ln": "Ln",
  "ln.": "Ln",
  "court": "Ct",
  "ct": "Ct",
  "ct.": "Ct",
  "place": "Pl",
  "pl": "Pl",
  "pl.": "Pl",
  "parkway": "Pkwy",
  "pkwy": "Pkwy",
  "pkwy.": "Pkwy",
  "highway": "Hwy",
  "hwy": "Hwy",
  "hwy.": "Hwy"
};

export function normalizeZip(zip: string | null): string | null {
  if (!zip) return null;
  const z = zip.trim();
  const m = z.match(/^(\d{5})(?:-(\d{4}))?$/);
  if (!m) return null;
  return m[2] ? `${m[1]}-${m[2]}` : m[1];
}

export function normalizeStreet(street: string | null): string | null {
  if (!street) return null;
  let s = street.trim().replace(/\s+/g, " ");
  if (!s) return null;

  // Normalize directionals tokens
  const tokens = s.split(" ").map((tok) => {
    const lower = tok.toLowerCase().replace(/\./g, "");
    if (DIR_MAP[lower]) return DIR_MAP[lower];
    if (SUFFIX_MAP[lower]) return SUFFIX_MAP[lower];
    // Title-case default
    return tok.length ? tok[0].toUpperCase() + tok.slice(1) : tok;
  });

  return tokens.join(" ");
}

export function normalizeCity(city: string | null): string | null {
  if (!city) return null;
  const c = city.trim().replace(/\s+/g, " ");
  if (!c) return null;
  return c
    .split(" ")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w))
    .join(" ");
}

export function normalizeStateCode(state: string | null): string | null {
  return normalizeState(state);
}
