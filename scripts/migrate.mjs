// Apply Prisma migrations at build time.
// The schema's datasource uses env("DIRECT_URL") for Migrate (DDL). Different hosting
// integrations expose the non-pooled connection under different names, so resolve a
// sensible fallback here before invoking `prisma migrate deploy`.
import { execSync } from "node:child_process";

if (!process.env.DIRECT_URL) {
  process.env.DIRECT_URL =
    process.env.DATABASE_URL_UNPOOLED ||
    process.env.POSTGRES_URL_NON_POOLING ||
    process.env.POSTGRES_URL ||
    process.env.DATABASE_URL ||
    "";
}

if (!process.env.DATABASE_URL && process.env.POSTGRES_URL) {
  process.env.DATABASE_URL = process.env.POSTGRES_URL;
}

if (!process.env.DATABASE_URL) {
  console.warn("[migrate] DATABASE_URL is not set — skipping prisma migrate deploy.");
  process.exit(0);
}

try {
  execSync("prisma migrate deploy", { stdio: "inherit" });
} catch (err) {
  console.error("[migrate] prisma migrate deploy failed.");
  process.exit(1);
}
