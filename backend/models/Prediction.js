import mongoose from 'mongoose';

const predictionSchema = new mongoose.Schema({
  motorId: {
    type: String,
    required: true,
    uppercase: true,
    index: true,
  },
  predictedCondition: {
    type: String,
    enum: ['NORMAL', 'WARNING', 'ABNORMAL', 'CRITICAL'],
    required: true,
  },
  faultCategory: {
    type: String,
    required: true,
  },
  severity: {
    type: String,
    enum: ['INFO', 'WARNING', 'CRITICAL'],
    required: true,
  },
  confidence: {
    type: Number,
    min: 0,
    max: 1,
    required: true,
  },
  healthScore: {
    type: Number,
    min: 0,
    max: 100,
    required: true,
  },
  inputSnapshot: {
    vibration: Number,
    temperature: Number,
    speed: Number,
    current: Number,
  },
  featureContributions: [
    {
      feature: String,
      value: Number,
      importance: Number,
      impact: { type: String, enum: ['normal', 'elevated', 'critical'] },
    },
  ],
  modelVersion: {
    type: String,
    required: true,
  },
  sourceReadingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SensorReading',
    default: null,
  },
  sourceDataSource: {
    type: String,
    default: null,
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

predictionSchema.index({ motorId: 1, timestamp: -1 });

export const Prediction = mongoose.model('Prediction', predictionSchema);
