export type AddressStatus = "valid" | "corrected" | "unverifiable";

export type StandardAddress = {
  street: string | null;
  number: string | null;
  unit: string | null;
  city: string | null;
  state: string | null;   // 2-letter code if possible
  zip: string | null;     // 5 or 5-4
  country: "US" | null;
};

export type ValidationIssue =
  | { code: "missing_fields"; message: string; fields: Array<keyof StandardAddress> }
  | { code: "not_us"; message: string }
  | { code: "unparseable"; message: string }
  | { code: "provider_unavailable"; message: string }
  | { code: "provider_no_match"; message: string }
  | { code: "partial_match"; message: string }
  | { code: "normalized"; message: string }
  | { code: "corrected"; message: string };

export type ValidateAddressResponse = {
  input: { address: string };
  status: AddressStatus;
  confidence: number; // 0..1 (heuristic)
  standardized: StandardAddress;
  issues: ValidationIssue[];
  provider?: {
    name: "nominatim";
    matchType: "exact" | "partial" | "none";
  };
};
