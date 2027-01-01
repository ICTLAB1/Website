import "server-only";

import {
  X509Certificate,
  constants,
  createCipheriv,
  createDecipheriv,
  createPublicKey,
  publicEncrypt,
  randomBytes,
  type KeyObject,
} from "node:crypto";

import { logger } from "@/lib/logger";
import { gstStateName, normaliseGstin } from "@/lib/gstin";
import type {
  GstinAddress,
  GstinDetails,
  GstinLookup,
} from "@/lib/gstin-lookup";

/**
 * Clear IRP's direct API (NIC e-invoice API v1.04), used for one thing: asking who a GSTIN belongs to.
 *
 * Exactly two calls, both from the server and never from a browser, taken from Clear IRP's
 * "ClearIRP API Documentation":
 *
 *   1. `POST <URL>/eivital/v1.04/auth` — sign in. The credentials are JSON, Base64-encoded, then
 *      encrypted with the e-invoice public key. Headers `client_id`, `client_secret`, `Gstin`. The
 *      answer carries an `AuthToken` and a `Sek`, the session key, which is AES-256-ECB encrypted with
 *      the `AppKey` (32 random bytes) we sent.
 *   2. `GET <URL>/eivital/v1.04/Master/gstin/<GSTIN>` — the taxpayer's details. Headers `client_id`,
 *      `client_secret`, `Gstin`, `user_name`, `AuthToken`. `Data` is decrypted with the `Sek`.
 *
 * Nothing else in that API is used: no invoice (IRN) call of any kind.
 *
 * ## What is configured, and what is not
 *
 * The documentation names the address only as `<URL>` and does not print the public key, so neither
 * is written into this code. They come from the environment, beside the credentials:
 * `CLEARIRP_BASE_URL`, `CLEARIRP_PUBLIC_KEY`, `CLEARIRP_USERNAME`, `CLEARIRP_PASSWORD`,
 * `CLEARIRP_CLIENT_ID`, `CLEARIRP_CLIENT_SECRET`, `CLEARIRP_GSTIN`. Until all seven are present the
 * lookup is simply "not configured".
 *
 * Nothing secret is ever logged, returned or put in an error.
 */

const TIMEOUT_MS = 10_000;
/** The token lives 360 minutes; this renews it a comfortable hour early. */
const TOKEN_TTL_MS = 300 * 60 * 1000;

type Env = Record<string, string | undefined>;

export type ClearIrpConfig = {
  baseUrl: string;
  publicKey: string;
  username: string;
  password: string;
  clientId: string;
  clientSecret: string;
  gstin: string;
};

/** The configuration, or null unless every part is present and the address is https. */
export function clearIrpConfig(env: Env = process.env): ClearIrpConfig | null {
  const value = (name: string) => env[name]?.trim() ?? "";
  const baseUrl = value("CLEARIRP_BASE_URL").replace(/\/+$/, "");
  const gstin = normaliseGstin(value("CLEARIRP_GSTIN"));
  const parts = {
    publicKey: value("CLEARIRP_PUBLIC_KEY"),
    username: value("CLEARIRP_USERNAME"),
    password: env.CLEARIRP_PASSWORD ?? "",
    clientId: value("CLEARIRP_CLIENT_ID"),
    clientSecret: value("CLEARIRP_CLIENT_SECRET"),
  };
  if (!baseUrl || !gstin || Object.values(parts).some((part) => !part))
    return null;
  try {
    // Credentials are sent to this address: https only, and only the origin plus an optional path.
    const url = new URL(baseUrl);
    if (url.protocol !== "https:" || url.search || url.hash) return null;
  } catch {
    return null;
  }
  return { baseUrl, gstin, ...parts };
}

export function clearIrpConfigured(env: Env = process.env): boolean {
  return clearIrpConfig(env) !== null;
}

// ── the cryptography ────────────────────────────────────────────────────────────────────────────

/**
 * The e-invoice public key, from whichever form it was pasted in: PEM, a bare Base64 body (which is
 * what fits on one line in a secret), or a certificate. A literal `\n` is treated as a line break.
 */
