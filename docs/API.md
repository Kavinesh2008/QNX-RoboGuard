# QNX RoboGuard — API Documentation

Base URL: `http://localhost:5000/api`

All endpoints except `/health`, `/auth/register`, and `/auth/login` require `Authorization: Bearer <jwt_token>`.

## Authentication & Users (`/api/auth`)
- `POST /auth/register` — Register a new user (`{ name, email, password }`). Always assigns `operator` role.
- `POST /auth/login` — Authenticate and receive JWT (`{ email, password }`).
- `GET /auth/me` — Fetch current authenticated user profile.
- `PUT /auth/profile` — Update user display name.
- `PUT /auth/password` — Change password (`{ currentPassword, newPassword }`).
- `GET /auth/users` *(Admin only)* — List all users.
- `PATCH /auth/users/:id/role` *(Admin only)* — Update a user's role (`admin` | `operator`).

## Motors / Assets (`/api/motors`)
- `GET /motors?status=&search=` — List motors with latest telemetry reading.
- `GET /motors/:motorId` — Fetch single motor details and latest reading.
- `POST /motors` *(Admin only)* — Register a new motor and thresholds.
- `PUT /motors/:motorId` *(Admin only)* — Update motor metadata or thresholds.
- `DELETE /motors/:motorId` *(Admin only)* — Delete motor asset (preserves historical telemetry).

## Sensors (`/api/sensors`)
- `GET /sensors/latest` — Latest reading per motor.
- `GET /sensors/history/:motorId?range=all&source=ALL&startDate=&endDate=&limit=120` — Historical readings filtered by source (`MANUAL`, `SIMULATOR`, `DEVICE`) and date/range.
- `GET /sensors/replay/:motorId?limit=40` — Ordered historical slice for UI replay.
- `POST /sensors/ingest` — Submit a sensor reading (`{ motorId, vibration, temperature, speed, current, dataSource?, timestamp? }`). Validates bounds, updates motor health, evaluates safety rules, and creates deduplicated alerts.

## AI Diagnostics (`/api/predictions`)
- `POST /predictions/predict` — Run Random Forest inference for `{ motorId, readingId?, vibration?, temperature?, speed?, current? }`. Returns `503` if Python ML service is unavailable.
- `GET /predictions?motorId=&limit=50` — Retrieve prediction history.
- `GET /predictions/model-info` — Retrieve trained model accuracy, confusion matrix, classification report, and synthetic dataset notes.

## Alerts (`/api/alerts`)
- `GET /alerts?severity=&status=&motorId=&search=` — List alerts.
- `POST /alerts` — Create an alert.
- `PATCH /alerts/:id/acknowledge` — Mark alert `ACKNOWLEDGED` (records actor & timestamp).
- `PATCH /alerts/:id/resolve` — Mark alert `RESOLVED` (records actor & timestamp).

## Safety Decisions (`/api/safety`)
- `POST /safety/evaluate` — Evaluate `{ motorId, vibration, temperature, speed, current }` via `qnxAdapter`.
- `GET /safety/decisions?motorId=&limit=50` — List recorded safety decisions.

## Analytics & Diagnostics (`/api/analytics`)
- `GET /analytics/dashboard` — Operator overview KPIs, priority attention queue, unresolved alerts, fleet table, and operational activity.
- `GET /analytics/trends?range=24h&motorId=ALL` — Time-series trends, severity breakdown, fault distribution, and recurring fault patterns.
- `GET /analytics/diagnostics` *(Admin only)* — Infrastructure connectivity, QNX engine status, simulator status, and technical/audit logs.

## QNX System Monitor (`/api/qnx`, *Admin only*)
- `GET /qnx/status` — QNX adapter mode, connection status, version, latency, and recent decisions.
- `GET /qnx/logs?limit=80` — Runtime and audit logs.
- `POST /qnx/mode` — Switch between `SIMULATION` and `QNX_LIVE`.
- `POST /qnx/ping` — Ping native QNX 8.0 engine over TCP.

## Simulator (`/api/simulator`)
- `GET /simulator/status` — Current simulator state & active motor scenarios.
- `POST /simulator/start` | `pause` | `resume` | `stop` — Control simulator loop.
- `POST /simulator/scenario` — Inject scenario (`NORMAL`, `GRADUAL_OVERHEAT`, `ABNORMAL_VIBRATION`, `HIGH_CURRENT`, `SPEED_VARIATION`, `CRITICAL_FAULT`).
- `POST /simulator/config` *(Admin only)* — Update polling interval (`{ intervalMs }`).
- `DELETE /simulator/demo-data` *(Admin only)* — Clear `SIMULATOR` readings while preserving `MANUAL` and `DEVICE` records.

## Socket.IO Events (JWT Authenticated)
Clients connect with `auth: { token: "<jwt>" }`.
- `sensor:update`, `alert:new`, `safety:decision`, `prediction:new`.
