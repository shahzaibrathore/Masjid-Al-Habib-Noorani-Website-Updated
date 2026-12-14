import type { VercelRequest, VercelResponse } from "@vercel/node";
import { getDatabase } from "../_lib/mongodb.js";
import { destroyAdminSession } from "../_lib/auth.js";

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

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  if (!isSameOrigin(req)) {
    return res.status(403).json({ error: "Request not allowed." });
  }

  try {
    const db = await getDatabase();

    await destroyAdminSession(req, db, res);

    return res.status(200).json({
      success: true,
      message: "Logged out successfully.",
    });
  } catch (error) {
    console.error("[ADMIN LOGOUT] Request failed:", error);

    return res.status(500).json({
      error: "Logout service is temporarily unavailable.",
    });
  }
}
