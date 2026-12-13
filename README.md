# QNX RoboGuard

**AI-Powered Industrial Motor Predictive Maintenance & Real-Time Safety Monitoring Platform**

QNX RoboGuard is an operator-focused industrial monitoring platform that tracks robotic motor health, analyzes multi-sensor telemetry using a Python Scikit-learn Random Forest model, and enforces deterministic safety decisions through a dedicated **QNX 8.0 native C safety engine** adapter.

---

## Roles & Access Control

- **Operator** (default for public registration):
  - View Operations Overview, Fleet Monitoring, AI Diagnostics, Alerts & Safety, Asset Management (read-only), Reports, and personal Settings.
  - Run AI diagnostic inference, acknowledge/resolve alerts, and evaluate safety scenarios.
  - Cannot register/edit/delete motor assets, modify safety thresholds, access System Diagnostics, or manage user roles.
- **Administrator** (seeded via `.env` / `npm run seed` or promoted by an existing Admin):
  - Full Operator capabilities plus Asset Management CRUD & threshold configuration, System Diagnostics (QNX monitor, infrastructure health, audit logs, optional Architecture Topology view), and User Role Management.

---

## Application Modules

1. **Overview**: Operational summary KPIs, fleet health distribution, Priority Attention Queue (ordered by severity), unresolved alerts, motor fleet table, and recent operational activity.
2. **Fleet Monitoring**: Searchable motor fleet with condition & location filters, live Socket.IO charts, threshold indicators, `SIMULATOR` vs `PHYSICAL_SENSOR` source labels, and historical replay.
3. **AI Diagnostics**: Scikit-learn Random Forest fault inference, feature contribution breakdown, recommended maintenance actions, prediction history, and synthetic-dataset evaluation metrics.
4. **Alerts & Safety**: Incident queue with triggered parameter/threshold/observed value, acknowledge/resolve lifecycle, and deterministic Safety Decision Engine (`CONTINUE`, `WARNING`, `REDUCE_LOAD`, `EMERGENCY_STOP`).
5. **Asset Management**: Motor registry, installation metadata, threshold configuration (Admin), and safe asset deletion preserving historical telemetry.
6. **Reports**: Motor health, temperature, vibration, current & speed trends, recurring fault patterns, CSV export, and printable PDF report.
7. **System Diagnostics** *(Admin Only)*: Backend/MongoDB/ML/Simulator status, QNX 8.0 connection monitor (`SIMULATION` vs `QNX_LIVE`), runtime & audit logs, and optional Architecture View.
8. **Settings**: Operator profile, password change, notification preferences, and Admin user/role management.

---

## Technology Stack

- **Frontend**: React, Vite, TypeScript, Tailwind CSS, React Router, Lucide Icons, Recharts, React Flow, Socket.IO Client
- **Backend**: Node.js, Express.js, MongoDB, Mongoose, JWT, bcryptjs, Socket.IO, Zod
- **AI / ML**: Python, FastAPI, Uvicorn, NumPy, Pandas, Scikit-learn (`RandomForestClassifier`), Joblib
- **QNX Layer**: Native C (`qnx-engine/`), QNX SDP 8.0 `Makefile`, POSIX/QNX TCP/JSON IPC

---

## Installation & Startup

### 1. Configure Environment Variables
```bash
cp .env.example .env
```
Set a strong `JWT_SECRET` and `ADMIN_PASSWORD` in `.env` before running `npm run seed`.

### 2. Start MongoDB
Ensure MongoDB 8.2 is running on `mongodb://127.0.0.1:27017/qnx-roboguard`.

### 3. Prepare & Start Python AI/ML Service
```bash
cd ml-service
python -m venv venv
.\venv\Scripts\activate   # Windows
pip install -r requirements.txt
python scripts/prepare_dataset.py
python scripts/train_model.py
uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### 4. Start Express Backend & Seed Demo Data
```bash
cd backend
npm install
npm run seed   # Seeds 5 demo motors, telemetry, alerts, and admin user (if ADMIN_PASSWORD is set)
npm run dev
```

### 5. Start React Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

---

## Demonstration Scenarios & Manual-First Workflow

- **Manual-Data-First**: The sensor simulator is **stopped by default** (`SIMULATOR_AUTO_START=false`). Operators can enter real or test measurements directly in **Fleet Monitoring -> Add Sensor Reading** (stored permanently as `MANUAL`).
- **Optional Simulator**: Start/Pause/Stop the simulator in **Fleet Monitoring** to stream `SIMULATOR` readings. Administrators can clear simulated demo readings via **Clear Demo** without deleting `MANUAL` or `DEVICE` records.
- **Sample Test Inputs (`MTR-101`)**:
  - *Normal*: Vibration `1.5 mm/s`, Temp `45 °C`, Speed `1450 RPM`, Current `12 A` → Safety: `CONTINUE`
  - *Elevated*: Vibration `5.8 mm/s`, Temp `82 °C`, Speed `1450 RPM`, Current `24 A` → Safety: `REDUCE_LOAD` (vibration ≥ 5.0, temp ≥ 80.0, current ≥ 22.0)
  - *Critical*: Vibration `7.5 mm/s`, Temp `95 °C`, Speed `800 RPM`, Current `28 A` → Safety: `EMERGENCY_STOP` (vibration ≥ 7.0, temp ≥ 90.0, current ≥ 26.0)
- **Simulation vs. QNX Live**: On Windows, RoboGuard defaults to `SIMULATION` mode (host-side rule evaluation). The native C safety engine in `qnx-engine/` has **not** been compiled or executed on a QNX 8.0 kernel in this Windows environment. See [qnx-engine/README.md](qnx-engine/README.md) for QNX SDP 8.0 build and QEMU execution steps.
