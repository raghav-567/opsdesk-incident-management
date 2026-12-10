/** Serialises documents as `{ id, ...fields }`: no `_id`, no `__v`. Applies to populated refs too. */
export function toJSONPlugin(schema) {
  schema.set('toJSON', {
    virtuals: false,
    versionKey: false,
    transform(_doc, ret) {
      if (ret._id !== undefined) {
        ret.id = String(ret._id);
        delete ret._id;
      }
      return ret;
    },
  });
}
