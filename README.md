
# 🚀 QNX RoboGuard

### AI-Powered Industrial Motor Predictive Maintenance & Real-Time Safety Monitoring Platform

**Intelligent Monitoring. Deterministic Safety.**

[🌐 EXPLORE LIVE APPLICATION](https://qnx-roboguard.vercel.app/) | [💻 GITHUB REPOSITORY](https://github.com/Kavinesh2008/QNX-RoboGuard)

![React](https://img.shields.io/badge/React-Vite-blue?style=for-the-badge&logo=react)
![Node.js](https://img.shields.io/badge/Node.js-Backend-green?style=for-the-badge&logo=node.js)
![Python](https://img.shields.io/badge/Python-FastAPI-yellow?style=for-the-badge&logo=python)
![ML](https://img.shields.io/badge/ML-Random_Forest-orange?style=for-the-badge)
![QNX](https://img.shields.io/badge/QNX-8.0-purple?style=for-the-badge)
![C](https://img.shields.io/badge/Language-C-blue?style=for-the-badge&logo=c)

---

## 🖼️ Project Preview

![QNX RoboGuard Overview](https://github.com/user-attachments/assets/b87300ad-5043-4db6-a95a-27b63a0e07ed)

---

## 🌟 About the Project

**QNX RoboGuard** is an AI-powered industrial motor monitoring and predictive safety platform designed to identify abnormal motor conditions and support intelligent safety decisions.

I developed this individual project to explore how Artificial Intelligence, native C programming and the QNX Neutrino Real-Time Operating System can work together in an industrial safety application.

### Motor Parameters

| Parameter | Purpose |
|---|---|
| 🌡️ Temperature | Detects abnormal motor heating |
| 📳 Vibration | Identifies unusual mechanical vibrations |
| ⚙️ Speed | Monitors rotational speed (RPM) |
| ⚡ Current | Tracks electrical current consumption |

---

## 🌐 Live Application

[![Open Live Demo](https://img.shields.io/badge/OPEN_LIVE_DEMO-QNX_ROBOGUARD-00BFFF?style=for-the-badge&logo=vercel&logoColor=white)](https://qnx-roboguard.vercel.app/)

**Live URL:** https://qnx-roboguard.vercel.app/

| Service | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| ML Service | Render |
| Database | MongoDB Atlas |

> **Deployment note:** The frontend is deployed. Cloud ML integration is still being validated. The recorded local demonstration shows the working application.

---

## 🏗️ System Architecture

The platform uses a modular architecture combining a web dashboard, backend APIs, machine learning and a native QNX safety engine.

```text
                  OPERATOR
                     |
                     v
              REACT FRONTEND
                     |
                     v
             NODE.JS BACKEND
                /        \
               v          v
         MONGODB ATLAS   PYTHON FASTAPI
                              |
                              v
                       RANDOM FOREST
                              |
                              v
                    MOTOR PREDICTION

              QNX NATIVE C ENGINE
                       |
                       v
              SAFETY EVALUATION
                       |
                       v
              SAFETY DECISIONS
```

**Technology Components**

| Component | Technology |
|---|---|
| Frontend | React, Vite, TypeScript, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Machine Learning | Python, FastAPI, Scikit-learn |
| ML Algorithm | Random Forest |
| Native Safety Engine | C |
| Real-Time Operating System | QNX 8.0.0 |
| Virtualization | QEMU |
| Deployment | Vercel, Render |

---

## ⚡ Key Features

### 01. Industrial Motor Monitoring
- Monitor temperature, vibration, speed and current.
- Enter sensor readings manually.
- View motor conditions through an interactive dashboard.

### 02. AI-Powered Motor Diagnostics
- Random Forest classification model.
- Motor condition prediction.
- Identification of potentially abnormal operating conditions.

### 03. QNX Native Safety Engine

A native C safety engine developed using the QNX SDP 8.0 toolchain.

**Safety Decisions**

| Decision | Description |
|---|---|
| `CONTINUE` | Operating conditions acceptable |
| `WARNING` | Abnormal conditions detected |
| `REDUCE_LOAD` | Reduce operating load |
| `EMERGENCY_STOP` | Emergency safety action |

### 04. Alerts and Monitoring
- Safety alerts.
- Motor condition information.
- Operator-focused monitoring interface.

### 05. Role-Based Access
- Operator dashboard.
- Administrator dashboard and system management.

---

## 🖥️ Application Gallery

### 📊 Dashboard

![QNX RoboGuard Dashboard](https://github.com/user-attachments/assets/90a1862b-618d-414f-9361-daff800cfe3e)

### ⚙️ Motor Monitoring

![Motor Monitoring](https://github.com/user-attachments/assets/caa1c25c-4619-4010-ba5c-364a9518a9e7)

### 🧠 AI Diagnostics

![AI Motor Diagnostics](https://github.com/user-attachments/assets/ca0e6b69-0323-4f39-ad8a-7a17eddcf02d)

### 🚨 Safety Alerts

![Safety Alerts](https://github.com/user-attachments/assets/348a1143-8d06-442b-8e8b-8166a7480762)

---

## 🧠 Machine Learning

The ML service uses a **Random Forest classifier** trained using synthetic motor sensor data.

**Model input parameters:**
- Temperature
- Vibration
- Speed
- Current

The model has been evaluated using a held-out synthetic dataset. Real-world industrial validation remains future work.

---

## 🔧 QNX 8.0 Native Development

One of my biggest achievements in this project was successfully executing my own native C safety engine inside **QNX 8.0.0 running in QEMU**.

### Development Environment
- QNX SDP 8.0
- QNX x86_64 BSP
- QEMU virtualization
- Native C toolchain

### Verified Implementation
- Configured and booted QNX 8.0.0.
- Compiled the native safety engine using the QNX toolchain.
- Transferred the executable into the QNX environment.
- Executed the native application inside QNX.
- Started the TCP/JSON server on port `9100`.

**Execution Confirmation**

```text
[QNX RoboGuard Engine]
Listening on port 9100 (QNX 8.0.0 (x86pc))
```

The native engine execution was verified independently. Backend-to-QNX TCP communication is not yet integrated.

---

## 🔄 Application Workflow

```text
MOTOR SENSOR READINGS
          |
          v
    BACKEND PROCESSING
          |
     +----+-----+
     |          |
     v          v
  ML SERVICE  SAFETY ENGINE
     |          |
     v          v
  CONDITION   SAFETY
  PREDICTION  DECISION
     |          |
     +----+-----+
          |
          v
   DASHBOARD RESULTS
          |
          v
   OPERATOR MONITORING
```

> The QNX engine is currently verified as a separate native component. The complete cloud-to-QNX workflow remains under development.

---

## 📚 What I Learned

Through this individual project, I gained practical experience in:

- Full-stack application development.
- Artificial Intelligence and Machine Learning.
- Native C programming.
- QNX Neutrino Real-Time Operating System.
- Cross-compilation and system-level debugging.
- QEMU virtualization.
- REST API development.
- Cloud deployment and integration.

---

## 🔮 Future Roadmap

- [ ] Complete backend-to-QNX TCP integration.
- [ ] Integrate real-time motor sensor data.
- [ ] Improve the ML model using real industrial datasets.
- [ ] Connect physical motor sensors.
- [ ] Expand predictive maintenance capabilities.
- [ ] Evaluate system reliability and response time.

---

## 👨‍💻 Developer

**Kavinesh M**

Individual Developer | Computer Science and Engineering

- GitHub: [Kavinesh2008](https://github.com/Kavinesh2008)
- Project Repository: [QNX RoboGuard](https://github.com/Kavinesh2008/QNX-RoboGuard)
- Live Application: [QNX RoboGuard](https://qnx-roboguard.vercel.app/)

---

**🚀 QNX RoboGuard**

*Intelligent Monitoring. Deterministic Safety.*
