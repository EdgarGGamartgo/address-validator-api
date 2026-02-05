# Address Validator API (TypeScript) 🏠✅

A single-endpoint backend API designed to validate, standardize, and correct US property addresses. This service combines local normalization with external verification to ensure robust handling of free-form address data.

---

## 🚀 Endpoint

### `POST /validate-address`

Validates a free-form address string.

#### Request

```json
{
  "address": "1600 pennsylvania ave nw washington dc 20500"
}

```

#### Response

```json
{
  "input": {
    "address": "1600 pennsylvania ave nw washington dc 20500"
  },
  "status": "valid",  // Options: "valid" | "corrected" | "unverifiable"
  "confidence": 1.0,
  "standardized": {
    "street": "Pennsylvania Ave NW",
    "number": "1600",
    "unit": null,
    "city": "Washington",
    "state": "DC",
    "zip": "20500",
    "country": "US"
  },
  "issues": [],
  "provider": {
    "name": "nominatim",
    "matchType": "exact"  // Options: "exact" | "partial" | "none"
  }
}

```

---

## 🧠 Thought Process & Design Choices

### 1. Two-Stage Approach (Pragmatic & Robust)

* **Stage 1: Local Best-Effort Parsing:**
* Extracts street number, street name, city, state, and ZIP code using regex heuristics.
* Normalizes common tokens (e.g., converts "St" -> "Street", fixes directionals).
* **Benefit:** Provides a structured result even if the external provider is offline.


* **Stage 2: External Verification:**
* Uses **OpenStreetMap Nominatim** to validate existence and correct typos.
* Restricted to US addresses (`countrycodes=us`) with address details requested (`addressdetails=1`).
* Includes **caching** and **throttling** to respect API usage policies.



### 2. Status Semantics

| Status | Definition |
| --- | --- |
| **`valid`** | Provider found an exact US address match AND it aligns with the parsed input. |
| **`corrected`** | Provider found an exact US address, but it differed significantly from the input (e.g., typos fixed, missing directionals added). |
| **`unverifiable`** | Provider match was partial/non-existent OR critical fields (like street number) are missing. |

### 3. Handling Edge Cases

* **Partial Addresses:** Input like `"Seattle WA"` returns `status: "unverifiable"` but still outputs the known city/state in the `standardized` object.
* **Typos:** Inputs like `"Austn TX 78701"` are often auto-corrected via the provider match.
* **PO Boxes:** Parsed into `street="PO Box"`, `number="<box>"`.
* **Provider Outage:** Gracefully degrades to return the best-effort local parse with an issue flag.

### 4. Trade-offs & Future Improvements

* **Provider Choice:** Nominatim is excellent for open-source demos. For a production real-estate app, I would swap this implementation for **USPS**, **Smarty**, or **Google Places API** for higher deliverability guarantees (DPV).
* **Parsing Library:** While I used custom logic here to keep dependencies light, a production app might benefit from `libpostal` for international or complex parsing.

---

## 🛠 Tools Used (Including AI)

I utilized an AI assistant to accelerate development in the following areas:

* **Schema Design:** Drafting a clean, strict JSON response schema.
* **Edge Case Enumeration:** Identifying tricky inputs like partial addresses and PO Boxes.
* **Heuristics:** Refining the regex logic for local normalization.

**Example Prompts:**

> *"Design a single-endpoint TypeScript API that validates US addresses with graceful partial handling."*
> *"Propose a response schema that strictly distinguishes between valid, corrected, and unverifiable addresses."*

---

## 💻 Running Locally

### 1. Install Dependencies

```bash
npm install

```

### 2. Configure Environment

Copy the example environment file and configure the required user agent.

```bash
cp .env.example .env

```

> **Note:** You MUST set `NOMINATIM_USER_AGENT` in `.env` to identify your application requests to the API.

### 3. Start Development Server

```bash
npm run dev

```

The server will start on `http://localhost:3000`.

### 4. Test via Curl

```bash
curl -s http://localhost:3000/validate-address \
  -H "Content-Type: application/json" \
  -d '{"address":"1600 pennsylvania ave nw washington dc 20500"}' | jq

```

---

## 🧪 Example Scenarios

| Input | Expected Status | Notes |
| --- | --- | --- |
| `"1600 pennsylvania ave nw washington dc 20500"` | `valid` / `corrected` | Depends on exact normalization match. |
| `"Seattle WA"` | `unverifiable` | Returns valid City/State, but missing specific street data. |

---
