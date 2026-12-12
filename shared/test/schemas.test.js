import { describe, expect, it } from 'vitest';
import {
  commentCreateSchema,
  formatIncidentKey,
  incidentCreateSchema,
  incidentIdParamSchema,
  incidentListQuerySchema,
  incidentUpdateSchema,
  teamMemberCreateSchema,
  teamMemberListQuerySchema,
  teamMemberUpdateSchema,
} from '../src/index.js';

const OID = '65a1f0c2e4b0a1b2c3d4e5f6';

describe('incidentCreateSchema', () => {
  it('accepts a minimal incident and applies defaults', () => {
    const out = incidentCreateSchema.parse({ title: '  DB down  ', severity: 'Critical' });
    expect(out).toEqual({
      title: 'DB down',
      description: '',
      severity: 'Critical',
      status: 'Open',
      assignee: null,
      service: '',
      tags: [],
    });
  });

  it('rejects a short title and unknown severity', () => {
    const res = incidentCreateSchema.safeParse({ title: 'ab', severity: 'Urgent' });
    expect(res.success).toBe(false);
    const fields = res.error.flatten().fieldErrors;
    expect(fields.title).toBeDefined();
    expect(fields.severity).toBeDefined();
  });

  it('rejects unknown keys (blocks operator injection like $where)', () => {
    const res = incidentCreateSchema.safeParse({ title: 'Valid', severity: 'Low', $where: '1' });
    expect(res.success).toBe(false);
  });

  it('rejects a non-ObjectId assignee', () => {
    const res = incidentCreateSchema.safeParse({
      title: 'Valid',
      severity: 'Low',
      assignee: { $gt: '' },
    });
    expect(res.success).toBe(false);
  });

  it('dedupes and lowercases tags', () => {
    const out = incidentCreateSchema.parse({ title: 'Tags', severity: 'Low', tags: ['DB', 'db', 'api'] });
    expect(out.tags).toEqual(['db', 'api']);
  });

  it('caps tags at 10', () => {
    const tags = Array.from({ length: 11 }, (_, i) => `t${i}`);
    expect(incidentCreateSchema.safeParse({ title: 'Tags', severity: 'Low', tags }).success).toBe(
      false,
    );
  });
});

describe('incidentUpdateSchema', () => {
  it('accepts a partial update', () => {
    expect(incidentUpdateSchema.parse({ status: 'Resolved' })).toEqual({ status: 'Resolved' });
  });

  it('allows unassigning with null', () => {
    expect(incidentUpdateSchema.parse({ assignee: null })).toEqual({ assignee: null });
  });

  it('rejects an empty body', () => {
    expect(incidentUpdateSchema.safeParse({}).success).toBe(false);
  });

  it('rejects unknown keys', () => {
    expect(incidentUpdateSchema.safeParse({ key: 'INC-9999' }).success).toBe(false);
  });
});

describe('incidentListQuerySchema', () => {
  it('applies defaults', () => {
    expect(incidentListQuerySchema.parse({})).toEqual({
      sort: 'createdAt',
      order: 'desc',
      page: 1,
      limit: 20,
    });
  });

  it('coerces numbers and splits comma lists', () => {
    const out = incidentListQuerySchema.parse({
      q: ' api ',
      status: 'Open,Investigating',
      severity: ['Critical'],
      page: '3',
      limit: '50',
      sort: 'severity',
      order: 'asc',
    });
    expect(out).toMatchObject({
      q: 'api',
      status: ['Open', 'Investigating'],
      severity: ['Critical'],
      page: 3,
      limit: 50,
      sort: 'severity',
      order: 'asc',
    });
  });

  it('treats an empty search and empty filters as absent', () => {
    const out = incidentListQuerySchema.parse({ q: '  ', status: '' });
    expect(out.q).toBeUndefined();
    expect(out.status).toBeUndefined();
  });

  it('rejects an unknown sort field, a bad status and limit > 100', () => {
    expect(incidentListQuerySchema.safeParse({ sort: 'password' }).success).toBe(false);
    expect(incidentListQuerySchema.safeParse({ status: 'Closed' }).success).toBe(false);
    expect(incidentListQuerySchema.safeParse({ limit: '101' }).success).toBe(false);
  });

  it('accepts assignee=unassigned or an ObjectId only', () => {
    expect(incidentListQuerySchema.parse({ assignee: 'unassigned' }).assignee).toBe('unassigned');
    expect(incidentListQuerySchema.parse({ assignee: OID }).assignee).toBe(OID);
    expect(incidentListQuerySchema.safeParse({ assignee: 'bob' }).success).toBe(false);
  });
});

