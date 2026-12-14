# CampusPulse

[Open the interactive dashboard](https://ebyumezude.github.io/CampusPulse/)

Explore a simulated day at NorthBridge University. Move the time slider, sort buildings by energy use, filter for alerts, or select a building to see its daily peaks. Export the visible rows as CSV.

## What the numbers mean

The public site in `docs/` works entirely in the browser. It models five buildings at 96 quarter-hour intervals. Each building has a different demand profile. Occupancy influences temperature and interval energy use. These are illustrative values without field calibration.

| Reading | Campus calculation | Alert per building |
| --- | --- | --- |
| Occupancy | Sum of people | Above 150 people |
| Temperature | Mean across buildings | Above 28 °C |
| Energy | Sum for one quarter hour | Above 120 kWh in that interval |

A building can have several alerts. A value exactly at its limit is normal. Campus cards always include all buildings. Run locally with `python3 -m http.server 8000 -d docs` and open [localhost](http://localhost:8000).

## AWS implementation

Adapted from the supplied AWS-CampusPulse project. The authenticated React client and serverless backend are separate from the public demonstration. Publishing the demonstration provisions no AWS resources.

- Cognito groups control API Gateway access through checks in the Python Lambda handlers. Sensor and Admin can submit readings. Staff and Admin can read them.
- POST /events accepts one reading per building, sensor type and instant. Use BLDG-A, BLDG-B, LIBRARY, GYM or Engineering. Provide an offset-aware timestamp or omit it for server time.
- DynamoDB stores a UTC microsecond timestamp plus sensor type as the sort key. The API returns the plain timestamp. Duplicate keys return HTTP 409. Use a fresh table or migrate older keys before mixing data.
- GET /stats uses up to 60 recent events per building for campus rankings. Add ?building_id=GYM for a 300-event summary and up to 60 chart points. GET /events and GET /alerts expose recent records. The AWS simulator generates independent samples. Compare energy averages only across consistent measurement intervals.

Example input

```json
{"building_id":"GYM","event_type":"occupancy","occupancy_count":151,"timestamp":"2026-03-10T12:00:00+02:00"}
```

## Development

Run `cd backend && uv run pytest -q` for mocked AWS tests. For the AWS client, set VITE_POOL_ID, VITE_CLIENT_ID and VITE_API_URL in frontend/.env.local, then run `cd frontend && npm ci && npm run dev` from the repository root. Use a public Cognito client without a secret.

The Terraform configuration in backend/infra targets eu-north-1. Review the existing CampusPulse-VPC lookup, private subnets, free 10.0.3.0/24 range and DynamoDB gateway routing before deployment. Supply your own state bucket using `terraform init -backend-config="bucket=YOUR_BUCKET"` and set TF_VAR_alert_email before running `terraform plan`. Provisioning can incur AWS charges.

After deployment, assign groups with backend/scripts/setup_roles.py. For simulated ingestion set API_URL, COGNITO_CLIENT_ID, COGNITO_USERNAME and COGNITO_PASSWORD in the local environment and run `ROUNDS=1 uv run python src/simulator.py` from backend. Keep credentials outside version control.
