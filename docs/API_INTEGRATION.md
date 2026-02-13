# Orbit API Integration Guide

## Base URL
```
https://orbit-backend-685867488335.us-central1.run.app
```

## Authentication Setup

### 1. Install Google Cloud CLI
```bash
# macOS
brew install google-cloud-sdk

# Or download from https://cloud.google.com/sdk/docs/install
```

### 2. Authenticate with Service Account
Save the provided `orbit-dev-key.json` file to your project directory, then:
```bash
gcloud auth activate-service-account --key-file=orbit-dev-key.json
```

### 3. Get Access Token
```bash
gcloud auth print-identity-token
```
This token expires after 1 hour. Generate a new one when needed.

### 4. Making Requests
Add the token to all requests:
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" https://orbit-backend-685867488335.us-central1.run.app/health
```

For frontend JavaScript:
```javascript
const token = "YOUR_TOKEN"; // Get from gcloud auth print-identity-token

const response = await fetch("https://orbit-backend-685867488335.us-central1.run.app/api/endpoint", {
  headers: {
    "Authorization": `Bearer ${token}`,
    "Content-Type": "application/json"
  }
});
```

---

## Endpoints

### Health Check
```
GET /health
```
Response:
```json
{"status": "ok"}
```

---

### Onboarding

#### Submit Onboarding
```
POST /api/onboarding/submit
```
Request Body:
```json
{
  "company_details": {
    "brand_name": "Test Brand",
    "country_founded": "India",
    "what_they_sell": "Organic skincare products",
    "brand_status": "launched",
    "current_sales": "$500K",
    "us_entry_timeline": "immediately"
  },
  "business_address": {
    "street_address": "123 Main St",
    "city": "Mumbai",
    "state_province": "Maharashtra",
    "postal_code": "400001",
    "country": "India"
  },
  "ownership_disclosures": {
    "legal_entity_name": "Test Brand Pvt Ltd",
    "entity_type": "Private Limited",
    "owner_name": "John Doe",
    "owner_title": "CEO",
    "ownership_percentage": 100,
    "any_disclosures": ""
  },
  "product_categories": {
    "categories": ["Beauty", "Skincare"],
    "products_for_us": "Face creams, serums, moisturizers"
  },
  "manufacturing_location": {
    "manufacturing_countries": ["India"],
    "has_us_manufacturing": false,
    "manufacturing_details": "FDA-certified facility in Mumbai"
  },
  "us_sales_channels": {
    "target_channels": ["Amazon", "D2C"],
    "target_customers": "Health-conscious consumers aged 25-45",
    "target_volume": "$1M first year",
    "target_geographies": ["California", "New York", "Texas"],
    "additional_info": ""
  }
}
```
Response:
```json
{
  "id": "84c7dd23-5b95-4c81-98b8-3c8c71747c61",
  "message": "Onboarding completed"
}
```

#### Get Brand
```
GET /api/onboarding/{brand_id}
```
Response: Returns the stored brand data.

---

### Insights

#### Get All Insights
```
GET /api/insights/{brand_id}
```
Query params:
- `regenerate=true` - Force regenerate insights (optional)

Note: First call generates AI insights and may take 10-20 seconds. Subsequent calls return cached data.

#### Get Brand Summary
```
GET /api/insights/{brand_id}/summary
```
Response:
```json
{
  "summary": "Test Brand is an Indian organic skincare company..."
}
```

---

### Market Intelligence

#### Summary (for dashboard cards)
```
GET /api/insights/{brand_id}/market-intelligence/summary
```
Response:
```json
{
  "targetAudience": {
    "ageRange": "25-44",
    "incomeLevel": "Middle to Upper-Middle",
    "interests": ["Sustainable Products", "Health & Wellness", "Skincare"]
  },
  "geographicDemand": [
    {"state": "CA", "level": "high"},
    {"state": "TX", "level": "high"},
    {"state": "NY", "level": "medium"}
  ],
  "marketSummary": {
    "tam": "$4.2B",
    "growthRate": "12.5%",
    "competitionDensity": "Moderate"
  }
}
```

#### Full Report
```
GET /api/insights/{brand_id}/market-intelligence/full
```
Response:
```json
{
  "summary": {
    "tam": "$4.2B",
    "growth_rate": "12.5%",
    "competition_density": "Moderate",
    "top_states": ["CA", "TX", "NY"],
    "target_age_range": "25-44",
    "target_income_level": "Middle to Upper-Middle",
    "target_interests": ["Sustainable Products", "Health & Wellness"]
  },
  "full": {
    "tam": "$4.2B - Total US skincare market",
    "sam": "$1.8B - Organic/natural skincare segment",
    "som": "$50M - Achievable market share in 1-2 years",
    "growth_rate": "12.5%",
    "competition_density": "Moderate",
    "target_geographies": ["California", "Texas", "New York", "Florida"],
    "geographic_demand": [
      {"state": "CA", "level": "high"},
      {"state": "TX", "level": "high"},
      {"state": "NY", "level": "medium"},
      {"state": "FL", "level": "medium"}
    ],
    "user_segments": ["Health-conscious millennials", "Eco-friendly consumers"],
    "target_age_range": "25-44",
    "target_income_level": "Middle to Upper-Middle",
    "target_interests": ["Sustainable Products", "Health & Wellness"],
    "competitors": ["The Ordinary", "Drunk Elephant", "Tatcha"],
    "market_trends": "Growing demand for clean beauty and sustainable packaging..."
  }
}
```

---

### Compliance

#### Summary (for dashboard cards)
```
GET /api/insights/{brand_id}/compliance/summary
```
Response:
```json
{
  "categories": [
    {
      "name": "Regulatory",
      "items": [
        {"id": "fda", "label": "FDA Registration", "completed": false},
        {"id": "cpsc", "label": "CPSC Compliance", "completed": false}
      ]
    },
    {
      "name": "Documentation",
      "items": [
        {"id": "labeling", "label": "US Labeling Requirements", "completed": false},
        {"id": "customs", "label": "Customs Documentation", "completed": false}
      ]
    },
    {
      "name": "Insurance & Safety",
      "items": [
        {"id": "insurance", "label": "Product Liability Insurance", "completed": false}
      ]
    }
  ],
  "summary": {
    "completedCount": 0,
    "totalCount": 5,
    "progressPercent": 0
  }
}
```

#### Full Report
```
GET /api/insights/{brand_id}/compliance/full
```
Response:
```json
{
  "summary": {
    "completed_count": 0,
    "total_count": 5,
    "progress_percent": 0,
    "summary_text": "As a cosmetics importer, you'll need FDA registration..."
  },
  "full": {
    "categories": [...],
    "customs_requirements": [
      "FDA Prior Notice for cosmetics",
      "CBP Entry Summary (Form 7501)"
    ],
    "regulatory_bodies": ["FDA", "CPSC", "FTC"],
    "certifications_needed": [
      "FDA Cosmetic Facility Registration",
      "Product Liability Insurance Certificate"
    ],
    "key_regulations": [
      "FDA FD&C Act",
      "Fair Packaging and Labeling Act"
    ],
    "timeline_estimate": "3-6 months"
  }
}
```

---

### Static Supplier Endpoints (Mock Data)

#### Market Intelligence
```
GET /api/supplier/market-intelligence
```

#### Compliance
```
GET /api/supplier/compliance
```

---

## Testing with cURL

```bash
# Set token variable
TOKEN=$(gcloud auth print-identity-token)

