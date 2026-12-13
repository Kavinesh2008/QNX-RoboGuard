import mongoose from 'mongoose';

const motorSchema = new mongoose.Schema(
  {
    motorId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      required: true,
      trim: true,
      default: 'AC Servo Motor',
    },
    location: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['HEALTHY', 'WARNING', 'CRITICAL', 'OFFLINE'],
      default: 'HEALTHY',
      index: true,
    },
    healthScore: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    installationDate: {
      type: Date,
      default: Date.now,
    },
    thresholds: {
      vibrationMax: { type: Number, default: 4.5 },
      temperatureMax: { type: Number, default: 75 },
      speedMin: { type: Number, default: 900 },
      speedMax: { type: Number, default: 1850 },
      currentMax: { type: Number, default: 20 },
    },
  },
  { timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' } }
);

export const Motor = mongoose.model('Motor', motorSchema);
