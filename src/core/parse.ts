import type { StandardAddress } from "./types.js";
import { normalizeStateCode, normalizeZip } from "./normalize.js";

/**
 * Best-effort parser for US-ish free-form addresses.
 * Designed to be "good enough" before calling a validator provider.
 * Handles:
 *  - "123 Main St, Austin, TX 78701"
 *  - "1600 Pennsylvania Ave NW Washington DC"
 *  - "Seattle WA"
 *  - "78701"
 *  - "PO Box 123, Denver, CO 80202"
 */
export function parseFreeformUSAddress(input: string): StandardAddress {
  const raw = input.trim();

  const base: StandardAddress = {
    street: null,
    number: null,
    unit: null,
    city: null,
    state: null,
    zip: null,
    country: "US"
  };

  if (!raw) return base;

  // Pull ZIP first
  const zipMatch = raw.match(/\b(\d{5})(?:-(\d{4}))?\b/);
  if (zipMatch) {
    base.zip = normalizeZip(zipMatch[2] ? `${zipMatch[1]}-${zipMatch[2]}` : zipMatch[1]);
  }

  // PO Box special-case
  const po = raw.match(/\bP\.?\s*O\.?\s*Box\s+(\d+)\b/i);
  if (po) {
    base.street = "PO Box";
    base.number = po[1];
  }

  // Split by commas, but also handle no-comma forms
  const parts = raw.split(",").map((p) => p.trim()).filter(Boolean);

  // Candidate "city state zip" is often the last part (or last two tokens if no commas)
  const tail = parts.length ? parts[parts.length - 1] : raw;

  // Try: "... <city> <state> <zip>"
  // City may be multiple words; state can be 2 letters or full name.
  const tailTokens = tail.split(/\s+/).filter(Boolean);

  // Look for state token near end
  // Example: ["Austin","TX","78701"]
  if (tailTokens.length >= 2) {
    const maybeState = tailTokens[tailTokens.length - 2];
    const state = normalizeStateCode(maybeState);
    if (state) {
      base.state = state;
      // City = everything before state in tail
      const cityTokens = tailTokens.slice(0, tailTokens.length - 2);
      const city = cityTokens.join(" ").trim();
      base.city = city || base.city;

      // If last token is zip, keep it; if not, zip may have been extracted already
      const maybeZip = tailTokens[tailTokens.length - 1];
      const z = normalizeZip(maybeZip);
      if (z) base.zip = z;
    } else {
      // Maybe pattern: "<city> <state>" without zip
      const maybeState2 = tailTokens[tailTokens.length - 1];
      const state2 = normalizeStateCode(maybeState2);
      if (state2) {
        base.state = state2;
        const cityTokens = tailTokens.slice(0, tailTokens.length - 1);
        const city = cityTokens.join(" ").trim();
        base.city = city || base.city;
      }
    }
  }

  // Street line is often first part if commas exist
  const head = parts.length >= 2 ? parts[0] : raw;

  // Extract unit (Apt, Unit, #)
  const unitMatch = head.match(/\b(?:apt|apartment|unit|ste|suite|#)\s*([A-Za-z0-9\-]+)\b/i);
  if (unitMatch) {
    base.unit = unitMatch[0].replace(/\s+/g, " ").trim();
  }

  // Extract leading street number
  const numMatch = head.match(/^\s*(\d{1,8})\s+(.+)$/);
  if (numMatch && !base.number) {
    base.number = numMatch[1];
    base.street = numMatch[2].trim();
  } else if (!base.street && !po) {
    // If no clear number, treat head as street-ish
    base.street = head.trim();
  }

  return base;
}
