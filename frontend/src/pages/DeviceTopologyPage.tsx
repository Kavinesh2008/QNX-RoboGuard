import React, { useCallback, useEffect, useMemo, useState } from 'react';
import ReactFlow, {
  Background,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { BrainCircuit, Cpu, HardDrive, Network, RefreshCw, Server, X } from 'lucide-react';
import { api } from '../services/api';
import { getSocket } from '../services/socket';
import type { Motor, SensorReading, SystemHealthStatus } from '../types';
import { StatusBadge } from '../components/StatusBadge';

interface TopologyNodeData {
  label: string;
  subtitle: string;
  kind: 'controller' | 'backend' | 'ml' | 'qnx' | 'motor';
  status: string;
  metrics?: Record<string, string | number>;
  motor?: Motor;
}

const NODE_BORDER: Record<string, string> = {
  HEALTHY: 'border-emerald-500/60 shadow-[0_0_16px_rgba(16,185,129,0.18)]',
  ONLINE: 'border-cyan-500/60 shadow-[0_0_16px_rgba(6,182,212,0.18)]',
  CONNECTED: 'border-cyan-500/60 shadow-[0_0_16px_rgba(6,182,212,0.18)]',
  QNX_LIVE: 'border-cyan-400/80 shadow-[0_0_20px_rgba(6,182,212,0.28)]',
  SIMULATION: 'border-[#FF6B1A]/70 shadow-[0_0_16px_rgba(255,107,26,0.2)]',
  WARNING: 'border-amber-500/70 shadow-[0_0_18px_rgba(245,158,11,0.22)]',
  CRITICAL: 'border-red-500/80 shadow-[0_0_20px_rgba(239,68,68,0.28)]',
  OFFLINE: 'border-slate-600/60',
  UNAVAILABLE: 'border-red-500/60',
};

const IndustrialNode: React.FC<NodeProps<TopologyNodeData>> = ({ data, selected }) => {
  const Icon =
    data.kind === 'controller'
      ? Network
      : data.kind === 'backend'
      ? Server
      : data.kind === 'ml'
      ? BrainCircuit
      : data.kind === 'qnx'
      ? Cpu
      : HardDrive;

  const borderStyle = NODE_BORDER[data.status] || NODE_BORDER.OFFLINE;

  return (
    <div
      className={`min-w-[200px] rounded-xl border bg-[#12161F]/95 px-3.5 py-3 text-left transition ${borderStyle} ${
        selected ? 'ring-2 ring-[#FF6B1A]' : ''
      }`}
    >
      <Handle type="target" position={Position.Top} className="!bg-cyan-400" />
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-cyan-400" />
          <span className="font-mono text-xs font-bold text-white">{data.label}</span>
        </div>
        <StatusBadge status={data.status} />
      </div>
      <div className="mt-1 truncate text-[11px] text-slate-400">{data.subtitle}</div>
      {data.motor?.latestReading && (
        <div className="mt-2 flex items-center justify-between border-t border-[#222834] pt-1.5 font-mono text-[10px] text-slate-300 tabular-nums">
          <span>{data.motor.latestReading.temperature.toFixed(1)}°C</span>
          <span>{data.motor.latestReading.vibration.toFixed(2)} mm/s</span>
          <span>{data.motor.healthScore}%</span>
        </div>
      )}
      <Handle type="source" position={Position.Bottom} className="!bg-[#FF6B1A]" />
    </div>
  );
};

const nodeTypes = { industrial: IndustrialNode };

const TopologyInner: React.FC = () => {
  const { fitView } = useReactFlow();
  const [motors, setMotors] = useState<Motor[]>([]);
  const [systemStatus, setSystemStatus] = useState<SystemHealthStatus | null>(null);
  const [selectedNode, setSelectedNode] = useState<TopologyNodeData | null>(null);

  const loadTopologyData = async () => {
    try {
      const [mRes, diagRes] = await Promise.all([api.getMotors(), api.getSystemDiagnostics()]);
      setMotors(mRes.motors || []);
      setSystemStatus(diagRes || null);
    } catch {
      // handled gracefully
    }
  };

  useEffect(() => {
    loadTopologyData();
  }, []);

  useEffect(() => {
    const socket = getSocket();
    const onSensorUpdate = (payload: {
      reading: SensorReading;
      motorStatus: any;
      healthScore: number;
    }) => {
      const r = payload.reading;
      setMotors((prev) =>
        prev.map((m) =>
          m.motorId === r.motorId
            ? { ...m, status: payload.motorStatus, healthScore: payload.healthScore, latestReading: r }
            : m
        )
      );
    };
    socket.on('sensor:update', onSensorUpdate);
    return () => {
      socket.off('sensor:update', onSensorUpdate);
    };
  }, []);

  const { nodes, edges } = useMemo(() => {
    const qnxMode = systemStatus?.qnxEngine.mode || 'SIMULATION';
    const qnxStatus =
      qnxMode === 'QNX_LIVE'
        ? systemStatus?.qnxEngine.connected
          ? 'QNX_LIVE'
          : 'UNAVAILABLE'
        : 'SIMULATION';

    const coreNodes: Node<TopologyNodeData>[] = [
      {
        id: 'controller',
        type: 'industrial',
        position: { x: 420, y: 20 },
        data: {
          label: 'ROBOGUARD CORE',
          subtitle: 'Main Monitoring Controller',
          kind: 'controller',
          status: 'ONLINE',
          metrics: {
            'Managed Motors': motors.length,
            'Socket.IO Bus': 'Active',
          },
        },
      },
      {
        id: 'backend',
        type: 'industrial',
        position: { x: 140, y: 165 },
        data: {
          label: 'EXPRESS + MONGODB',
          subtitle: 'REST API & Time-Series Store',
          kind: 'backend',
          status: systemStatus?.database === 'CONNECTED' ? 'CONNECTED' : 'WARNING',
          metrics: {
            Backend: systemStatus?.backend || 'ONLINE',
            Database: systemStatus?.database || 'CONNECTED',
          },
        },
      },
      {
        id: 'ml',
        type: 'industrial',
        position: { x: 420, y: 165 },
        data: {
          label: 'PYTHON AI ENGINE',
          subtitle: 'Random Forest Classifier',
          kind: 'ml',
          status: systemStatus?.mlService === 'ONLINE' ? 'ONLINE' : 'UNAVAILABLE',
          metrics: {
            Service: systemStatus?.mlService || 'UNAVAILABLE',
            Model: 'RandomForestClassifier',
          },
        },
      },
      {
        id: 'qnx',
        type: 'industrial',
        position: { x: 700, y: 165 },
        data: {
          label: 'QNX 8.0 SAFETY',
          subtitle: qnxMode === 'QNX_LIVE' ? 'Native C/C++ Engine' : 'Simulation Adapter',
          kind: 'qnx',
          status: qnxStatus,
          metrics: {
            Mode: qnxMode,
            'Events Processed': systemStatus?.qnxEngine.eventsProcessed ?? 0,
            'Avg Latency':
              systemStatus?.qnxEngine.avgLatencyMs != null
                ? `${systemStatus.qnxEngine.avgLatencyMs} ms`
                : 'N/A (Simulation)',
          },
        },
      },
    ];

    const startX = Math.max(40, 420 - ((motors.length - 1) * 230) / 2);
    const motorNodes: Node<TopologyNodeData>[] = motors.map((m, idx) => ({
      id: `motor-${m.motorId}`,
      type: 'industrial',
      position: { x: startX + idx * 235, y: 340 },
      data: {
        label: m.motorId,
        subtitle: `${m.name} · ${m.location}`,
        kind: 'motor',
        status: m.status,
        motor: m,
        metrics: {
          Type: m.type,
          Health: `${m.healthScore}%`,
          Vibration: m.latestReading ? `${m.latestReading.vibration.toFixed(2)} mm/s` : '--',
          Temperature: m.latestReading ? `${m.latestReading.temperature.toFixed(1)} °C` : '--',
          Speed: m.latestReading ? `${Math.round(m.latestReading.speed)} RPM` : '--',
          Current: m.latestReading ? `${m.latestReading.current.toFixed(2)} A` : '--',
        },
      },
    }));

    const coreEdges: Edge[] = [
      {
        id: 'e-ctrl-backend',
        source: 'controller',
        target: 'backend',
        animated: true,
        style: { stroke: '#06B6D4', strokeWidth: 2 },
      },
      {
        id: 'e-ctrl-ml',
        source: 'controller',
        target: 'ml',
        animated: systemStatus?.mlService === 'ONLINE',
        style: {
          stroke: systemStatus?.mlService === 'ONLINE' ? '#06B6D4' : '#EF4444',
          strokeWidth: 2,
        },
      },
      {
        id: 'e-ctrl-qnx',
        source: 'controller',
        target: 'qnx',
        animated: true,
        style: {
          stroke: qnxMode === 'QNX_LIVE' ? '#06B6D4' : '#FF6B1A',
          strokeWidth: 2,
        },
      },
    ];

    const motorEdges: Edge[] = motors.map((m) => {
      const stroke =
        m.status === 'CRITICAL'
          ? '#EF4444'
          : m.status === 'WARNING'
          ? '#F59E0B'
          : m.status === 'OFFLINE'
          ? '#475569'
          : '#10B981';

      return {
        id: `e-qnx-${m.motorId}`,
        source: 'qnx',
        target: `motor-${m.motorId}`,
        animated: m.status !== 'OFFLINE',
        style: { stroke, strokeWidth: 2 },
      };
    });

    return {
      nodes: [...coreNodes, ...motorNodes],
      edges: [...coreEdges, ...motorEdges],
    };
  }, [motors, systemStatus]);

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node<TopologyNodeData>) => {
    setSelectedNode(node.data);
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Device Topology</h1>
          <p className="text-xs text-slate-400">
            Interactive infrastructure graph linking RoboGuard Core, AI, QNX Safety Engine, and Motor Units
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => fitView({ padding: 0.2, duration: 400 })}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#222834] bg-[#141820] px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500/50"
          >
            Reset Layout
          </button>
          <button
            onClick={loadTopologyData}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#222834] bg-[#141820] px-3 py-2 text-xs font-medium text-slate-200 hover:border-[#FF6B1A]/50"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Sync
          </button>
        </div>
      </div>

      {/* Topology Canvas */}
      <div className="relative h-[620px] overflow-hidden rounded-2xl border border-[#222834] bg-[#0B0E14]">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodeClick={onNodeClick}
          fitView
          fitViewOptions={{ padding: 0.2 }}
        >
          <Background color="#1E293B" gap={22} size={1} />
          <Controls />
          <MiniMap
            nodeColor={(n) => {
              const st = (n.data as TopologyNodeData)?.status;
              if (st === 'CRITICAL' || st === 'UNAVAILABLE') return '#EF4444';
              if (st === 'WARNING' || st === 'SIMULATION') return '#F59E0B';
              return '#06B6D4';
            }}
          />
        </ReactFlow>

        {/* Status Legend */}
        <div className="absolute bottom-4 left-16 z-10 flex flex-wrap items-center gap-3 rounded-xl border border-[#222834] bg-[#101319]/90 px-3.5 py-2 text-[11px] text-slate-300 backdrop-blur-md">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" /> Healthy
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-cyan-400" /> Connected / QNX Live
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#FF6B1A]" /> Simulation
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" /> Warning
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-red-400" /> Critical / Unavailable
          </span>
        </div>

        {/* Floating Node Inspector Panel */}
        {selectedNode && (
          <div className="absolute top-4 right-4 z-10 w-80 rounded-2xl border border-[#2A3140] bg-[#12161F]/95 p-4 shadow-2xl backdrop-blur-md">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-mono text-sm font-bold text-white">{selectedNode.label}</div>
                <div className="text-xs text-slate-400">{selectedNode.subtitle}</div>
              </div>
              <button
                onClick={() => setSelectedNode(null)}
                className="rounded-md p-1 text-slate-400 hover:bg-[#1A1F29] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3">
              <StatusBadge status={selectedNode.status} size="md" />
            </div>

            {selectedNode.metrics && (
              <div className="mt-4 space-y-2 border-t border-[#222834] pt-3 text-xs">
                {Object.entries(selectedNode.metrics).map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between">
                    <span className="text-slate-400">{k}</span>
                    <span className="font-mono font-semibold text-white">{v}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export const DeviceTopologyPage: React.FC = () => (
  <ReactFlowProvider>
    <TopologyInner />
  </ReactFlowProvider>
);
