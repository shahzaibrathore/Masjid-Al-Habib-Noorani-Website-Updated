import { randomUUID } from "node:crypto";
import type { VercelRequest } from "@vercel/node";
import type { ClientSession, Db } from "mongodb";
import type { AuthenticatedAdmin } from "./auth.js";

export type AuditAction =
  | "ADD"
  | "EDIT"
  | "DELETE"
  | "PASSWORD_CHANGE"
  | "RESTORE"
  | "BACKUP_CREATE"
  | "BACKUP_RESTORE";

export interface AuditDetails {
  action: AuditAction;
  module: string;
  recordId: string;
  oldValue?: unknown;
  newValue?: unknown;
}

const SENSITIVE_KEY_PATTERN =
  /password|token|session|authorization|cookie|credential|api.?key|secretkey|secret_key/i;

function getClientIp(req: VercelRequest): string {
  const forwarded = req.headers["x-forwarded-for"];
  const forwardedValue = Array.isArray(forwarded)
    ? forwarded[0]
    : forwarded;

  const realIp = req.headers["x-real-ip"];
  const realIpValue = Array.isArray(realIp) ? realIp[0] : realIp;

  return (
    forwardedValue?.split(",")[0]?.trim() ||
    realIpValue?.trim() ||
    "unknown"
  ).slice(0, 100);
}

function sanitizeValue(value: unknown): unknown {
  if (value === null || value === undefined) {
    return value ?? null;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }

  if (typeof value === "object") {
    const cleaned: Record<string, unknown> = {};

    for (const [key, item] of Object.entries(value)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        continue;
      }

      cleaned[key] = sanitizeValue(item);
    }

    return cleaned;
  }

  return value;
}

function serializeAuditValue(value: unknown): string {
  if (value === undefined || value === null || value === "") {
    return "";
  }

  let parsedValue = value;

  // Existing frontend callers sometimes supply JSON strings.
  if (typeof value === "string") {
    try {
      parsedValue = JSON.parse(value);
    } catch {
      return value.slice(0, 20000);
    }
  }

  try {
    const serialized = JSON.stringify(sanitizeValue(parsedValue));
    return (serialized ?? "").slice(0, 20000);
  } catch {
    return "[unserializable audit value]";
  }
}

/**
 * Inserts an audit record using the caller's MongoDB transaction.
 * The caller must commit or abort the transaction.
 */
export async function writeAuditLog(
  db: Db,
  session: ClientSession,
  req: VercelRequest,
  admin: AuthenticatedAdmin,
  details: AuditDetails,
): Promise<void> {
  const id = `audit-${randomUUID()}`;

  const record = {
    _id: id,
    id,
    adminId: admin.id,
    action: details.action,
    module: details.module.slice(0, 120),
    recordId: details.recordId.slice(0, 200),
    oldValue: serializeAuditValue(details.oldValue),
    newValue: serializeAuditValue(details.newValue),
    ipAddress: getClientIp(req),
    timestamp: new Date().toISOString(),
  };

  await db.collection<{ _id: string } & Record<string, unknown>>("audit_logs").insertOne(record, { session });
}

