import crypto from "crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "sk_crm_session";

const SESSION_SECRET =
  process.env.CRM_SESSION_SECRET || "sk-elev-crm-dev-session-secret-2026";

export interface ServerSession {
  email: string;
  role: "admin";
  displayName: string;
  issuedAt: number;
}

function signPayload(base64Payload: string): string {
  return crypto
    .createHmac("sha256", SESSION_SECRET)
    .update(base64Payload)
    .digest("base64url");
}

export function createSessionToken(
  session: Omit<ServerSession, "issuedAt">
): string {
  const payload: ServerSession = {
    ...session,
    issuedAt: Date.now(),
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = signPayload(encoded);
  return `${encoded}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined | null
): ServerSession | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const expectedSig = signPayload(encoded);
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as ServerSession;
    if (!parsed.email || parsed.role !== "admin") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function getServerSession(): ServerSession | null {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}
