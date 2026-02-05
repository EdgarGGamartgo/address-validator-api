import type { ValidateAddressResponse, StandardAddress } from "../core/types.js";
import { parseFreeformUSAddress } from "../core/parse.js";
import { normalizeCity, normalizeStateCode, normalizeStreet, normalizeZip } from "../core/normalize.js";
import { isLikelyUS } from "../core/states.js";
import { hasAnyCoreFields, isSameAddress, missingRequiredFields } from "../core/diff.js";
import { nominatimSearchUS } from "./nominatim.js";

function toStandardFromNominatim(n: any): StandardAddress {
  const a = (n?.address ?? {}) as Record<string, any>;
  const city = a.city || a.town || a.village || null;

  const street = a.road ?? null;
  const number = a.house_number ?? null;

  return {
    street: street ? normalizeStreet(street) : null,
    number: number ? String(number).trim() : null,
    unit: null, // Nominatim sometimes includes it in display_name; we keep simple.
    city: city ? normalizeCity(String(city)) : null,
    state: a.state ? normalizeStateCode(String(a.state)) : null,
    zip: a.postcode ? normalizeZip(String(a.postcode)) : null,
    country: (a.country_code ?? "").toLowerCase() === "us" ? "US" : null
  };
}

function normalizeParsed(p: StandardAddress): StandardAddress {
  return {
    ...p,
    street: normalizeStreet(p.street),
    city: normalizeCity(p.city),
    state: normalizeStateCode(p.state),
    zip: normalizeZip(p.zip),
    country: "US"
  };
}

function confidenceHeuristic(status: "valid" | "corrected" | "unverifiable", matchType: "exact" | "partial" | "none"): number {
  if (status === "valid" && matchType === "exact") return 0.98;
  if (status === "corrected" && matchType === "exact") return 0.9;
  if (matchType === "partial") return 0.6;
  return 0.2;
}

export async function validateAddress(addressText: string): Promise<ValidateAddressResponse> {
  const issues: ValidateAddressResponse["issues"] = [];

  if (!addressText.trim()) {
    return {
      input: { address: addressText },
      status: "unverifiable",
      confidence: 0,
      standardized: {
        street: null, number: null, unit: null, city: null, state: null, zip: null, country: null
      },
      issues: [{ code: "unparseable", message: "Empty address string" }]
    };
  }

  if (!isLikelyUS(addressText)) {
    // Not definitive, but helpful and per spec we restrict to US.
    issues.push({ code: "not_us", message: "Address does not look like a US address (US-only service)." });
  }

  // 1) Local parse/normalize (best-effort)
  const parsed = normalizeParsed(parseFreeformUSAddress(addressText));

  if (!hasAnyCoreFields(parsed)) {
    return {
      input: { address: addressText },
      status: "unverifiable",
      confidence: 0.1,
      standardized: parsed,
      issues: [...issues, { code: "unparseable", message: "Could not extract meaningful address components." }]
    };
  }

  // If missing most required fields, we can still try Nominatim.
  const miss = missingRequiredFields(parsed);
  if (miss.length >= 4) {
    issues.push({ code: "missing_fields", message: "Address appears partial; attempting external verification.", fields: miss });
  }

  // 2) External verification/correction via Nominatim
  let results: any[] = [];
  try {
    results = await nominatimSearchUS(addressText);
  } catch (_e) {
    issues.push({ code: "provider_unavailable", message: "Validation provider unavailable; returning best-effort parse." });

    const miss2 = missingRequiredFields(parsed);
    return {
      input: { address: addressText },
      status: miss2.length === 0 ? "corrected" : "unverifiable",
      confidence: miss2.length === 0 ? 0.65 : 0.25,
      standardized: parsed,
      issues
    };
  }

  if (!results.length) {
    issues.push({ code: "provider_no_match", message: "No provider match found; returning best-effort parse." });

    const miss2 = missingRequiredFields(parsed);
    return {
      input: { address: addressText },
      status: miss2.length === 0 ? "corrected" : "unverifiable",
      confidence: miss2.length === 0 ? 0.55 : 0.2,
      standardized: parsed,
      issues,
      provider: { name: "nominatim", matchType: "none" }
    };
  }

  // Pick "best" result
  const best = results[0];
  const standardized = toStandardFromNominatim(best);

  const requiredMissing = missingRequiredFields(standardized);

  // Determine match quality
  const exactEnough = requiredMissing.length === 0 && standardized.country === "US";
  const partialEnough = requiredMissing.length > 0 && (standardized.city || standardized.state || standardized.zip);

  let matchType: "exact" | "partial" | "none" = "none";
  if (exactEnough) matchType = "exact";
  else if (partialEnough) matchType = "partial";

  // Determine status: valid vs corrected vs unverifiable
  let status: ValidateAddressResponse["status"] = "unverifiable";

  if (matchType === "exact") {
    // If Nominatim standardized equals our normalized parse, mark valid; else corrected.
    if (isSameAddress(standardized, parsed)) {
      status = "valid";
    } else {
      status = "corrected";
      issues.push({ code: "corrected", message: "Address standardized and corrected using provider match." });
    }
  } else if (matchType === "partial") {
    status = "unverifiable";
    issues.push({ code: "partial_match", message: "Provider returned a partial match; address cannot be fully verified." });
  } else {
    status = "unverifiable";
  }

  // Add normalization info if our parse changed obvious formatting
  if (!isSameAddress(parsed, parseFreeformUSAddress(addressText))) {
    issues.push({ code: "normalized", message: "Input formatting normalized (case/suffixes/zip)." });
  }

  return {
    input: { address: addressText },
    status,
    confidence: confidenceHeuristic(status, matchType),
    standardized: matchType === "none" ? parsed : standardized,
    issues,
    provider: { name: "nominatim", matchType }
  };
}
