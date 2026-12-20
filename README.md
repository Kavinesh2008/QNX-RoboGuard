 <div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:080D1B,45:123B72,100:00C6D7&height=250&section=header&text=QNX%20RoboGuard&fontSize=58&fontColor=FFFFFF&fontAlignY=38&desc=INTELLIGENT%20MONITORING%20%7C%20DETERMINISTIC%20SAFETY&descSize=15&descAlignY=60&animation=fadeIn" width="100%"/>

# 🔷 QNX RoboGuard

### AI-Powered Industrial Motor Predictive Maintenance & Real-Time Safety Monitoring Platform

**Intelligent Monitoring. Deterministic Safety.**

[![Live Application](https://img.shields.io/badge/LIVE-APPLICATION-00C6D7?style=for-the-badge&logo=vercel&logoColor=white)](https://qnx-roboguard.vercel.app/)
[![GitHub](https://img.shields.io/badge/GITHUB-SOURCE-181717?style=for-the-badge&logo=github)](https://github.com/Kavinesh2008/QNX-RoboGuard)
[![QNX](https://img.shields.io/badge/QNX-8.0-00599C?style=for-the-badge)](https://blackberry.qnx.com/)
[![License](https://img.shields.io/badge/LICENSE-MIT-2EA44F?style=for-the-badge)](LICENSE)

<br/>

<img src="https://github.com/user-attachments/assets/b87300ad-5043-4db6-a95a-27b63a0e07ed" width="95%" alt="QNX RoboGuard application preview"/>

<br/>

**An intelligent industrial monitoring solution combining machine learning, full-stack technologies, and native QNX development to help identify abnormal motor conditions and support safer industrial operations.**

</div>

---

## 🌐 Explore the Project

| Resource | Link |
|---|---|
| 🚀 Live Application | [qnx-roboguard.vercel.app](https://qnx-roboguard.vercel.app/) |
| 💻 GitHub Repository | [Kavinesh2008/QNX-RoboGuard](https://github.com/Kavinesh2008/QNX-RoboGuard) |
| 🎬 Project Demonstration | [Watch on YouTube](https://youtu.be/p2IkCX5bR3M) |
| 🔷 QNX Platform | [QNX Official Website](https://blackberry.qnx.com/) |

---

## 📌 Table of Contents

- [Overview](#-overview)
- [Problem Statement](#-problem-statement)
- [Our Solution](#-our-solution)
- [Key Features](#-key-features)
- [Application Showcase](#-application-showcase)
- [System Architecture](#-system-architecture)
- [How It Works](#-how-it-works)
- [Technology Stack](#-technology-stack)
- [QNX Native Safety Engine](#-qnx-native-safety-engine)
- [Machine Learning Approach](#-machine-learning-approach)
- [Project Structure](#-project-structure)
- [Installation and Setup](#-installation-and-setup)
- [Execution and Testing](#-execution-and-testing)
- [Future Enhancements](#-future-enhancements)
- [Challenges and Learnings](#-challenges-and-learnings)
- [Disclaimer](#-disclaimer)
- [License](#-license)
- [Developer](#-developer)

---

## 🚀 Overview

Industrial motors are essential components in manufacturing plants, production facilities, and automated systems. Unexpected motor abnormalities can lead to equipment damage, production interruptions, and increased maintenance costs.

**QNX RoboGuard** is an AI-powered industrial motor monitoring and predictive maintenance platform designed to analyze motor operating parameters, identify potentially abnormal conditions, and provide safety-related information to operators.

The platform combines:

- A modern web-based monitoring interface.
- A Node.js backend and MongoDB database.
- A Python-based machine learning service.
- A native C safety engine developed using QNX SDP 8.0.
- QNX Neutrino RTOS execution verified using QEMU.

The goal is to bring intelligent condition monitoring and deterministic safety-oriented decision logic into one modular platform.

---

## ⚠️ Problem Statement

Traditional motor monitoring approaches can face several challenges:

- Abnormal motor conditions may go unnoticed.
- Manual monitoring can be time-consuming.
- Sensor information may be scattered across different systems.
- Maintenance decisions may depend heavily on manual inspection.
- Operators need clear and understandable safety information.

A monitoring solution should help operators understand motor conditions, identify unusual readings, and receive actionable diagnostic information.

## 💡 Our Solution

QNX RoboGuard introduces an integrated monitoring platform that combines machine learning-based condition analysis with a separately developed native safety engine.

The system focuses on four important motor parameters:

| Parameter | Purpose |
|---|---|
| 🌡️ Temperature | Identifies abnormal temperature conditions |
| 📳 Vibration | Helps identify unusual mechanical vibration |
| ⚙️ RPM | Monitors rotational speed |
| ⚡ Current | Observes electrical current variations |

Based on the available readings, the platform provides motor condition predictions and safety-related decisions.

---

## ✨ Key Features

### 📊 1. Intelligent Monitoring Dashboard

- Centralized motor monitoring interface.
- Overview of motor health and system information.
- Organized operational information for users.
- Easy-to-understand visual presentation.

### ⚙️ 2. Motor Fleet Monitoring

- Monitor important motor parameters.
- Enter sensor readings for analysis.
- Organize motor-related information.
- Identify potentially abnormal operating conditions.

### 🧠 3. AI-Powered Motor Diagnosis

- Python-based machine learning service.
- Random Forest classification model.
- Motor condition prediction using sensor parameters.
- Diagnostic results presented through the application.

### 🚨 4. Safety Decision Engine

The native safety engine evaluates operating conditions and supports four safety decision categories:

| Decision | Meaning |
|---|---|
| 🟢 `CONTINUE` | Continue normal operation |
| 🟡 `WARNING` | Indicate a potentially abnormal condition |
| 🟠 `REDUCE_LOAD` | Recommend reducing the operating load |
| 🔴 `EMERGENCY_STOP` | Indicate an emergency-stop decision |

### 🔐 5. User Authentication

- User authentication.
- Operator and administrator roles.
- Role-based application access.

### 📁 6. Asset Management

- Organize motor-related assets.
- Maintain structured equipment information.
- Support monitoring and administration workflows.

### 📈 7. Reports and System Settings

- Monitoring-related reports.
- Application configuration interface.
- Organized system information.

---

## 🖥️ Application Showcase

<div align="center">

### Experience the QNX RoboGuard Interface

</div>

<table>
<tr>
<td width="50%" align="center">

### 📊 Dashboard

<img src="https://github.com/user-attachments/assets/90a1862b-618d-414f-9361-daff800cfe3e" width="100%" alt="QNX RoboGuard dashboard"/>

Centralized overview of motor monitoring and system information.

</td>
<td width="50%" align="center">

### ⚙️ Motor Monitoring

<img src="https://github.com/user-attachments/assets/caa1c25c-4619-4010-ba5c-364a9518a9e7" width="100%" alt="Motor monitoring interface"/>

Monitoring of temperature, vibration, RPM, and current.

</td>
</tr>
<tr>
<td width="50%" align="center">

### 🧠 AI Diagnosis

<img src="https://github.com/user-attachments/assets/ca0e6b69-0323-4f39-ad8a-7a17eddcf02d" width="100%" alt="AI diagnosis interface"/>

Machine learning-based motor condition analysis.

</td>
<td width="50%" align="center">

### 🚨 Safety Monitoring

<img src="https://github.com/user-attachments/assets/348a1143-8d06-442b-8e8b-8166a7480762" width="100%" alt="Safety monitoring interface"/>

Safety-related decisions and operator alerts.

</td>
</tr>
</table>

---

## 🏗️ System Architecture

<div align="center">

### Modular Architecture — From Web Monitoring to Native QNX Execution

</div>

QNX RoboGuard is organized into separate layers to support maintainability, scalability, and independent component development.

```mermaid
flowchart TB

    USER["👤 OPERATOR / ADMINISTRATOR"]

    subgraph PRESENTATION["🌐 PRESENTATION LAYER"]
        FRONT["React + Vite + TypeScript"]
        DASH["Monitoring Dashboard"]
        FRONT --> DASH
    end

    subgraph APPLICATION["⚙️ APPLICATION LAYER"]
        API["Node.js + Express REST API"]
        AUTH["Authentication & Authorization"]
        API --> AUTH
    end

    subgraph DATABASE["🗄️ DATA LAYER"]
        DB[("MongoDB Atlas")]
        USERS["User Records"]
        MOTORS["Motor Information"]
        RECORDS["Application Records"]
        DB --- USERS
        DB --- MOTORS
        DB --- RECORDS
    end

    subgraph MACHINELEARNING["🧠 MACHINE LEARNING LAYER"]
        FAST["Python FastAPI"]
        RF["Random Forest Model"]
        RESULT["Motor Condition Prediction"]
        FAST --> RF --> RESULT
    end

    subgraph REALTIME["🔷 QNX NATIVE SAFETY ENGINE"]
        C["Native C Application"]
        EVAL["Safety Evaluation Logic"]
        DEC["CONTINUE | WARNING<br/>REDUCE_LOAD | EMERGENCY_STOP"]
        C --> EVAL --> DEC
    end

    USER --> FRONT
    DASH <-->|"HTTP / REST"| API
    API <-->|"Database Operations"| DB
    API <-->|"ML Requests"| FAST

    style PRESENTATION fill:#102B46,stroke:#00D9FF,color:#FFFFFF
    style APPLICATION fill:#142D42,stroke:#2D9CDB,color:#FFFFFF
    style DATABASE fill:#173A32,stroke:#20C997,color:#FFFFFF
    style MACHINELEARNING fill:#28204A,stroke:#A78BFA,color:#FFFFFF
    style REALTIME fill:#172B50,stroke:#00BFFF,color:#FFFFFF
```

### Architecture Components

| Layer | Technology | Responsibility |
|---|---|---|
| Presentation | React, Vite, TypeScript | User interface and monitoring |
| Application | Node.js, Express | API and application logic |
| Database | MongoDB Atlas | Persistent application data |
| Machine Learning | Python, FastAPI, Scikit-learn | Motor condition prediction |
| Native Safety | C, QNX Neutrino RTOS | Independent safety evaluation |
| Virtualization | QEMU | QNX execution environment |

> **Important:** The web application, machine learning service, and native QNX safety engine are developed as separate components. The QNX engine has been independently compiled and executed in QEMU. Cloud-to-QNX communication is not yet integrated.

---

## 🔄 How It Works

<div align="center">

### From Motor Sensor Readings to Safety Information

</div>

```mermaid
flowchart TD
    A["📥 Motor Sensor Parameters"] --> B["Temperature • Vibration<br/>RPM • Current"]
    B --> C["⚙️ Application Backend"]
    C --> D["🧠 Machine Learning Service"]
    D --> E["📊 Motor Condition Prediction"]
    E --> F["🖥️ Monitoring Dashboard"]

    G["🔷 Native QNX C Engine"] --> H["Safety Evaluation"]
    H --> I["🛡️ Safety Decision"]
    I --> J["CONTINUE / WARNING<br/>REDUCE_LOAD / EMERGENCY_STOP"]

    style A fill:#123B72,stroke:#00D9FF,color:#FFFFFF
    style D fill:#28204A,stroke:#A78BFA,color:#FFFFFF
    style G fill:#172B50,stroke:#00BFFF,color:#FFFFFF
    style J fill:#173A32,stroke:#20C997,color:#FFFFFF
```

**Workflow explanation:**

1. Motor operating parameters are provided for analysis.
2. The application backend processes application requests.
3. The machine learning service analyzes the supplied parameters.
4. The model produces a motor condition prediction.
5. The application presents the diagnostic information.
6. Separately, the native QNX C engine evaluates safety conditions and produces its safety decision.

---

## 🧰 Technology Stack

<div align="center">

### Technologies and Tools Used

</div>

| Category | Technologies |
|---|---|
| Frontend | React, Vite, TypeScript, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Machine Learning | Python, FastAPI, Scikit-learn |
| ML Algorithm | Random Forest Classifier |
| Native Development | C Programming |
| Real-Time Operating System | QNX Neutrino RTOS 8.0.0 |
| QNX Development | QNX SDP 8.0, QNX `qcc` |
| Virtualization | QEMU |
| Deployment | Vercel, Render |
| Version Control | Git, GitHub |

<div align="center">

<img src="https://skillicons.dev/icons?i=react,vite,ts,tailwind,nodejs,express,mongodb,python,c,git,github&perline=6" alt="Technology stack icons"/>

</div>

---

## 🔷 QNX Native Safety Engine

### Bringing Native C Development to QNX Neutrino RTOS

A major technical component of QNX RoboGuard is its native C safety engine developed using **QNX Software Development Platform 8.0**.

The engine was compiled with the QNX toolchain and successfully executed inside a QNX Neutrino RTOS 8.0.0 environment running through QEMU.

### Implementation Highlights

- Native C application development.
- QNX SDP 8.0 toolchain configuration.
- Compilation using the QNX `qcc` compiler.
- TCP socket server implementation.
- JSON-based request handling.
- Motor safety evaluation logic.
- Execution inside a QNX virtualized environment.

### QNX Execution Proof

<div align="center">

**QNX ROBOGUARD — NATIVE ENGINE RUNNING**

```text
[QNX RoboGuard Engine]
Listening on port 9100 (QNX 8.0.0 (x86pc))
```

</div>

### Native Source Components

| File | Description |
|---|---|
| `main.c` | TCP server and JSON request handling |
| `safety_engine.c` | Core safety evaluation logic |
| `safety_engine.h` | Safety engine interfaces |
| `test_safety_engine.c` | Safety engine tests |
| `Makefile` | QNX build configuration |

### Build the Native Engine

Activate the QNX SDP environment:

```powershell
cmd.exe /k "C:\Users\kavin\qnx800\qnxsdp-env.bat"
```

Navigate to the native engine build directory:

```bash
cd qnx-engine/build
```

Compile the QNX application:

```bash
make qnx
```

After compiling, transfer the generated executable into the running QNX environment and execute it there.

**Verified result:** The native engine successfully started inside QNX and listened on TCP port `9100`.

---

## 🧠 Machine Learning Approach

QNX RoboGuard includes a Python-based machine learning service built using FastAPI and Scikit-learn.

### Model Information

| Attribute | Details |
|---|---|
| Algorithm | Random Forest Classifier |
| Framework | Scikit-learn |
| Service | FastAPI |
| Input Features | Temperature, Vibration, RPM, Current |
| Training Data | Synthetic motor sensor dataset |
| Training Samples | 2,400 synthetic samples |

### Machine Learning Workflow

```mermaid
flowchart LR
    A["Motor Sensor Data"] --> B["Data Preparation"]
    B --> C["Random Forest Model"]
    C --> D["Condition Prediction"]
    D --> E["Application Display"]
```

The model is trained using synthetic sensor data to demonstrate the motor condition classification workflow.

**Note:** The current model is a prototype trained on synthetic data. Its results should not be interpreted as validated real-world industrial predictive accuracy.

---

## 📂 Project Structure

```text
QNX-RoboGuard/
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── ...
│
├── backend/
│   ├── Schemas/
│   ├── Routes/
│   ├── Controllers/
│   ├── index.js
│   └── ...
│
├── ml-service/
│   ├── model/
│   ├── ...
│
├── qnx-engine/
│   ├── include/
│   │   └── safety_engine.h
│   │
│   ├── src/
│   │   ├── main.c
│   │   └── safety_engine.c
│   │
│   ├── tests/
│   │   └── test_safety_engine.c
│   │
│   └── build/
│       └── Makefile
│
├── LICENSE
└── README.md
```

*The structure above presents the main project components; individual folders may contain additional implementation files.*

---

## ⚡ Installation and Setup

### Prerequisites

Before running the project, ensure that you have:

- Node.js and npm.
- Python 3.x.
- MongoDB Atlas account or a MongoDB instance.
- QNX SDP 8.0 for native engine compilation.
- QEMU for the QNX virtual machine.
- Git.

### 1. Clone the Repository

```bash
git clone https://github.com/Kavinesh2008/QNX-RoboGuard.git
```

```bash
cd QNX-RoboGuard
```

### 2. Set Up the Frontend

```bash
cd frontend
npm install
npm run dev
```

### 3. Set Up the Backend

Open another terminal:

```bash
cd backend
npm install
```

Configure the required environment variables and MongoDB connection settings, then start the backend using its configured application start command.

### 4. Set Up the Machine Learning Service

Navigate to the machine learning service directory:

```bash
cd ml-service
```

Install the Python dependencies listed in the project's dependency file and start the FastAPI application using its configured entry point.

### 5. Build the QNX Engine

Configure QNX SDP 8.0, activate its development environment, and run:

```bash
cd qnx-engine/build
make qnx
```

Boot QNX inside QEMU, transfer the compiled executable to the QNX environment, and run it.

---

## 🧪 Execution and Testing

The project has been developed and tested across different environments.

| Component | Verification |
|---|---|
| React frontend | Application deployed on Vercel |
| Node.js backend | Backend deployed on Render |
| MongoDB | MongoDB Atlas integration |
| ML service | Python FastAPI and Random Forest implementation |
| QNX engine | Compiled using QNX SDP 8.0 |
| QNX runtime | Executed inside QNX 8.0.0 using QEMU |
| Native server | Successfully started and listened on port 9100 |

### Demonstration

<div align="center">

[![Watch QNX RoboGuard Demo](https://img.youtube.com/vi/p2IkCX5bR3M/maxresdefault.jpg)](https://youtu.be/p2IkCX5bR3M)

**▶ Watch the Complete Project Demonstration**

</div>

---

## 🚀 Future Enhancements

QNX RoboGuard is designed as a foundation for further development.

Potential future improvements include:

- 🔌 Integration with real industrial motor sensors.
- 📡 Live sensor data acquisition through IoT devices.
- 🔷 Integration between the cloud backend and native QNX engine.
- 📈 More extensive training using real industrial motor datasets.
- 🧠 Advanced anomaly detection and predictive analytics.
- 📊 Historical motor performance analysis.
- 🔔 Real-time notifications and monitoring alerts.
- 🏭 Deployment and validation in controlled industrial environments.

---

## 💡 Challenges and Learnings

Developing QNX RoboGuard provided practical experience across multiple areas of software and systems engineering.

### Technical Challenges

- Building a full-stack application with multiple services.
- Integrating machine learning into a web application.
- Configuring the QNX development environment.
- Compiling native C applications using the QNX toolchain.
- Booting QNX Neutrino RTOS using QEMU.
- Understanding native TCP socket communication and JSON request handling.
- Deploying and managing application services.

### Key Learnings

- Full-stack application development.
- REST API development and database integration.
- Machine learning model development.
- Native C programming.
- Real-time operating system fundamentals.
- Virtual machine configuration and testing.
- Software architecture and modular development.

---

## ⚠️ Disclaimer

QNX RoboGuard is an educational and prototype project.

The machine learning model uses synthetic training data, and its predictions have not been validated for real-world industrial use. The native QNX safety engine has been independently executed in QEMU; it is not currently integrated with the cloud backend or connected to a physical motor.

The application is not a certified industrial safety system and must not be used as a replacement for validated industrial protection equipment or safety procedures.

---

## 📜 License

This project is licensed under the **MIT License**.

See the [LICENSE](LICENSE) file for details.

---

## 👨‍💻 Developer

<div align="center">

### Kavinesh M

**Individual Project Developer**

Computer Science and Engineering

Interested in Artificial Intelligence, Full-Stack Development, Robotics, and Real-Time Systems.

<br/>

[![GitHub](https://img.shields.io/badge/GitHub-Kavinesh2008-181717?style=for-the-badge&logo=github)](https://github.com/Kavinesh2008)
[![Project Repository](https://img.shields.io/badge/Project-QNX--RoboGuard-00C6D7?style=for-the-badge&logo=github)](https://github.com/Kavinesh2008/QNX-RoboGuard)
[![Live Demo](https://img.shields.io/badge/Live-Demo-6C63FF?style=for-the-badge&logo=vercel)](https://qnx-roboguard.vercel.app/)

</div>

---

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:00C6D7,50:123B72,100:080D1B&height=150&section=footer&text=Intelligent%20Monitoring.%20Deterministic%20Safety.&fontSize=19&fontColor=FFFFFF&animation=fadeIn" width="100%"/>

**Thank you for exploring QNX RoboGuard!**

⭐ If you find this project interesting, consider giving the repository a star.

</div>
