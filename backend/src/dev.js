import "dotenv/config";

if (process.env.NODE_ENV && process.env.NODE_ENV !== "development") {
  throw new Error("The development command cannot run with a non-development NODE_ENV.");
}

process.env.NODE_ENV = "development";
await import("./index.js");
