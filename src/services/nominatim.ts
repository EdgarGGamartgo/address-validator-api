import axios from "axios";
import Bottleneck from "bottleneck";
import { LRUCache } from "lru-cache";


export type NominatimAddress = {
  house_number?: string;
  road?: string;
  neighbourhood?: string;
  suburb?: string;
  city?: string;
  town?: string;
  village?: string;
  county?: string;
  state?: string;
  postcode?: string;
  country_code?: string;
};

export type NominatimResult = {
  place_id: number;
  lat: string;
  lon: string;
  display_name: string;
  class: string;
  type: string;
  importance?: number;
  address?: NominatimAddress;
};

const userAgent = process.env.NOMINATIM_USER_AGENT || "address-validator-api/1.0 (contact: unset)";
const fromEmail = process.env.NOMINATIM_FROM_EMAIL;

const rps = Number(process.env.NOMINATIM_RPS || 1);
const limiter = new Bottleneck({ minTime: Math.ceil(1000 / Math.max(1, rps)) });

const cache = new LRUCache<string, NominatimResult[]>({
  max: 500,
  ttl: 1000 * 60 * 10
});

/**
 * Nominatim Search API
 * We restrict results to US and request address details.
 */
export async function nominatimSearchUS(query: string): Promise<NominatimResult[]> {
  const key = query.trim().toLowerCase();
  const cached = cache.get(key);
  if (cached) return cached;

  const run = async () => {
    const resp = await axios.get<NominatimResult[]>("https://nominatim.openstreetmap.org/search", {
      params: {
        q: query,
        format: "jsonv2",
        addressdetails: 1,
        limit: 5,
        countrycodes: "us"
      },
      headers: {
        "User-Agent": userAgent,
        ...(fromEmail ? { "From": fromEmail } : {})
      },
      timeout: 8000
    });

    return resp.data ?? [];
  };

  const results = await limiter.schedule(run);
  cache.set(key, results);
  return results;
}
