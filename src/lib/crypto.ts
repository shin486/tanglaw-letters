import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH_BYTES = 12;

declare global {
  var __tanglawDevKeyWarned: boolean | undefined;
}

export interface EncryptedPayload {
  ciphertext: string;
  iv: string;
  authTag: string;
  keyVersion: number;
}

export function getEncryptionKey(): Buffer {
  const raw = process.env.LETTER_ENCRYPTION_KEY?.trim();

  if (raw) {
    if (!/^[0-9a-fA-F]{64}$/.test(raw)) {
      throw new Error(
        "LETTER_ENCRYPTION_KEY must be exactly 64 hexadecimal characters (32 bytes)."
      );
    }
    return Buffer.from(raw, "hex");
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "LETTER_ENCRYPTION_KEY is required in production (generate with: openssl rand -hex 32)."
    );
  }

  if (!globalThis.__tanglawDevKeyWarned) {
    globalThis.__tanglawDevKeyWarned = true;
    console.warn(
      "[Tanglaw II] LETTER_ENCRYPTION_KEY is not set; using a development-only fallback key."
    );
  }

  return createHash("sha256")
    .update("tanglaw-ii-dev-fallback-encryption-key-v1")
    .digest();
}

export function encryptLetterBody(plaintext: string): EncryptedPayload {
  const key = getEncryptionKey();
  const iv = randomBytes(IV_LENGTH_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return {
    ciphertext: encrypted.toString("base64"),
    iv: iv.toString("base64"),
    authTag: authTag.toString("base64"),
    keyVersion: 1,
  };
}

export function decryptLetterBody(payload: {
  ciphertext: string;
  iv: string;
  authTag: string;
}): string {
  const key = getEncryptionKey();
  const iv = Buffer.from(payload.iv, "base64");
  const authTag = Buffer.from(payload.authTag, "base64");
  const ciphertext = Buffer.from(payload.ciphertext, "base64");

  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
}

export function constantTimeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    return false;
  }
  return timingSafeEqual(bufA, bufB);
}