describe('incidentIdParamSchema', () => {
  it('accepts an ObjectId or an INC key', () => {
    expect(incidentIdParamSchema.safeParse({ id: OID }).success).toBe(true);
    expect(incidentIdParamSchema.safeParse({ id: 'INC-0042' }).success).toBe(true);
    expect(incidentIdParamSchema.safeParse({ id: 'inc-0042' }).success).toBe(true);
  });

  it('rejects anything else', () => {
    expect(incidentIdParamSchema.safeParse({ id: '123' }).success).toBe(false);
  });
});

describe('commentCreateSchema', () => {
  it('trims and rejects blank comments', () => {
    expect(commentCreateSchema.parse({ body: ' hi ' })).toEqual({ body: 'hi' });
    expect(commentCreateSchema.safeParse({ body: '   ' }).success).toBe(false);
  });
});

describe('teamMemberCreateSchema', () => {
  it('normalises email and defaults role', () => {
    expect(teamMemberCreateSchema.parse({ name: 'Ana', email: ' Ana@Ops.IO ' })).toEqual({
      name: 'Ana',
      email: 'ana@ops.io',
      role: 'engineer',
    });
  });

  it('rejects an invalid email', () => {
    expect(teamMemberCreateSchema.safeParse({ name: 'Ana', email: 'nope' }).success).toBe(false);
  });
});

describe('formatIncidentKey', () => {
  it('pads to four digits', () => {
    expect(formatIncidentKey(7)).toBe('INC-0007');
    expect(formatIncidentKey(12345)).toBe('INC-12345');
  });
});

/**
 * The forms show these messages verbatim. Zod 4 dropped `required_error` / `errorMap` silently,
 * which replaced them with "Invalid input: expected string, received undefined"; these tests
 * keep that from happening again unnoticed.
 */
describe('user-facing error messages', () => {
  const fieldErrors = (schema, value) => schema.safeParse(value).error.flatten().fieldErrors;

  it('names the missing incident fields and lists the allowed values', () => {
    expect(fieldErrors(incidentCreateSchema, {})).toEqual({
      title: ['Title is required'],
      severity: ['Severity must be one of Critical, High, Medium, Low'],
    });
    expect(fieldErrors(incidentUpdateSchema, { status: 'Done' })).toEqual({
      status: ['Status must be one of Open, Investigating, Resolved'],
    });
  });

  it('explains an empty comment and a missing team member name, email or bad role', () => {
    expect(fieldErrors(commentCreateSchema, {})).toEqual({ body: ['Comment cannot be empty'] });
    expect(fieldErrors(commentCreateSchema, { body: '   ' })).toEqual({
      body: ['Comment cannot be empty'],
    });
    expect(fieldErrors(teamMemberCreateSchema, { role: 'boss' })).toEqual({
      name: ['Name is required'],
      email: ['Email is required'],
      role: ['Role must be one of engineer, lead, manager'],
    });
    expect(fieldErrors(teamMemberCreateSchema, { name: 'Ana', email: 'nope' })).toEqual({
      email: ['Must be a valid email address'],
    });
  });
});

describe('teamMemberUpdateSchema / teamMemberListQuerySchema', () => {
  it('accepts a partial update and normalises the email', () => {
    expect(teamMemberUpdateSchema.parse({ email: ' Ana@Ops.IO ', isActive: false })).toEqual({
      email: 'ana@ops.io',
      isActive: false,
    });
  });

  it('rejects an empty body, unknown keys and a non-boolean isActive', () => {
    expect(teamMemberUpdateSchema.safeParse({}).success).toBe(false);
    expect(teamMemberUpdateSchema.safeParse({ name: 'Ana', _id: 'x' }).success).toBe(false);
    expect(teamMemberUpdateSchema.safeParse({ isActive: 'no' }).success).toBe(false);
  });

  it('parses includeInactive as a boolean, defaulting to false', () => {
    expect(teamMemberListQuerySchema.parse({})).toEqual({ includeInactive: false });
    expect(teamMemberListQuerySchema.parse({ includeInactive: 'true' })).toEqual({
      includeInactive: true,
    });
    expect(teamMemberListQuerySchema.safeParse({ includeInactive: 'yes' }).success).toBe(false);
  });
});
