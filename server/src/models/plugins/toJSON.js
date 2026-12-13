/**
 * Serialises documents as `{ id, ...fields }`: no `_id`, no `__v`, minus any `hide` fields.
 * Applies to populated refs too.
 */
export function toJSONPlugin(schema, { hide = [] } = {}) {
  schema.set('toJSON', {
    virtuals: false,
    versionKey: false,
    transform(_doc, ret) {
      if (ret._id !== undefined) {
        ret.id = String(ret._id);
        delete ret._id;
      }
      for (const field of hide) delete ret[field];
      return ret;
    },
  });
}
