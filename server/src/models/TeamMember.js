import mongoose from 'mongoose';
import { LIMITS, ROLES } from '@opsdesk/shared';
import { toJSONPlugin } from './plugins/toJSON.js';

const teamMemberSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: LIMITS.nameMin,
      maxlength: LIMITS.nameMax,
    },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    role: { type: String, enum: ROLES, default: 'engineer' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

teamMemberSchema.plugin(toJSONPlugin);

export const TeamMember = mongoose.model('TeamMember', teamMemberSchema);

/**
 * Fields exposed when a member is populated onto an incident, comment or activity.
 * Email is deliberately left out: the API is unauthenticated, so it should not hand out a
 * staff email list on every incident response.
 */
export const MEMBER_SUMMARY = 'name role';