# Health check
curl -H "Authorization: Bearer $TOKEN" \
  https://orbit-backend-685867488335.us-central1.run.app/health

# Submit onboarding
curl -X POST \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"company_details":{"brand_name":"Test","country_founded":"India","what_they_sell":"Skincare","brand_status":"launched","current_sales":"$500K","us_entry_timeline":"immediately"},"business_address":{"street_address":"123 Main","city":"Mumbai","state_province":"MH","postal_code":"400001","country":"India"},"ownership_disclosures":{"legal_entity_name":"Test Ltd","entity_type":"LLC","owner_name":"John","owner_title":"CEO","ownership_percentage":100,"any_disclosures":""},"product_categories":{"categories":["Beauty"],"products_for_us":"Creams"},"manufacturing_location":{"manufacturing_countries":["India"],"has_us_manufacturing":false,"manufacturing_details":""},"us_sales_channels":{"target_channels":["Amazon"],"target_customers":"Women 25-45","target_volume":"$1M","target_geographies":["CA","NY"],"additional_info":""}}' \
  https://orbit-backend-685867488335.us-central1.run.app/api/onboarding/submit

# Get insights (replace BRAND_ID)
curl -H "Authorization: Bearer $TOKEN" \
  https://orbit-backend-685867488335.us-central1.run.app/api/insights/BRAND_ID

# Market intelligence summary
curl -H "Authorization: Bearer $TOKEN" \
  https://orbit-backend-685867488335.us-central1.run.app/api/insights/BRAND_ID/market-intelligence/summary

# Compliance summary
curl -H "Authorization: Bearer $TOKEN" \
  https://orbit-backend-685867488335.us-central1.run.app/api/insights/BRAND_ID/compliance/summary
```

---

## Error Responses

| Status | Description |
|--------|-------------|
| 401 | Invalid or missing Authorization header |
| 403 | Token expired or insufficient permissions |
| 404 | Brand not found |
| 502 | AI service error (retry after a moment) |

---

## Notes

- Tokens expire after 1 hour. Run `gcloud auth print-identity-token` to get a new one.
- First insights request for a brand triggers AI generation (~10-20 seconds).
- Subsequent requests return cached data (instant).
- Keep `orbit-dev-key.json` secure and do not commit to version control.
