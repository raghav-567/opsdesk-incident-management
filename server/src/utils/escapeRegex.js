/** Escapes user text so it matches literally inside a RegExp (no ReDoS or wildcard tricks). */
export const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
