import type { StandardAddress } from "./types.js";

function norm(s: string | null): string {
  return (s ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

export function isSameAddress(a: StandardAddress, b: StandardAddress): boolean {
  return (
    norm(a.number) === norm(b.number) &&
    norm(a.street) === norm(b.street) &&
    norm(a.unit) === norm(b.unit) &&
    norm(a.city) === norm(b.city) &&
    norm(a.state) === norm(b.state) &&
    norm(a.zip) === norm(b.zip) &&
    norm(a.country) === norm(b.country)
  );
}

export function hasAnyCoreFields(addr: StandardAddress): boolean {
  return Boolean(addr.street || addr.number || addr.city || addr.state || addr.zip);
}

export function missingRequiredFields(addr: StandardAddress): Array<keyof StandardAddress> {
  const missing: Array<keyof StandardAddress> = [];
  if (!addr.street) missing.push("street");
  if (!addr.number) missing.push("number");
  if (!addr.city) missing.push("city");
  if (!addr.state) missing.push("state");
  if (!addr.zip) missing.push("zip");
  return missing;
}
