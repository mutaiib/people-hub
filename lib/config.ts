import "server-only";
import { DEFAULT_COMPANY_TIME_ZONE } from "@/lib/domain/dates";

export type Config = {
  DATABASE_URL: string;
  SESSION_SECRET: string;
  COMPANY_TIME_ZONE: string;
};

const SESSION_SECRET_MIN_LENGTH = 32;

let config: Config | undefined;

function required(name: "DATABASE_URL" | "SESSION_SECRET"): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing setting: ${name}. See .env.example.`);
  }
  return value;
}

/** Reads the settings on first use, so a build needs no secrets. */
export function getConfig(): Config {
  if (config) return config;

  const databaseUrl = required("DATABASE_URL");
  const sessionSecret = required("SESSION_SECRET");
  if (sessionSecret.length < SESSION_SECRET_MIN_LENGTH) {
    throw new Error(`SESSION_SECRET must be at least ${SESSION_SECRET_MIN_LENGTH} characters.`);
  }

  config = {
    DATABASE_URL: databaseUrl,
    SESSION_SECRET: sessionSecret,
    COMPANY_TIME_ZONE: process.env.COMPANY_TIME_ZONE || DEFAULT_COMPANY_TIME_ZONE,
  };
  return config;
}

/** The running version: the short commit on Render, "dev" on a laptop. */
export function getVersion(): string {
  return process.env.RENDER_GIT_COMMIT?.slice(0, 7) || "dev";
}

/**
 * The key for the OpenAI API (HR assistant). Optional and secret: without it the assistant
 * isn't available and the rest of PeopleHub works. Not part of Config, so nothing else needs it.
 */
export function getAssistantKey(): string | null {
  return process.env.OPENAI_API_KEY || null;
}
