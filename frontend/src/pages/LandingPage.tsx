import React from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  Cpu,
  Network,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LandingPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#090B0E] text-[#F1F5F9]">
      {/* Top Navbar */}
      <header className="border-b border-[#222834] bg-[#090B0E]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="glow-orange-sm flex h-9 w-9 items-center justify-center rounded-lg bg-[#FF6B1A] font-mono text-sm font-black text-white">
              RG
            </div>
            <div>
              <span className="text-base font-bold tracking-wide text-white">QNX ROBOGUARD</span>
              <span className="ml-2 hidden rounded border border-[#222834] bg-[#141820] px-2 py-0.5 font-mono text-[10px] text-cyan-400 sm:inline">
                QNX 8.0 + AI
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to={user ? '/app' : '/login'}
              className="rounded-lg border border-[#222834] bg-[#141820] px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-[#FF6B1A]/50 hover:text-white"
            >
              {user ? 'Open Workspace' : 'Sign In'}
            </Link>
            {!user && (
              <Link
                to="/register"
                className="rounded-lg bg-[#FF6B1A] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#ff7f3a]"
              >
                Get Started
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-industrial-grid relative overflow-hidden border-b border-[#222834] py-20 lg:py-28">
        <div className="pointer-events-none absolute top-0 left-1/2 h-96 w-[700px] -translate-x-1/2 rounded-full bg-[#FF6B1A]/10 blur-[120px]" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#FF6B1A]/35 bg-[#FF6B1A]/10 px-3 py-1 font-mono text-xs text-[#FF8A47]">
              <Zap className="h-3.5 w-3.5" />
              PREDICTIVE MAINTENANCE &amp; DETERMINISTIC SAFETY
            </div>
            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Autonomous Motor Health &amp;{' '}
              <span className="text-[#FF6B1A]">QNX 8.0</span> Safety Control
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-slate-300">
              QNX RoboGuard unifies real-time industrial sensor telemetry, Scikit-learn Random
              Forest fault prediction, and a dedicated QNX 8.0 native C/C++ safety decision
              engine to protect robotic actuators before catastrophic failure occurs.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to={user ? '/app' : '/login'}
                className="glow-orange-sm inline-flex items-center gap-2 rounded-xl bg-[#FF6B1A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#ff7f3a]"
              >
                {user ? 'Launch Command Center' : 'Sign In to Control Center'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#architecture"
                className="inline-flex items-center gap-2 rounded-xl border border-[#2A3140] bg-[#141820] px-6 py-3 text-sm font-semibold text-slate-200 transition hover:border-cyan-500/50 hover:text-white"
              >
                Explore Architecture
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10">
          <span className="font-mono text-xs font-semibold tracking-widest text-[#FF6B1A] uppercase">
            Platform Capabilities
          </span>
          <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
            Engineered for Industrial Reliability
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: Activity,
              title: 'Live Multi-Sensor Telemetry',
              desc: 'Stream vibration, stator temperature, RPM speed, and phase current over Socket.IO with configurable fault simulation and replay.',
              accent: 'text-[#FF6B1A]',
            },
            {
              icon: BrainCircuit,
              title: 'AI Fault Classification',
              desc: 'Python FastAPI + Scikit-learn Random Forest classifies motor health, outputs confidence scores, and explains feature contributions.',
              accent: 'text-cyan-400',
            },
            {
              icon: Cpu,
              title: 'QNX 8.0 Safety Engine',
              desc: 'Dedicated native C/C++ safety layer evaluates deterministic rules (CONTINUE, WARNING, REDUCE_LOAD, EMERGENCY_STOP) with clear Simulation vs. QNX Live separation.',
              accent: 'text-emerald-400',
            },
            {
              icon: Network,
              title: 'Interactive Device Topology',
              desc: 'Inspect controller, QNX engine, AI service, backend, and motor node connections with live state indicators and node diagnostics.',
              accent: 'text-cyan-400',
            },
            {
              icon: ShieldCheck,
              title: 'Alert & Incident Lifecycle',
              desc: 'Automated threshold and AI-triggered alerts with severity triage, acknowledgement, resolution workflows, and maintenance guidance.',
              accent: 'text-amber-400',
            },
            {
              icon: Zap,
              title: 'Historical Analytics & Export',
              desc: 'Track fleet health trends, fault distributions, and export audit-ready CSV & printable PDF maintenance reports.',
              accent: 'text-[#FF6B1A]',
            },
          ].map((cap) => {
            const Icon = cap.icon;
            return (
              <div
                key={cap.title}
                className="bg-industrial-card rounded-2xl p-6 transition hover:border-[#343E52]"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#222834] bg-[#1A1F29]">
                  <Icon className={`h-5 w-5 ${cap.accent}`} />
                </div>
                <h3 className="mt-4 text-lg font-semibold text-white">{cap.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{cap.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Architecture Overview */}
      <section id="architecture" className="border-t border-[#222834] bg-[#0D1015] py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10">
            <span className="font-mono text-xs font-semibold tracking-widest text-cyan-400 uppercase">
              System Architecture
            </span>
            <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
              Four-Tier Industrial Control Pipeline
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            {[
              {
                step: '01',
                title: 'Sensor & Simulator Tier',
                detail: 'Vibration, Temp, Speed, Current streams with configurable fault injection & physical sensor ingestion API.',
              },
              {
                step: '02',
                title: 'Node.js & MongoDB Core',
                detail: 'Express REST APIs, JWT RBAC auth, Socket.IO real-time bus, and indexed MongoDB time-series & event storage.',
              },
              {
                step: '03',
                title: 'Python ML Service',
                detail: 'FastAPI microservice running Random Forest fault classification with real evaluation metrics and feature attribution.',
              },
              {
                step: '04',
                title: 'QNX 8.0 Native Engine',
                detail: 'Native C/C++ real-time safety evaluator connected via structured adapter interface (Simulation vs. QNX Live Mode).',
              },
            ].map((tier) => (
              <div
                key={tier.step}
                className="rounded-2xl border border-[#222834] bg-[#141820] p-5"
              >
                <div className="font-mono text-xs font-bold text-[#FF6B1A]">TIER {tier.step}</div>
                <h3 className="mt-2 text-base font-semibold text-white">{tier.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">{tier.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-[#222834] py-8 text-center text-xs text-slate-500">
        QNX RoboGuard — Industrial Predictive Maintenance &amp; Real-Time Safety Platform
      </footer>
    </div>
  );
};
