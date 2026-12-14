import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getDatabase } from "../_lib/mongodb.js";
import { getAuthenticatedAdmin } from "../_lib/auth.js";
import { withMongoTransaction } from "../_lib/transactions.js";
import { writeAuditLog } from "../_lib/audit.js";

const ALLOWED_KEYS = [
  "prayer_timings",
  "announcements",
  "history_sections",
  "activities",
  "map_settings",
] as const;

type SettingKey = (typeof ALLOWED_KEYS)[number];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSameOrigin(req: VercelRequest): boolean {
  const origin = req.headers.origin;
  if (!origin) return false;

  try {
    const originHost = new URL(origin).host.toLowerCase();
    const requestHosts = [
      req.headers.host,
      req.headers["x-forwarded-host"],
    ]
      .flatMap((value) => Array.isArray(value) ? value : [value])
      .filter((value): value is string => Boolean(value))
      .map((value) => value.toLowerCase());

    return requestHosts.includes(originHost);
  } catch {
    return false;
  }
}

function validString(
  value: unknown,
  minLength = 0,
  maxLength = 5000,
): value is string {
  return (
    typeof value === "string" &&
    value.trim().length >= minLength &&
    value.length <= maxLength
  );
}

function validId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[a-zA-Z0-9_-]{1,100}$/.test(value)
  );
}

