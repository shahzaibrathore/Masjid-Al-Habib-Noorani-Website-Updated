import type { VercelRequest, VercelResponse } from "@vercel/node";
import argon2 from "argon2";
import { createHmac } from "node:crypto";
import { getDatabase } from "../_lib/mongodb.js";
import { createAdminSession } from "../_lib/auth.js";

const DUMMY_HASH = argon2.hash(
  "invalid-login-placeholder-never-use-as-a-password",
  { type: argon2.argon2id }
);

function getClientIp(req: VercelRequest): string {
  const forwarded = req.headers["x-forwarded-for"];
  const value = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  return value?.split(",")[0]?.trim() || "unknown";
}

function getIpHash(ip: string): string {
  const secret = process.env.SESSION_SECRET;

  if (!secret || secret.length < 60) {
    throw new Error("SESSION_SECRET is missing or too short.");
  }

  return createHmac("sha256", secret).update(ip).digest("hex");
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
    const body = req.body as {
      username?: unknown;
      password?: unknown;
    } | undefined;

    if (
      !body ||
      typeof body.username !== "string" ||
      typeof body.password !== "string"
    ) {
      return res.status(400).json({ error: "Invalid login details." });
    }

    const username = body.username.trim().toLowerCase();
    const password = body.password;

    if (
      !/^[a-z0-9._-]{3,64}$/.test(username) ||
      password.length < 1 ||
      password.length > 256
    ) {
      return res.status(400).json({ error: "Invalid login details." });
    }

    const db = await getDatabase();
    const attempts = db.collection("admin_login_attempts");
    const ipHash = getIpHash(getClientIp(req));
    const now = new Date();


    const recentFailures = await attempts.countDocuments({
      ipHash,
      createdAt: { $gt: new Date(now.getTime() - 15 * 60 * 1000) },
    });

    if (recentFailures >= 5) {
      return res.status(429).json({
        error: "Too many login attempts. Please try again in 15 minutes.",
      });
    }

    const user = await db.collection("admin_users").findOne({
      username,
      active: true,
    });

    const storedHash =
      user && typeof user.passwordHash === "string"
        ? user.passwordHash
        : await DUMMY_HASH;

    let passwordMatches = false;

    try {
      passwordMatches = await argon2.verify(storedHash, password);
    } catch {
      passwordMatches = false;
    }

    if (!user || !passwordMatches) {
      await attempts.insertOne({
        ipHash,
        createdAt: now,
      });

      return res.status(401).json({
        error: "Username or password is incorrect.",
      });
    }

    if (!user._id || typeof user.role !== "string") {
      return res.status(403).json({ error: "Account is not configured." });
    }

    await createAdminSession(
      db,
      {
        id: user._id.toString(),
        username: user.username,
        role: user.role,
      },
      res,
    );

    await attempts.deleteMany({ ipHash });

    return res.status(200).json({
      success: true,
      admin: {
        username: user.username,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("[ADMIN LOGIN] Authentication request failed:", error);

    return res.status(500).json({
      error: "Login service is temporarily unavailable.",
    });
  }
}

