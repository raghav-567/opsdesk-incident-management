import mongoose from 'mongoose';
import { LIMITS } from '@opsdesk/shared';
import { toJSONPlugin } from './plugins/toJSON.js';

const { ObjectId } = mongoose.Schema.Types;

const commentSchema = new mongoose.Schema(
  {
    incident: { type: ObjectId, ref: 'Incident', required: true },
    author: { type: ObjectId, ref: 'TeamMember', required: true },
    body: { type: String, required: true, trim: true, minlength: 1, maxlength: LIMITS.commentMax },
  },
  { timestamps: true },
);

commentSchema.index({ incident: 1, createdAt: 1 });
commentSchema.plugin(toJSONPlugin);

export const Comment = mongoose.model('Comment', commentSchema);
