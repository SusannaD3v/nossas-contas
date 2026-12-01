export const PIN_COOKIE_NAME = "gastos_irmas_pin_session";
export const PIN_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 90; // 90 days

function getSecret(): string {
  const secret = process.env.SESSION_SECRET || process.env.APP_PIN;
  if (!secret) {
    throw new Error("SESSION_SECRET ou APP_PIN não configurado.");
  }
  return secret;
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function signPayload(payload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  return toHex(sig);
}

export async function createPinSessionToken(): Promise<string> {
  const expiresAt = Date.now() + PIN_COOKIE_MAX_AGE_SECONDS * 1000;
  const payload = `v1.${expiresAt}`;
  const sig = await signPayload(payload);
  return `${payload}.${sig}`;
}

export async function verifyPinSessionToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;

  const [version, expiresAtStr, sig] = parts;
  if (version !== "v1") return false;

  const expiresAt = Number(expiresAtStr);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) return false;

  try {
    const expectedSig = await signPayload(`${version}.${expiresAtStr}`);
    return constantTimeEqual(sig, expectedSig);
  } catch {
    return false;
  }
}

export function verifyRawPin(inputPin: string): boolean {
  const configuredPin = process.env.APP_PIN;
  if (!configuredPin) {
    throw new Error("Variável de ambiente APP_PIN não configurada.");
  }
  return constantTimeEqual(inputPin.trim(), configuredPin.trim());
}
