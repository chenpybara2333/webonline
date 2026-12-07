import crypto from "node:crypto";
import { io } from "next/cache";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "webonline_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 小时

export interface AdminSession {
  username: string;
  issuedAt: number;
}

export function getAdminCredentials(): {
  username: string;
  password: string;
  isUsingDefaultPassword: boolean;
} {
  const envUser = process.env.ADMIN_USERNAME?.trim();
  const envPass = process.env.ADMIN_PASSWORD?.trim();
  return {
    username: envUser || "admin",
    password: envPass || "admin",
    isUsingDefaultPassword: !envPass,
  };
}

function getSigningSecret(): string {
  const explicit = process.env.ADMIN_SESSION_SECRET?.trim();
  if (explicit && explicit.length >= 16) {
    return explicit;
  }
  // 学习原型环境回退密钥：基于项目配置派生，避免未设环境变量时崩溃
  const seed = [
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
    getAdminCredentials().password,
    "webonline-admin-session-v1",
  ].join("|");
  return crypto.createHash("sha256").update(seed).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function verifyAdminCredentials(
  username: string,
  password: string
): boolean {
  const expected = getAdminCredentials();
  return (
    safeEqual(username.trim(), expected.username) &&
    safeEqual(password, expected.password)
  );
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(payloadB64)
    .digest("base64url");
}

export function createAdminSessionToken(username: string): string {
  const payload: AdminSession = {
    username,
    issuedAt: Math.floor(Date.now() / 1000),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function verifyAdminSessionToken(token: string): AdminSession | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, providedSig] = parts;
  if (!payloadB64 || !providedSig) return null;

  const expectedSig = signPayload(payloadB64);
  if (!safeEqual(providedSig, expectedSig)) {
    return null;
  }

  try {
    const raw = Buffer.from(payloadB64, "base64url").toString("utf8");
    const parsed = JSON.parse(raw) as Partial<AdminSession>;
    if (
      typeof parsed.username !== "string" ||
      typeof parsed.issuedAt !== "number"
    ) {
      return null;
    }

    const nowSec = Math.floor(Date.now() / 1000);
    if (nowSec - parsed.issuedAt > SESSION_TTL_SECONDS || parsed.issuedAt > nowSec + 60) {
      return null;
    }

    const expectedUser = getAdminCredentials().username;
    if (!safeEqual(parsed.username, expectedUser)) {
      return null;
    }

    return {
      username: parsed.username,
      issuedAt: parsed.issuedAt,
    };
  } catch {
    return null;
  }
}

export async function setAdminSessionCookie(username: string): Promise<void> {
  const cookieStore = await cookies();
  const token = createAdminSessionToken(username);
  cookieStore.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE_NAME);
}

export async function getAdminSession(): Promise<AdminSession | null> {
  await io();
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAdminSessionToken(token);
}
