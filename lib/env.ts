import { z } from "zod";

const urlWithDefault = (fallback: string) =>
  z
    .string()
    .trim()
    .transform((val) => (val === "" ? fallback : val))
    .pipe(z.string().url());

const serverEnvSchema = z.object({
  WC_BASE_URL: urlWithDefault("https://uturn4nature.com"),
  WC_CONSUMER_KEY: z.string().trim().default(""),
  WC_CONSUMER_SECRET: z.string().trim().default(""),
  WC_WEBHOOK_SECRET: z.string().trim().default(""),
  COCART_BASE: urlWithDefault("https://uturn4nature.com/wp-json/cocart/v2"),
  NEXT_PUBLIC_SITE_URL: urlWithDefault("http://localhost:3000"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

/**
 * Validates and returns server-only environment configuration.
 * Throws only if called in a browser bundle or if URLs are malformed.
 */
export function getServerEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv() must only be called on the server.");
  }
  if (cachedEnv) {
    return cachedEnv;
  }

  const parsed = serverEnvSchema.safeParse({
    WC_BASE_URL: process.env.WC_BASE_URL ?? "",
    WC_CONSUMER_KEY: process.env.WC_CONSUMER_KEY ?? "",
    WC_CONSUMER_SECRET: process.env.WC_CONSUMER_SECRET ?? "",
    WC_WEBHOOK_SECRET: process.env.WC_WEBHOOK_SECRET ?? "",
    COCART_BASE: process.env.COCART_BASE ?? "",
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL ?? "",
  });

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${issues}`);
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

/**
 * Checks whether WooCommerce REST API v3 read-only keys are configured.
 */
export function isWooRestConfigured(env: ServerEnv = getServerEnv()): boolean {
  return Boolean(env.WC_CONSUMER_KEY && env.WC_CONSUMER_SECRET);
}

/**
 * Returns the validated public site URL (safe for metadata and canonical links).
 */
export function getPublicSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";
  const parsed = z.string().url().safeParse(raw);
  return parsed.success ? parsed.data.replace(/\/+$/, "") : "http://localhost:3000";
}