export function parsePublicKey(raw: string): KeyObject {
  const body = raw
    .replace(/-----[^-]+-----/g, "")
    .replace(/\\n/g, "")
    .replace(/\s+/g, "");
  const der = Buffer.from(body, "base64");
  const attempts: Array<() => KeyObject> = [
    () => createPublicKey({ key: der, format: "der", type: "spki" }),
    () => createPublicKey({ key: der, format: "der", type: "pkcs1" }),
    () => new X509Certificate(der).publicKey,
  ];
  for (const attempt of attempts) {
    try {
      return attempt();
    } catch {
      // try the next form
    }
  }
  throw new Error("The Clear IRP public key could not be read.");
}

/** RSA, PKCS#1 v1.5 padding (the padding NIC's own samples use; the document does not restate it). */
export function encryptCredentials(
  credentials: {
    userName: string;
    password: string;
    appKey: Buffer;
    forceRefresh?: boolean;
  },
  publicKey: KeyObject,
): string {
  const json = JSON.stringify({
    UserName: credentials.userName,
    Password: credentials.password,
    AppKey: credentials.appKey.toString("base64"),
    ForceRefreshAccessToken: credentials.forceRefresh ?? false,
  });
  // "Json ... is encoded using Base64 and then encrypted using e-Invoice public Key".
  const encoded = Buffer.from(
    Buffer.from(json, "utf8").toString("base64"),
    "utf8",
  );
  return publicEncrypt(
    { key: publicKey, padding: constants.RSA_PKCS1_PADDING },
    encoded,
  ).toString("base64");
}

export function aesEcbDecrypt(key: Buffer, data: Buffer): Buffer {
  const decipher = createDecipheriv("aes-256-ecb", key, null);
  return Buffer.concat([decipher.update(data), decipher.final()]);
}

export function aesEcbEncrypt(key: Buffer, data: Buffer): Buffer {
  const cipher = createCipheriv("aes-256-ecb", key, null);
  return Buffer.concat([cipher.update(data), cipher.final()]);
}

// ── the two calls ───────────────────────────────────────────────────────────────────────────────

type Session = { token: string; sek: Buffer; expiresAt: number };
let session: Session | null = null;
let signingIn: Promise<Session | "unreachable" | "refused"> | null = null;

/** For tests. */
export function __resetClearIrpSession() {
  session = null;
  signingIn = null;
}

type Envelope = {
  status: unknown;
  data: unknown;
  error: string | null;
  info: string | null;
};

const lower = (object: Record<string, unknown>, name: string) =>
  object[name] ??
  object[name.toLowerCase()] ??
  object[name.charAt(0).toLowerCase() + name.slice(1)];

/** The envelope as the API sends it, whichever way round it capitalises "Status", "Data" and so on. */
function readEnvelope(body: unknown): Envelope | null {
  if (!body || typeof body !== "object") return null;
  const object = body as Record<string, unknown>;
  const error = lower(object, "ErrorDetails");
  const info = lower(object, "InfoDtls");
  return {
    status: lower(object, "Status"),
    data: lower(object, "Data"),
    error:
      typeof error === "string" ? error : error ? JSON.stringify(error) : null,
    info: typeof info === "string" ? info : null,
  };
}

const succeeded = (status: unknown) => String(status) === "1";

/** The provider's error message, decoded where it arrives Base64-encoded. Never contains a secret. */
function errorMessage(raw: string | null): string {
  if (!raw) return "";
  let text = raw;
  try {
    const decoded = Buffer.from(raw, "base64").toString("utf8");
    if (decoded.trim().startsWith("{") || decoded.trim().startsWith("["))
      text = decoded;
  } catch {
    // not Base64
  }
  try {
    const parsed = JSON.parse(text) as unknown;
    const first = Array.isArray(parsed) ? parsed[0] : parsed;
    if (first && typeof first === "object") {
      const entry = first as Record<string, unknown>;
      return [entry.ErrorCode, entry.ErrorMessage]
        .filter(Boolean)
        .join(" ")
        .slice(0, 300);
    }
  } catch {
    // plain text
  }
  return text.slice(0, 300);
}

