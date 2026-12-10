export const SEVERITIES = /** @type {const} */ (['Critical', 'High', 'Medium', 'Low']);
export const STATUSES = /** @type {const} */ (['Open', 'Investigating', 'Resolved']);
export const ROLES = /** @type {const} */ (['engineer', 'lead', 'manager']);

/** Lower rank = more severe. Stored on incidents so sorting by severity is semantic. */
export const SEVERITY_RANK = Object.freeze({ Critical: 1, High: 2, Medium: 3, Low: 4 });
/** Lifecycle order, so sorting by status is Open → Investigating → Resolved, not alphabetical. */
export const STATUS_RANK = Object.freeze({ Open: 1, Investigating: 2, Resolved: 3 });

export const SORT_FIELDS = /** @type {const} */ ([
  'createdAt',
  'updatedAt',
  'severity',
  'status',
  'title',
]);
export const SORT_ORDERS = /** @type {const} */ (['asc', 'desc']);

export const ACTIVITY_TYPES = /** @type {const} */ ([
  'created',
  'updated',
  'status_changed',
  'severity_changed',
  'assigned',
  'unassigned',
  'commented',
  'deleted',
]);

export const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;
export const INCIDENT_KEY_REGEX = /^INC-\d{4,}$/;

export const LIMITS = Object.freeze({
  titleMin: 3,
  titleMax: 120,
  descriptionMax: 5000,
  serviceMax: 80,
  tagsMax: 10,
  tagMax: 30,
  commentMax: 2000,
  nameMin: 2,
  nameMax: 80,
  searchMax: 100,
  pageSizeDefault: 20,
  pageSizeMax: 100,
});

/** Formats a counter value as an incident key, e.g. 7 → "INC-0007". */
export const formatIncidentKey = (seq) => `INC-${String(seq).padStart(4, '0')}`;
