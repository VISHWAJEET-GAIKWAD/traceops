import mongoose from 'mongoose';

const incidentSchema = new mongoose.Schema(
  {
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    severity: {
      type: String,
      enum: ['high', 'critical'],
      default: 'high',
    },
    status: {
      type: String,
      enum: ['open', 'acknowledged', 'resolved'],
      default: 'open',
      index: true,
    },
    fingerprint: {
      type: String,
      required: true,
      index: true,
    },
    occurrences: {
      type: Number,
      default: 1,
    },
    lastSeenAt: {
      type: Date,
      default: Date.now,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    latestLog: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Log',
    },
  },
  { timestamps: true }
);

incidentSchema.index({ service: 1, fingerprint: 1, status: 1 });

export default mongoose.model('Incident', incidentSchema);
