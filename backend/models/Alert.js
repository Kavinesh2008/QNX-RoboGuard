import mongoose from 'mongoose';

const alertSchema = new mongoose.Schema({
  motorId: {
    type: String,
    required: true,
    uppercase: true,
    index: true,
  },
  motorName: {
    type: String,
    default: '',
  },
  title: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    default: 'SYSTEM_ALERT',
  },
  triggeredParameter: {
    type: String,
    default: '',
  },
  observedValue: {
    type: String,
    default: '',
  },
  thresholdValue: {
    type: String,
    default: '',
  },
  severity: {
    type: String,
    enum: ['INFO', 'WARNING', 'CRITICAL'],
    required: true,
    index: true,
  },
  status: {
    type: String,
    enum: ['OPEN', 'ACKNOWLEDGED', 'RESOLVED'],
    default: 'OPEN',
    index: true,
  },
  recommendedAction: {
    type: String,
    default: 'Inspect motor unit and review telemetry thresholds.',
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
  acknowledgedAt: Date,
  acknowledgedBy: String,
  resolvedAt: Date,
  resolvedBy: String,
});

export const Alert = mongoose.model('Alert', alertSchema);
