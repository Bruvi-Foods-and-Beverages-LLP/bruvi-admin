import { z } from "zod";

/**
 * Validated Environment Variables Schema
 * Guarantees compile-time and runtime type safety for critical keys.
 */
const envSchema = z.object({
  NEXT_PUBLIC_APP_NAME: z.string().default("Bruvi HQ Admin"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3001"),
  NEXT_PUBLIC_APP_ENV: z.enum(["development", "staging", "production", "test"]).default("staging"),
  APP_ENV: z.enum(["development", "staging", "production", "test"]).default("staging"),
  BACKEND_API_URL: z.string().url().default("https://staging.bruvi.in/v1"),
  // Server-only; not sent by the BFF today. No baked-in default: the backend ignores weak values anyway.
  INTERNAL_API_SECRET: z.string().default(""),
  // Reverse proxies in front of this server (nginx / load balancer). Picks the real browser IP
  // out of X-Forwarded-For for the backend (sign-in lockout, audit). 0 = Next is exposed directly.
  TRUSTED_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(1),
  NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: z.string().default("AIzaSyBB0jvvnQ5YRme4JPOQQwruPFy7IPLCO2g"),
  NODE_ENV: z.enum(["development", "staging", "production", "test"]).default("development"),
});

const parseEnv = () => {
  const result = envSchema.safeParse({
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_APP_ENV: process.env.NEXT_PUBLIC_APP_ENV || process.env.APP_ENV,
    APP_ENV: process.env.APP_ENV || process.env.NEXT_PUBLIC_APP_ENV,
    BACKEND_API_URL: process.env.BACKEND_API_URL,
    INTERNAL_API_SECRET: process.env.INTERNAL_API_SECRET,
    TRUSTED_PROXY_HOPS: process.env.TRUSTED_PROXY_HOPS,
    NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY,
    NODE_ENV: process.env.NODE_ENV,
  });

  if (!result.success) {
    console.error("❌ Invalid environment variables:", result.error.format());
    // In production, throw to prevent unsafe startups (staging behaves like development)
    if (process.env.NODE_ENV === "production" && process.env.APP_ENV !== "staging") {
      throw new Error("Invalid environment configuration");
    }
    // In development and staging, return fallbacks
    return envSchema.parse({});
  }

  return result.data;
};

export const env = parseEnv();

