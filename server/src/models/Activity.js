import mongoose from 'mongoose';
import { ACTIVITY_TYPES } from '@opsdesk/shared';
import { toJSONPlugin } from './plugins/toJSON.js';

const { ObjectId, Mixed } = mongoose.Schema.Types;

const changeSchema = new mongoose.Schema(
  { field: { type: String, required: true }, from: Mixed, to: Mixed },
  { _id: false },
);

/** Append-only audit log: one entry per meaningful change to an incident. */
const activitySchema = new mongoose.Schema(
  {
    incident: { type: ObjectId, ref: 'Incident', required: true },
    actor: { type: ObjectId, ref: 'TeamMember', required: true },
    type: { type: String, enum: ACTIVITY_TYPES, required: true },
    changes: { type: [changeSchema], default: [] },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

activitySchema.index({ incident: 1, createdAt: -1 });
activitySchema.plugin(toJSONPlugin);

export const Activity = mongoose.model('Activity', activitySchema);
