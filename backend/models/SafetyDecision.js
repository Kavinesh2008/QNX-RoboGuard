import mongoose from 'mongoose';

const safetyDecisionSchema = new mongoose.Schema({
  motorId: {
    type: String,
    required: true,
    uppercase: true,
    index: true,
  },
  decision: {
    type: String,
    enum: ['CONTINUE', 'WARNING', 'REDUCE_LOAD', 'EMERGENCY_STOP'],
    required: true,
  },
  reason: {
    type: String,
    required: true,
  },
  inputSnapshot: {
    vibration: Number,
    temperature: Number,
    speed: Number,
    current: Number,
    healthScore: Number,
  },
  executionMode: {
    type: String,
    enum: ['SIMULATION', 'QNX_LIVE'],
    required: true,
  },
  latencyMs: {
    type: Number,
    default: null,
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

export const SafetyDecision = mongoose.model('SafetyDecision', safetyDecisionSchema);
