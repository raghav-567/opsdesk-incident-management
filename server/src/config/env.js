import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const envSchema = z.object({
  // Fail safe: an unset NODE_ENV means production (no stack traces, seeding refused).
  // Local development sets NODE_ENV=development in .env (see .env.example).
  NODE_ENV: z.enum(['development', 'test', 'production']).default('production'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  MONGODB_URI: z
    .string({
      error: (issue) =>
        issue.input === undefined ? 'MONGODB_URI is required (see .env.example)' : 'Must be text',
    })
    .regex(/^mongodb(\+srv)?:\/\//, 'MONGODB_URI must start with mongodb:// or mongodb+srv://'),
  CLIENT_ORIGIN: z.string().url().default('http://localhost:5173'),
});

/**
 * Loads the repo-root .env (if any) and validates the environment. Throws with a readable
 * message on bad config, so the server fails at boot rather than on first request.
 */
export function loadEnv(source) {
  if (!source) {
    dotenv.config({ path: fileURLToPath(new URL('../../../.env', import.meta.url)), quiet: true });
  }
  const result = envSchema.safeParse(source ?? process.env);
  if (!result.success) {
    const lines = result.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
    throw new Error(`Invalid environment configuration:\n${lines.join('\n')}`);
  }
  return result.data;
}
