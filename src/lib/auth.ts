import { createHmac, timingSafeEqual } from "crypto";
import { env } from "./env";

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14;
export const SESSION_COOKIE = "dash_session";

function b64url(buf: Buffer): string {
  return buf.toString("base64url");
}

function sign(payload: string): string {
  return b64url(createHmac("sha256", env.sessionSecret).update(payload).digest());
}

export function createSessionToken(email: string): string {
  const payload = b64url(Buffer.from(JSON.stringify({ e: email, x: Date.now() + SESSION_TTL_MS })));
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const expected = sign(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    return typeof data.x === "number" && data.x > Date.now();
  } catch {
    return false;
  }
}

export function checkCredentials(email: string, password: string): boolean {
  const e = Buffer.from(email);
  const p = Buffer.from(password);
  const ee = Buffer.from(env.adminEmail);
  const pp = Buffer.from(env.adminPassword);
  const emailOk = e.length === ee.length && timingSafeEqual(e, ee);
  const passOk = p.length === pp.length && timingSafeEqual(p, pp);
  return emailOk && passOk;
}
