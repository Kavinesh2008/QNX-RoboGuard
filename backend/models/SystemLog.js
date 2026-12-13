import mongoose from 'mongoose';

const systemLogSchema = new mongoose.Schema({
  component: {
    type: String,
    enum: ['BACKEND', 'MONGODB', 'ML_SERVICE', 'QNX_ENGINE', 'SIMULATOR', 'AUDIT'],
    required: true,
    index: true,
  },
  level: {
    type: String,
    enum: ['INFO', 'WARN', 'ERROR'],
    default: 'INFO',
  },
  actor: {
    type: String,
    default: 'system',
  },
  message: {
    type: String,
    required: true,
  },
  executionMode: {
    type: String,
    enum: ['SIMULATION', 'QNX_LIVE'],
    default: 'SIMULATION',
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

export const SystemLog = mongoose.model('SystemLog', systemLogSchema);
