const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

class ApiError extends Error {
  status: number;
  details?: unknown;
  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

function getToken(): string | null {
  return localStorage.getItem('rg_token');
}

export function setToken(token: string | null) {
  if (token) {
    localStorage.setItem('rg_token', token);
  } else {
    localStorage.removeItem('rg_token');
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  let data: any = null;
  if (contentType.includes('application/json')) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    const msg =
      (data && (data.message || data.error)) ||
      `Request failed with status ${response.status}`;
    throw new ApiError(msg, response.status, data);
  }

  return data as T;
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    request<{ token: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (name: string, email: string, password: string, role?: string) =>
    request<{ token: string; user: any }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, role }),
    }),
  me: () => request<{ user: any }>('/auth/me'),
  updateProfile: (payload: { name: string }) =>
    request<{ user: any }>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  changePassword: (currentPassword: string, newPassword: string) =>
    request<{ message: string }>('/auth/password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
  getUsers: () => request<{ users: any[] }>('/auth/users'),
  updateUserRole: (id: string, role: 'admin' | 'operator') =>
    request<{ user: any }>(`/auth/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),

  // Motors
  getMotors: (params?: { status?: string; search?: string }) => {
    const q = new URLSearchParams();
    if (params?.status && params.status !== 'ALL') q.set('status', params.status);
    if (params?.search) q.set('search', params.search);
    const qs = q.toString();
    return request<{ motors: any[] }>(`/motors${qs ? `?${qs}` : ''}`);
  },
  getMotor: (motorId: string) => request<{ motor: any }>(`/motors/${motorId}`),
  createMotor: (payload: any) =>
    request<{ motor: any }>('/motors', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateMotor: (motorId: string, payload: any) =>
    request<{ motor: any }>(`/motors/${motorId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteMotor: (motorId: string) =>
    request<{ message: string }>(`/motors/${motorId}`, {
      method: 'DELETE',
    }),

  // Sensors & Replay
  getLatestSensors: () => request<{ readings: any[] }>('/sensors/latest'),
  getMotorSensorHistory: (
    motorId: string,
    opts?: { range?: string; source?: string; startDate?: string; endDate?: string; limit?: number }
  ) => {
    const q = new URLSearchParams();
    if (opts?.range) q.set('range', opts.range);
    if (opts?.source && opts.source !== 'ALL') q.set('source', opts.source);
    if (opts?.startDate) q.set('startDate', opts.startDate);
    if (opts?.endDate) q.set('endDate', opts.endDate);
    if (opts?.limit) q.set('limit', String(opts.limit));
    const qs = q.toString();
    return request<{ readings: any[] }>(`/sensors/history/${motorId}${qs ? `?${qs}` : ''}`);
  },
  ingestSensorReading: (payload: {
    motorId: string;
    vibration: number;
    temperature: number;
    speed: number;
    current: number;
    dataSource?: 'MANUAL' | 'SIMULATOR' | 'DEVICE';
    timestamp?: string;
  }) =>
    request<{ reading: any; motorStatus: string; healthScore: number; safetyDecision?: any; alert?: any }>(
      '/sensors/ingest',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),
  replayMotorSensors: (motorId: string, limit = 40) =>
    request<{ readings: any[] }>(`/sensors/replay/${motorId}?limit=${limit}`),

  // Predictions (AI/ML)
  runPrediction: (payload: {
    motorId: string;
    readingId?: string;
    vibration?: number;
    temperature?: number;
    speed?: number;
    current?: number;
  }) =>
    request<{ prediction: any }>('/predictions/predict', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getPredictions: (motorId?: string, limit = 50) => {
    const q = new URLSearchParams({ limit: String(limit) });
    if (motorId && motorId !== 'ALL') q.set('motorId', motorId);
    return request<{ predictions: any[] }>(`/predictions?${q.toString()}`);
  },
  getModelEvaluation: () => request<any>('/predictions/model-info'),

  // Alerts
  getAlerts: (params?: { severity?: string; status?: string; motorId?: string; search?: string }) => {
    const q = new URLSearchParams();
    if (params?.severity && params.severity !== 'ALL') q.set('severity', params.severity);
    if (params?.status && params.status !== 'ALL') q.set('status', params.status);
    if (params?.motorId && params.motorId !== 'ALL') q.set('motorId', params.motorId);
    if (params?.search) q.set('search', params.search);
    const qs = q.toString();
    return request<{ alerts: any[] }>(`/alerts${qs ? `?${qs}` : ''}`);
  },
  acknowledgeAlert: (id: string) =>
    request<{ alert: any }>(`/alerts/${id}/acknowledge`, { method: 'PATCH' }),
  resolveAlert: (id: string) =>
    request<{ alert: any }>(`/alerts/${id}/resolve`, { method: 'PATCH' }),

  // Safety Decisions
  evaluateSafety: (payload: {
    motorId: string;
    vibration: number;
    temperature: number;
    speed: number;
    current: number;
  }) =>
    request<{ decision: any }>('/safety/evaluate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getSafetyDecisions: (motorId?: string, limit = 50) => {
    const q = new URLSearchParams({ limit: String(limit) });
    if (motorId && motorId !== 'ALL') q.set('motorId', motorId);
    return request<{ decisions: any[] }>(`/safety/decisions?${q.toString()}`);
  },

  // Analytics & Diagnostics
  getDashboardSummary: () => request<any>('/analytics/dashboard'),
  getSystemDiagnostics: () => request<any>('/analytics/diagnostics'),
  getAnalyticsTrends: (range = '24h', motorId?: string) => {
    const q = new URLSearchParams({ range });
    if (motorId && motorId !== 'ALL') q.set('motorId', motorId);
    return request<any>(`/analytics/trends?${q.toString()}`);
  },

  // QNX System Monitor
  getQnxStatus: () => request<any>('/qnx/status'),
  getQnxLogs: (limit = 80) => request<{ logs: any[] }>(`/qnx/logs?limit=${limit}`),
  setQnxMode: (mode: 'SIMULATION' | 'QNX_LIVE') =>
    request<any>('/qnx/mode', {
      method: 'POST',
      body: JSON.stringify({ mode }),
    }),
  pingQnx: () => request<any>('/qnx/ping', { method: 'POST' }),

  // Simulator Controls
  getSimulatorStatus: () => request<any>('/simulator/status'),
  controlSimulator: (action: 'start' | 'pause' | 'resume' | 'stop') =>
    request<any>(`/simulator/${action}`, { method: 'POST' }),
  setSimulatorScenario: (motorId: string, scenario: string) =>
    request<any>('/simulator/scenario', {
      method: 'POST',
      body: JSON.stringify({ motorId, scenario }),
    }),
  setSimulatorInterval: (intervalMs: number) =>
    request<any>('/simulator/config', {
      method: 'POST',
      body: JSON.stringify({ intervalMs }),
    }),
  clearDemoData: () =>
    request<{ deletedCount: number }>('/simulator/demo-data', { method: 'DELETE' }),
};

export { ApiError, API_BASE_URL };
