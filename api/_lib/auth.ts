import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  createHmac,
  randomBytes,
} from "node:crypto";
import {
  ObjectId,
  type Db,
} from "mongodb";

const COOKIE_NAME = "masjid_admin_session";
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000;
const SESSION_COLLECTION = "admin_auth_sessions";
const USER_COLLECTION = "admin_users";

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;

  if (!secret || secret.length < 60) {
    throw new Error("SESSION_SECRET is missing or too short.");
  }

  return secret;
}

function hashToken(token: string): string {
  return createHmac("sha256", getSessionSecret())
    .update(token)
    .digest("hex");
}

function cookieOptions(): string {
  const parts = [
    `${COOKIE_NAME}=`,
    "HttpOnly",
    "SameSite=Strict",
    "Path=/",
  ];

  if (process.env.NODE_ENV === "production" || process.env.VERCEL) {
    parts.push("Secure");
  }

  return parts.join("; ");
}

function readCookie(req: VercelRequest): string | null {
  const header = req.headers.cookie;

  if (!header) return null;

  const item = header
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE_NAME}=`));

  if (!item) return null;

  const token = item.slice(COOKIE_NAME.length + 1);

  if (!/^[A-Za-z0-9_-]{40,100}$/.test(token)) {
    return null;
  }

  return token;
}

export type AuthenticatedAdmin = {
  id: string;
  username: string;
  role: string;
};

export async function createAdminSession(
  db: Db,
  user: AuthenticatedAdmin,
  res: VercelResponse,
): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_DURATION_MS);

  await db.collection(SESSION_COLLECTION).insertOne({
    tokenHash: hashToken(token),
    userId: new ObjectId(user.id),
    username: user.username,
    role: user.role,
    createdAt: now,
    expiresAt,
  });

  const cookie = [
    `${COOKIE_NAME}=${token}`,
    "HttpOnly",
    "SameSite=Strict",
    "Path=/",
    `Max-Age=${Math.floor(SESSION_DURATION_MS / 1000)}`,
  ];

  if (process.env.NODE_ENV === "production" || process.env.VERCEL) {
    cookie.push("Secure");
  }

  res.setHeader("Set-Cookie", cookie.join("; "));
}

export async function getAuthenticatedAdmin(
  req: VercelRequest,
  db: Db,
): Promise<AuthenticatedAdmin | null> {
  const token = readCookie(req);

  if (!token) return null;

  const session = await db.collection(SESSION_COLLECTION).findOne({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  });

  if (!session || !(session.userId instanceof ObjectId)) {
    return null;
  }

  const user = await db.collection(USER_COLLECTION).findOne({
    _id: session.userId,
    active: true,
  });

  if (!user || typeof user.username !== "string") {
    return null;
  }

  if (user.role !== "admin") {
    return null;
  }

  return {
    id: user._id.toString(),
    username: user.username,
    role: user.role,
  };
}

export async function destroyAdminSession(
  req: VercelRequest,
  db: Db,
  res: VercelResponse,
): Promise<void> {
  const token = readCookie(req);

  if (token) {
    await db.collection(SESSION_COLLECTION).deleteOne({
      tokenHash: hashToken(token),
    });
  }

  const cookie = [
    `${COOKIE_NAME}=`,
    "HttpOnly",
    "SameSite=Strict",
    "Path=/",
    "Max-Age=0",
  ];

  if (process.env.NODE_ENV === "production" || process.env.VERCEL) {
    cookie.push("Secure");
  }

  res.setHeader("Set-Cookie", cookie.join("; "));
}
