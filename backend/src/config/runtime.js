import { randomBytes } from "node:crypto";

const minimumSecretBytes = 32;

export function configureRuntime() {
  const environment = process.env.NODE_ENV;
  if (!environment) throw new Error("Set NODE_ENV to development or production.");

  const demoMode = environment === "development" && !process.env.MONGODB_URI;
  if (demoMode) {
    process.env.JWT_SECRET = randomBytes(48).toString("base64url");
    process.env.BUILDESTATE_DEMO_MODE = "true";
    return true;
  }

  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required outside local demo mode.");
  if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET) < minimumSecretBytes) {
    throw new Error("JWT_SECRET must be configured with at least 32 bytes.");
  }

  process.env.BUILDESTATE_DEMO_MODE = "false";
  return false;
}

export function isDemoMode() {
  return process.env.NODE_ENV === "development" && process.env.BUILDESTATE_DEMO_MODE === "true";
}
