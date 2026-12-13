import mongoose from 'mongoose';

const sensorReadingSchema = new mongoose.Schema({
  motorId: {
    type: String,
    required: true,
    uppercase: true,
    index: true,
  },
  vibration: { type: Number, required: true },
  temperature: { type: Number, required: true },
  speed: { type: Number, required: true },
  current: { type: Number, required: true },
  healthScore: { type: Number, min: 0, max: 100 },
  dataSource: {
    type: String,
    enum: ['MANUAL', 'SIMULATOR', 'DEVICE', 'REPLAY'],
    default: 'MANUAL',
  },
  timestamp: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

sensorReadingSchema.index({ motorId: 1, timestamp: -1 });

export const SensorReading = mongoose.model('SensorReading', sensorReadingSchema);
