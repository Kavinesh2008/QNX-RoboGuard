# QNX RoboGuard — System Architecture

## 1. High-Level Overview

QNX RoboGuard is structured as a decoupled four-tier industrial monitoring and safety architecture:

- **Tier 1 — Operator & Admin Frontend (`frontend/`)**: React + TypeScript + Tailwind CSS UI organized around operator workflows (Overview, Fleet Monitoring, AI Diagnostics, Alerts & Safety, Asset Management, Reports) with restricted Administrator views (System Diagnostics, Architecture View, User Role Management).
- **Tier 2 — Express.js Backend & Real-Time Bus (`backend/`)**: REST APIs with Zod validation, JWT authentication, RBAC (`operator` vs `admin`), JWT-authenticated Socket.IO telemetry stream, multi-motor fault simulator, and MongoDB persistence.
- **Tier 3 — Python AI/ML Service (`ml-service/`)**: FastAPI microservice running a Scikit-learn `RandomForestClassifier` trained on a synthetic physical-regime demonstration dataset.
- **Tier 4 — QNX 8.0 Native Safety Engine (`qnx-engine/`)**: Deterministic C safety rule evaluator (`CONTINUE`, `WARNING`, `REDUCE_LOAD`, `EMERGENCY_STOP`) isolated behind `qnxAdapter.js`.

## 2. Simulation vs. QNX Live Separation

`backend/services/qnxAdapter.js` enforces strict separation:
- **`SIMULATION` mode**: Evaluates deterministic safety rules on the Node.js host for demonstration when QNX 8.0 hardware/QEMU is not attached. `qnxVersion` is `null` and `latencyMs` is `null`.
- **`QNX_LIVE` mode**: Connects over TCP (`QNX_HOST:QNX_PORT`) to `qnx-engine` running inside QNX Neutrino RTOS 8.0. If unreachable, it returns `503` and marks the QNX node unavailable rather than faking execution.