function validateItems(
  value: unknown,
  key: SettingKey,
): boolean {
  if (key === "map_settings") {
    if (!isRecord(value)) return false;

    if (
      !validId(value.id) ||
      !validString(value.iframeUrl, 1, 3000) ||
      !validString(value.address, 1, 500) ||
      (value.details !== undefined && !validString(value.details, 0, 2000))
    ) {
      return false;
    }

    try {
      const url = new URL(value.iframeUrl);
      if (
        url.protocol !== "https:" ||
        !["google.com", "www.google.com"].includes(url.hostname) ||
        !url.pathname.startsWith("/maps/embed")
      ) {
        return false;
      }
    } catch {
      return false;
    }

    return true;
  }

  if (!Array.isArray(value) || value.length > 500) return false;

  const seenIds = new Set<string>();

  for (const item of value) {
    if (!isRecord(item) || !validId(item.id) || seenIds.has(item.id)) {
      return false;
    }

    seenIds.add(item.id);

    if (key === "prayer_timings") {
      if (
        !validString(item.prayerName, 1, 100) ||
        !validString(item.azaanTime, 1, 20) ||
        !validString(item.prayerTime, 1, 20) ||
        !validString(item.notes, 0, 1000)
      ) {
        return false;
      }
    }

    if (key === "announcements") {
      if (
        !validString(item.title, 1, 200) ||
        !validString(item.content, 1, 10000) ||
        typeof item.active !== "boolean" ||
        !validString(item.expiryDate, 0, 30) ||
        !validString(item.createdAt, 0, 30) ||
        (item.imageUrl !== undefined && !validString(item.imageUrl, 0, 3000)) ||
        (item.showImage !== undefined && typeof item.showImage !== "boolean")
      ) {
        return false;
      }
    }

    if (key === "history_sections") {
      if (
        !validString(item.title, 1, 200) ||
        !validString(item.content, 1, 10000) ||
        typeof item.sortOrder !== "number" ||
        !Number.isFinite(item.sortOrder)
      ) {
        return false;
      }
    }

    if (key === "activities") {
      if (
        !validString(item.title, 1, 200) ||
        !validString(item.timing, 1, 200) ||
        !validString(item.description, 0, 5000) ||
        typeof item.sortOrder !== "number" ||
        !Number.isFinite(item.sortOrder)
      ) {
        return false;
      }
    }
  }

  return true;
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "GET") {
    try {
      const db = await getDatabase();
      const admin = await getAuthenticatedAdmin(req, db);

      if (!admin || admin.role !== "admin") {
        return res.status(401).json({
          success: false,
          error: "Admin authentication required.",
        });
      }

      const collection = db.collection<{
        _id: string;
        value?: unknown;
      }>("portal_settings");

      const settings: Partial<Record<SettingKey, unknown>> = {};

      await Promise.all(
        ALLOWED_KEYS.map(async (key) => {
          const doc = await collection.findOne(
            { _id: key },
            { projection: { _id: 0, value: 1 } },
          );

          settings[key] = doc?.value ?? null;
        }),
      );

      return res.status(200).json({
        success: true,
        settings,
      });
    } catch (error) {
      console.error("[ADMIN SETTINGS API] Load failed:", error);

      return res.status(500).json({
        success: false,
        error: "Unable to load administrator settings.",
      });
    }
  }
  if (req.method !== "PUT") {
    res.setHeader("Allow", "GET, PUT");
    return res.status(405).json({
      success: false,
      error: "Method not allowed.",
    });
  }

  if (!isSameOrigin(req)) {
    return res.status(403).json({
      success: false,
      error: "Request not allowed.",
    });
  }

  try {
    const db = await getDatabase();
    const admin = await getAuthenticatedAdmin(req, db);

    if (!admin || admin.role !== "admin") {
      return res.status(401).json({
        success: false,
        error: "Admin authentication required.",
      });
    }

    if (!isRecord(req.body)) {
      return res.status(400).json({
        success: false,
        error: "Invalid request body.",
      });
    }

    if (req.body.action === "restore") {
      const settings = req.body.settings;

      if (
        !isRecord(settings) ||
        !ALLOWED_KEYS.every(
          (settingKey) =>
            Object.prototype.hasOwnProperty.call(settings, settingKey) &&
            validateItems(settings[settingKey], settingKey),
        )
      ) {
        return res.status(400).json({
          success: false,
          error: "Invalid or incomplete website settings backup.",
        });
      }

      await withMongoTransaction(async (txDb, session) => {
        const collection = txDb.collection<{
          _id: SettingKey;
          value?: unknown;
        }>("portal_settings");

        for (const settingKey of ALLOWED_KEYS) {
          const value = settings[settingKey];
          const previous = await collection.findOne(
            { _id: settingKey },
            { session },
          );

          await collection.updateOne(
            { _id: settingKey },
            { $set: { value } },
            { upsert: true, session },
          );

          await writeAuditLog(txDb, session, req, admin, {
            action: "RESTORE",
            module: "Public Site Settings",
            recordId: settingKey,
            oldValue: previous?.value ?? null,
            newValue: value,
          });
        }
      });

      return res.status(200).json({
        success: true,
        message: "Website settings restored successfully.",
      });
    }

    const { key, value } = req.body;

    if (
      typeof key !== "string" ||
      !ALLOWED_KEYS.includes(key as SettingKey) ||
      !validateItems(value, key as SettingKey)
    ) {
      return res.status(400).json({
        success: false,
        error: "Invalid or unsupported setting data.",
      });
    }

    const settingKey = key as SettingKey;

    await withMongoTransaction(async (txDb, session) => {
      const collection = txDb.collection<{
        _id: string;
        value?: unknown;
      }>("portal_settings");

      const previous = await collection.findOne(
        { _id: settingKey },
        { session },
      );

      await collection.updateOne(
        { _id: settingKey },
        { $set: { value } },
        { upsert: true, session },
      );

      await writeAuditLog(txDb, session, req, admin, {
        action: "EDIT",
        module: "Public Site Settings",
        recordId: settingKey,
        oldValue: previous?.value ?? null,
        newValue: value,
      });
    });

    return res.status(200).json({
      success: true,
      key: settingKey,
      message: "Setting saved successfully.",
    });
  } catch (error) {
    console.error("[ADMIN SETTINGS API] Save failed:", error);

    return res.status(500).json({
      success: false,
      error: "Unable to save setting.",
    });
  }
}