async function post(
  url: string,
  headers: Record<string, string>,
  body: unknown,
): Promise<unknown | "unreachable" | "refused"> {
  return send(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json",
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

async function get(
  url: string,
  headers: Record<string, string>,
): Promise<unknown | "unreachable" | "refused"> {
  return send(url, {
    method: "GET",
    headers: { accept: "application/json", ...headers },
  });
}

async function send(
  url: string,
  init: RequestInit,
): Promise<unknown | "unreachable" | "refused"> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (error) {
    // Reason only: never the URL (it carries the GSTIN) and never a header.
    logger.warn("clearirp_unreachable", {
      message:
        error instanceof Error ? error.message.split("\n")[0] : "fetch failed",
    });
    return "unreachable";
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    logger.warn("clearirp_unparseable", { status: response.status });
    return "refused";
  }
  // An error envelope can arrive with a non-2xx status; the caller reads it, so it is returned either way.
  if (!response.ok && !readEnvelope(body)) {
    logger.warn("clearirp_refused", { status: response.status });
    return "refused";
  }
  return body;
}

async function signIn(
  config: ClearIrpConfig,
  forceRefresh: boolean,
): Promise<Session | "unreachable" | "refused"> {
  let publicKey: KeyObject;
  try {
    publicKey = parsePublicKey(config.publicKey);
  } catch {
    logger.warn("clearirp_public_key_unreadable", {});
    return "refused";
  }

  const appKey = randomBytes(32);
  const body = await post(
    `${config.baseUrl}/eivital/v1.04/auth`,
    {
      client_id: config.clientId,
      client_secret: config.clientSecret,
      Gstin: config.gstin,
    },
    {
      Data: encryptCredentials(
        {
          userName: config.username,
          password: config.password,
          appKey,
          forceRefresh,
        },
        publicKey,
      ),
    },
  );
  if (body === "unreachable" || body === "refused") return body;

  const envelope = readEnvelope(body);
  if (
    !envelope ||
    !succeeded(envelope.status) ||
    !envelope.data ||
    typeof envelope.data !== "object"
  ) {
    // The reason the API gives (wrong password, GSTIN not enabled, ...), without anything we sent.
    logger.warn("clearirp_signin_refused", {
      reason: errorMessage(envelope?.error ?? null),
    });
    return "refused";
  }

  const data = envelope.data as Record<string, unknown>;
  const token = lower(data, "AuthToken");
  const encryptedSek = lower(data, "Sek");
  if (typeof token !== "string" || typeof encryptedSek !== "string")
    return "refused";
  try {
    const sek = aesEcbDecrypt(appKey, Buffer.from(encryptedSek, "base64"));
    return { token, sek, expiresAt: Date.now() + TOKEN_TTL_MS };
  } catch {
    logger.warn("clearirp_sek_undecryptable", {});
    return "refused";
  }
}

async function getSession(
  config: ClearIrpConfig,
  forceNew: boolean,
): Promise<Session | "unreachable" | "refused"> {
  if (!forceNew && session && session.expiresAt > Date.now()) return session;
  // One sign-in at a time, however many forms are waiting on it.
  signingIn ??= signIn(config, false)
    .then((result) => {
      if (typeof result !== "string") session = result;
      return result;
    })
    .finally(() => {
      signingIn = null;
    });
  return signingIn;
}

// ── turning the answer into what the site uses ──────────────────────────────────────────────────

const STATUS_WORDS: Record<string, string> = {
  ACT: "Active",
  CNL: "Cancelled",
  INA: "Inactive",
  SUS: "Suspended",
};

const text = (value: unknown): string | null => {
  if (value === null || value === undefined) return null;
  const out = String(value).trim();
  return out ? out : null;
};

function join(parts: Array<string | null>): string | null {
  const kept = parts.filter((part): part is string => Boolean(part));
  return kept.length > 0 ? kept.join(", ") : null;
}

/** The decrypted `Data` of Get GSTIN Details, read into the site's own shape. */
export function readGstinDetails(
  gstin: string,
  data: Record<string, unknown>,
): GstinDetails {
  const get = (name: string) => text(lower(data, name));
  const stateCode = (get("StateCode") ?? gstin.slice(0, 2)).padStart(2, "0");
  const pincode = get("AddrPncd");
  const address: GstinAddress = {
    line1: join([get("AddrFlno"), get("AddrBno"), get("AddrBnm")]),
    line2: join([get("AddrSt"), get("AddrLoc")]),
    city: get("AddrLoc"),
    state: gstStateName(`${stateCode}AAAAA0000A1Z5`),
    postcode: pincode && /^\d{6}$/.test(pincode) ? pincode : pincode,
  };
  const code = get("Status");
  return {
    gstin: get("Gstin") ?? gstin,
    valid: true,
    // Only ACT is shown in the documentation's sample; the other words are NIC's. Anything else is kept as sent.
    status: code ? (STATUS_WORDS[code.toUpperCase()] ?? code) : null,
    stateCode,
    stateName: address.state,
    legalName: get("LegalName"),
    tradeName: get("TradeName"),
    address: Object.values(address).some(Boolean) ? address : null,
    constitution: null,
    taxpayerType: get("TxpType"),
    registeredOn: get("DtReg"),
    cancelledOn: get("DtDReg"),
    source: "search",
  };
}

/** Whatever `Data` decrypts to: JSON, or JSON that has been Base64-encoded once more. */
function parseDecrypted(plain: Buffer): Record<string, unknown> | null {
  const attempt = (input: string) => {
    try {
      const value = JSON.parse(input) as unknown;
      return value && typeof value === "object"
        ? (value as Record<string, unknown>)
        : null;
    } catch {
      return null;
    }
  };
  const direct = attempt(plain.toString("utf8"));
  if (direct) return direct;
  return attempt(
    Buffer.from(plain.toString("utf8").trim(), "base64").toString("utf8"),
  );
}

/** Words in an error that mean "our token is no good", so a fresh sign-in is worth one retry. */
const TOKEN_TROUBLE = /token|session|expire|unauthori[sz]ed/i;
/** Words that mean the GSTIN itself is not known to the system. */
const NOT_KNOWN =
  /not\s*(found|exist|registered|available)|invalid\s*gstin|no\s*record/i;

export async function clearIrpLookup(
  entered: string,
  env: Env = process.env,
): Promise<GstinLookup> {
  const gstin = normaliseGstin(entered);
  if (!gstin) return { ok: false, reason: "malformed" };
  const config = clearIrpConfig(env);
  if (!config) return { ok: false, reason: "not_configured" };

  for (const attempt of [0, 1]) {
    const current = await getSession(config, attempt === 1);
    if (current === "unreachable" || current === "refused")
      return { ok: false, reason: current };

    const body = await get(
      `${config.baseUrl}/eivital/v1.04/Master/gstin/${encodeURIComponent(gstin)}`,
      {
        client_id: config.clientId,
        client_secret: config.clientSecret,
        Gstin: config.gstin,
        user_name: config.username,
        AuthToken: current.token,
      },
    );
    if (body === "unreachable" || body === "refused")
      return { ok: false, reason: body };

    const envelope = readEnvelope(body);
    if (!envelope) return { ok: false, reason: "refused" };

    if (!succeeded(envelope.status)) {
      const message = errorMessage(envelope.error);
      if (attempt === 0 && TOKEN_TROUBLE.test(message)) {
        session = null;
        continue;
      }
      logger.warn("clearirp_lookup_refused", { reason: message });
      return {
        ok: false,
        reason: NOT_KNOWN.test(message) ? "not_found" : "refused",
      };
    }

    if (typeof envelope.data !== "string")
      return { ok: false, reason: "refused" };
    try {
      const plain = aesEcbDecrypt(
        current.sek,
        Buffer.from(envelope.data, "base64"),
      );
      const data = parseDecrypted(plain);
      if (!data) return { ok: false, reason: "refused" };
      const details = readGstinDetails(gstin, data);
      return details.legalName || details.status
        ? { ok: true, details }
        : { ok: false, reason: "not_found" };
    } catch {
      logger.warn("clearirp_data_undecryptable", {});
      // Most likely the session key has changed under us: sign in afresh once.
      if (attempt === 0) {
        session = null;
        continue;
      }
      return { ok: false, reason: "refused" };
    }
  }
  return { ok: false, reason: "refused" };
}
