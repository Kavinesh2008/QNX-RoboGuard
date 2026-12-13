# QNX 8.0 Native Safety Engine (`qnx-engine`)

> **Important Status Note**: This native C component is prepared for QNX SDP 8.0 compilation and QEMU/hardware execution. It has **not** been compiled or executed inside a QNX Neutrino RTOS kernel in this Windows workspace. While running on Windows, the backend operates in `SIMULATION` mode.

## Architecture & Isolation

- `include/safety_engine.h` & `src/safety_engine.c`: Deterministic safety rule evaluator (`CONTINUE`, `WARNING`, `REDUCE_LOAD`, `EMERGENCY_STOP`) with `CLOCK_MONOTONIC` latency measurement. QNX-specific headers (`<sys/neutrino.h>`, `<sys/utsname.h>`) are isolated behind `#ifdef __QNXNTO__`.
- `src/main.c`: Lightweight TCP server listening on port `9100` using newline-delimited JSON.
- `tests/test_safety_engine.c`: Portable C unit tests for all safety rules and fail-safe invalid-input handling.

## Communication Protocol (Backend <-> QNX Engine)

Transport: **TCP** (`QNX_HOST:QNX_PORT`, default `127.0.0.1:9100`), newline-delimited JSON.

### 1. Health / Version Ping
Request:
```json
{"command":"PING"}
```
Response:
```json
{"status":"OK","qnxVersion":"QNX 8.0.0 (x86_64)"}
```

### 2. Safety Evaluation
Request:
```json
{"command":"EVALUATE_SAFETY","motorId":"MTR-105","vibration":8.2,"temperature":94.0,"speed":1100,"current":28.0}
```
Response:
```json
{"motorId":"MTR-105","decision":"EMERGENCY_STOP","reason":"QNX Safety Rule: Critical envelope exceeded (vib=8.20, temp=94.0, curr=28.0).","processingLatencyMs":0.0142,"qnxVersion":"QNX 8.0.0 (x86_64)"}
```

## Building for QNX SDP 8.0

1. Source your QNX SDP 8.0 environment:
   ```bash
   source ~/qnx800/qnxsdp-env.sh
   ```
2. Build the native binary:
   ```bash
   cd qnx-engine/build
   make qnx
   ```
   (For ARM64 targets such as Raspberry Pi 4, pass `QNX_ARCH=gcc_ntoaarch64le`.)

## Running in QEMU & Connecting the Backend

1. Transfer `qnx-engine/build/bin/roboguard_qnx_engine` to your QNX 8.0 QEMU VM (e.g. via `scp` or shared image) and run:
   ```sh
   ./roboguard_qnx_engine 9100
   ```
2. Ensure QEMU forwards TCP port `9100` to the host (e.g. `-nic user,model=virtio-net-pci,hostfwd=tcp::9100-:9100`).
3. In `.env`, set `QNX_MODE=QNX_LIVE` (or switch to **QNX LIVE** in the QNX System Monitor UI) and click **Ping Native Engine**.
