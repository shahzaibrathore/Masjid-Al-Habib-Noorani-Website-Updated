import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getDatabase } from "../_lib/mongodb.js";
import { getAuthenticatedAdmin } from "../_lib/auth.js";

const SETTINGS_KEYS = [
  "prayer_timings",
  "history_sections",
  "activities",
  "map_settings",
  "announcements",
  "notice_template",
  "ai_extra_info",
  "custom_theme_colors",
  "custom_bg_image",
  "custom_bg_opacity",
  "section_bg_settings",
  "section_custom_colors",
  "current_theme_id",
] as const;

const RECORD_COLLECTIONS = [
  "funds",
  "members",
  "transactions",
  "other_fund_entries",
  "expenses",
  "projects",
  "audit_logs",
  "commitments",
  "religious_staff",
  "administrators",
] as const;

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({
      success: false,
      error: "Method not allowed",
    });
  }

  try {
    const db = await getDatabase();
    const admin = await getAuthenticatedAdmin(req, db);

    if (!admin || admin.role !== "admin") {
      return res.status(401).json({
        success: false,
        error: "Admin authentication required",
      });
    }

    const data: Record<string, unknown> = {};

    const settings = await db
      .collection<{ _id: string; value?: unknown }>("portal_settings")
      .find(
        { _id: { $in: [...SETTINGS_KEYS] } },
        { projection: { _id: 1, value: 1 } },
      )
      .toArray();

    for (const key of SETTINGS_KEYS) {
      const setting = settings.find((item) => item._id === key);
      data[key] = setting?.value ?? null;
    }

    for (const collectionName of RECORD_COLLECTIONS) {
      data[collectionName] = await db
        .collection(collectionName)
        .find({})
        .toArray();
    }

    return res.status(200).json({
      success: true,
      data,
      admin: {
        username: admin.username,
        role: admin.role,
      },
    });
  } catch (error) {
    console.error("[ADMIN DATA API] Read failed:", error);

    return res.status(500).json({
      success: false,
      error: "Unable to load admin data",
    });
  }
}
