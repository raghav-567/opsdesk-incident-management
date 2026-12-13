import mongoose from 'mongoose';
import { LIMITS, SEVERITIES, SEVERITY_RANK, STATUSES, STATUS_RANK } from '@opsdesk/shared';
import { toJSONPlugin } from './plugins/toJSON.js';

const { ObjectId } = mongoose.Schema.Types;

const incidentSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: LIMITS.titleMin,
      maxlength: LIMITS.titleMax,
    },
    description: { type: String, trim: true, maxlength: LIMITS.descriptionMax, default: '' },
    severity: { type: String, enum: SEVERITIES, required: true },
    severityRank: { type: Number, required: true, min: 1, max: 4 },
    status: { type: String, enum: STATUSES, default: 'Open' },
    statusRank: { type: Number, required: true, min: 1, max: 3 },
    assignee: { type: ObjectId, ref: 'TeamMember', default: null },
    reporter: { type: ObjectId, ref: 'TeamMember', required: true },
    service: { type: String, trim: true, maxlength: LIMITS.serviceMax, default: '' },
    tags: {
      type: [{ type: String, trim: true, maxlength: LIMITS.tagMax }],
      default: [],
      validate: {
        validator: (v) => v.length <= LIMITS.tagsMax,
        message: `At most ${LIMITS.tagsMax} tags`,
      },
    },
    resolvedAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

/**
 * The one place derived fields are kept consistent. Runs on create and on every doc.save(),
 * which is why services update incidents with doc.set() + doc.save(), never findOneAndUpdate.
 */
incidentSchema.pre('validate', function syncDerivedFields() {
  if (this.severity) this.severityRank = SEVERITY_RANK[this.severity];
  if (this.status) this.statusRank = STATUS_RANK[this.status];
  if (this.isNew || this.isModified('status')) {
    if (this.status === 'Resolved') {
      this.resolvedAt ??= new Date();
    } else {
      this.resolvedAt = null;
    }
  }
});

incidentSchema.index({ deletedAt: 1, status: 1, severityRank: 1, createdAt: -1 });
incidentSchema.index({ assignee: 1 });

// statusRank is an internal sort key; clients use `status`.
incidentSchema.plugin(toJSONPlugin, { hide: ['statusRank'] });

export const Incident = mongoose.model('Incident', incidentSchema);
