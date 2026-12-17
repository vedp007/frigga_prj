import { z } from 'zod';
import { STATUSES } from '../models/Application.js';

// ---------- Auth ----------
// Normalise first, then validate the format ("  Ved@Mail.com " -> "ved@mail.com").
const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address'));

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  email,
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be at most 72 characters') // bcrypt only uses 72 bytes
    .regex(/[A-Za-z]/, 'Password must contain a letter')
    .regex(/[0-9]/, 'Password must contain a number'),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
});

// ---------- Applications ----------
// Empty strings from HTML date inputs mean "no date" (null clears the field on update).
const optionalDate = z.preprocess(
  (v) => (v === '' ? null : v),
  z.coerce.date({ error: 'Invalid date' }).nullable().optional(),
);

const optionalUrl = z
  .string()
  .trim()
  .refine((v) => v === '' || /^https?:\/\/\S+$/i.test(v), 'Job URL must start with http:// or https://');

const applicationFields = {
  company: z.string().trim().min(1, 'Company is required').max(100),
  role: z.string().trim().min(1, 'Role is required').max(100),
  status: z.enum(STATUSES, { error: `Status must be one of: ${STATUSES.join(', ')}` }),
  location: z.string().trim().max(100),
  jobUrl: optionalUrl,
  salary: z.string().trim().max(50),
  appliedDate: optionalDate,
  followUpDate: optionalDate,
  notes: z.string().max(2000, 'Notes must be at most 2000 characters'),
};

export const createApplicationSchema = z
  .object({
    ...applicationFields,
    status: applicationFields.status.default('applied'),
    location: applicationFields.location.default(''),
    jobUrl: optionalUrl.default(''),
    salary: applicationFields.salary.default(''),
    notes: applicationFields.notes.default(''),
  })
  .strict();

// PATCH: every field optional, but at least one must be present.
export const updateApplicationSchema = z
  .object(applicationFields)
  .partial()
  .strict()
  .refine((obj) => Object.keys(obj).length > 0, 'Provide at least one field to update');

export const listQuerySchema = z.object({
  status: z.enum(STATUSES).optional(),
  search: z.string().trim().max(100).optional(),
  sort: z.enum(['updatedAt', '-updatedAt', 'appliedDate', '-appliedDate', 'company', '-company']).default('-updatedAt'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
