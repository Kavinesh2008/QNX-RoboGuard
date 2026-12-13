export type OperatingStatus = 'HEALTHY' | 'WARNING' | 'CRITICAL' | 'OFFLINE';
export type AlertSeverity = 'INFO' | 'WARNING' | 'CRITICAL';
export type AlertStatus = 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';
export type SafetyDecisionType = 'CONTINUE' | 'WARNING' | 'REDUCE_LOAD' | 'EMERGENCY_STOP';
export type ExecutionMode = 'SIMULATION' | 'QNX_LIVE';
export type ConditionType = 'NORMAL' | 'WARNING' | 'ABNORMAL' | 'CRITICAL';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: 'admin' | 'operator';
  createdAt?: string;
}

export interface SensorThresholds {
  vibrationMax: number;
  temperatureMax: number;
  speedMin: number;
  speedMax: number;
  currentMax: number;
}

export interface Motor {
  _id: string;
  motorId: string;
  name: string;
  type: string;
  location: string;
  description?: string;
  status: OperatingStatus;
  healthScore: number | null;
  installationDate: string;
  thresholds?: SensorThresholds;
  latestReading?: SensorReading | null;
  createdAt?: string;
}

export interface SensorReading {
  _id?: string;
  motorId: string;
  vibration: number;
  temperature: number;
  speed: number;
  current: number;
  healthScore?: number;
  timestamp: string;
  dataSource: 'MANUAL' | 'SIMULATOR' | 'DEVICE' | 'REPLAY';
}

export interface FeatureContribution {
  feature: string;
  value: number;
  importance: number;
  impact: 'normal' | 'elevated' | 'critical';
}

export interface Prediction {
  _id: string;
  motorId: string;
  predictedCondition: ConditionType;
  faultCategory: string;
  severity: AlertSeverity;
  confidence: number;
  healthScore: number;
  inputSnapshot?: {
    vibration: number;
    temperature: number;
    speed: number;
    current: number;
  };
  featureContributions: FeatureContribution[];
  modelVersion: string;
  sourceReadingId?: string | null;
  sourceDataSource?: string | null;
  timestamp: string;
}

export interface Alert {
  _id: string;
  motorId: string;
  motorName?: string;
  title: string;
  description: string;
  type?: string;
  triggeredParameter?: string;
  observedValue?: string;
  thresholdValue?: string;
  severity: AlertSeverity;
  status: AlertStatus;
  recommendedAction: string;
  createdAt: string;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

export interface SafetyDecision {
  _id: string;
  motorId: string;
  decision: SafetyDecisionType;
  reason: string;
  inputSnapshot: {
    vibration: number;
    temperature: number;
    speed: number;
    current: number;
    healthScore?: number;
  };
  executionMode: ExecutionMode;
  latencyMs: number | null;
  timestamp: string;
}

export interface SystemLog {
  _id: string;
  component: 'BACKEND' | 'MONGODB' | 'ML_SERVICE' | 'QNX_ENGINE' | 'SIMULATOR' | 'AUDIT';
  level: 'INFO' | 'WARN' | 'ERROR';
  actor?: string;
  message: string;
  executionMode: ExecutionMode;
  timestamp: string;
}

export interface SystemHealthStatus {
  backend: 'ONLINE' | 'DEGRADED' | 'OFFLINE';
  database: 'CONNECTED' | 'DISCONNECTED';
  mlService: 'ONLINE' | 'UNAVAILABLE';
  mlDetails?: any;
  qnxEngine: {
    mode: ExecutionMode;
    connected: boolean;
    version: string | null;
    status: string;
    host?: string;
    port?: number;
    lastCommunication: string | null;
    eventsProcessed: number;
    avgLatencyMs: number | null;
    lastError?: string | null;
  };
  simulator: {
    running: boolean;
    paused: boolean;
    intervalMs: number;
    activeScenarios: Record<string, string>;
  };
  logs?: SystemLog[];
}

export interface PriorityMotor {
  motorId: string;
  name: string;
  location: string;
  status: OperatingStatus;
  healthScore: number;
  abnormalParameter: string;
  abnormalDetail: string;
  recommendedAction: string;
  aiPrediction: {
    condition: ConditionType;
    faultCategory: string;
    confidence: number;
  } | null;
  timestamp: string;
}

export interface OperationalActivity {
  id: string;
  kind: 'ALERT' | 'PREDICTION' | 'SAFETY' | 'CONFIG';
  title: string;
  motorId: string;
  status: string;
  severity: string;
  timestamp: string;
}

export interface DashboardSummary {
  totals: {
    totalMotors: number;
    healthyMotors: number;
    warningMotors: number;
    criticalMotors: number;
    attentionMotors: number;
    staleOrMissingMotors: number;
    avgHealthScore: number;
    activeAlerts: number;
    predictedFaults: number;
  };
  priorityMotors: PriorityMotor[];
  recentAlerts: Alert[];
  motors: Motor[];
  recentActivity: OperationalActivity[];
}
