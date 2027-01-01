import {
  constants,
  generateKeyPairSync,
  privateDecrypt,
  randomBytes,
  type KeyObject,
} from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The Clear IRP connection, against a stand-in that behaves the way its documentation says.
 *
 * The stand-in checks what the documentation promises about the request (the headers, the
 * Base64-then-RSA credentials, the AppKey) and answers the way the documentation describes (a Sek
 * encrypted with the AppKey, a Data block encrypted with the Sek). It proves this code follows the
 * document; it does not prove the real service, which needs real credentials.
 */

vi.mock("server-only", () => ({}));
vi.mock("@/lib/logger", () => ({
  logger: { warn: () => {}, info: () => {}, error: () => {} },
}));

const GSTIN = "29AWGPV7107B1Z1";
const OURS = "07AAICT5606J1Z4";
const BASE = "https://irp.example.test";

const { publicKey, privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
});
const publicBody = (publicKey as KeyObject)
  .export({ type: "spki", format: "der" })
  .toString("base64");

const ENV = {
  CLEARIRP_BASE_URL: `${BASE}/`,
  CLEARIRP_PUBLIC_KEY: publicBody,
  CLEARIRP_USERNAME: "API_test",
  CLEARIRP_PASSWORD: "Pa$$w0rd!x",
  CLEARIRP_CLIENT_ID: "cid",
  CLEARIRP_CLIENT_SECRET: "csecret",
  CLEARIRP_GSTIN: OURS,
};

const REGISTRY: Record<string, Record<string, unknown>> = {
  [GSTIN]: {
    Gstin: GSTIN,
    TradeName: "VIKAS EXPORTS",
    LegalName: "VIKAS EXPORTS PRIVATE LIMITED",
    AddrBnm: "RAMANAGARA",
    AddrBno: "562160",
    AddrFlno: "1st floor",
    AddrSt: "6th main",
    AddrLoc: "CHANNAPATNA",
    StateCode: 29,
    AddrPncd: 562160,
    TxpType: "REG",
    Status: "ACT",
    BlkStatus: null,
    DtReg: "2021-05-03",
    DtDReg: null,
  },
};

type Call = { url: string; method: string; headers: Record<string, string> };
let calls: Call[];
let sek: Buffer;
let signIns: number;
let knownToken: string;
let rejectNextToken = false;

async function crypto() {
  return import("@/lib/clearirp");
}

function installServer(
  opts: { registry?: typeof REGISTRY; signInStatus?: number } = {},
) {
  const registry = opts.registry ?? REGISTRY;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string, init: RequestInit) => {
      const url = String(input);
      const headers = Object.fromEntries(
        Object.entries((init.headers ?? {}) as Record<string, string>),
      );
      calls.push({ url, method: String(init.method), headers });
      const json = (body: unknown, status = 200) =>
        new Response(JSON.stringify(body), {
          status,
          headers: { "content-type": "application/json" },
        });
      const { aesEcbEncrypt } = await crypto();

      if (url === `${BASE}/eivital/v1.04/auth`) {
        signIns += 1;
        if (opts.signInStatus === 0)
          return json({
            Status: 0,
            Data: null,
            ErrorDetails: "bad password",
            InfoDtls: null,
          });
        const { Data } = JSON.parse(String(init.body)) as { Data: string };
        const plain = privateDecrypt(
          { key: privateKey, padding: constants.RSA_PKCS1_PADDING },
          Buffer.from(Data, "base64"),
        );
        const credentials = JSON.parse(
          Buffer.from(plain.toString("utf8"), "base64").toString("utf8"),
        );
        expect(credentials.UserName).toBe(ENV.CLEARIRP_USERNAME);
        expect(credentials.Password).toBe(ENV.CLEARIRP_PASSWORD);
        const appKey = Buffer.from(credentials.AppKey, "base64");
        expect(appKey).toHaveLength(32);
        expect(credentials.AppKey).toHaveLength(44);
        sek = randomBytes(32);
        knownToken = `token-${signIns}`;
        return json({
          Status: 1,
          Data: {
            ClientId: "cid",
            UserName: "API_test",
            AuthToken: knownToken,
            Sek: aesEcbEncrypt(appKey, sek).toString("base64"),
            TokenExpiry: "2027-01-01 23:00:00",
          },
          ErrorDetails: null,
        });
      }

      const match = url.match(/\/eivital\/v1\.04\/Master\/gstin\/([^/?]+)$/);
      if (match) {
        if (rejectNextToken || headers.AuthToken !== knownToken) {
          rejectNextToken = false;
          return json({
            status: "0",
            data: null,
            ErrorDetails: Buffer.from(
              JSON.stringify([
                { ErrorCode: "1005", ErrorMessage: "Invalid Token" },
              ]),
            ).toString("base64"),
          });
        }
        const record = registry[match[1]!];
        if (!record) {
          return json({
            status: "0",
            data: null,
            ErrorDetails: Buffer.from(
              JSON.stringify([
                { ErrorCode: "3001", ErrorMessage: "GSTIN not found" },
              ]),
            ).toString("base64"),
          });
        }
        return json({
          status: "1",
          data: aesEcbEncrypt(
            sek,
            Buffer.from(JSON.stringify(record)),
          ).toString("base64"),
          ErrorDetails: null,
          InfoDtls: null,
        });
      }
      return json({}, 404);
    }),
  );
}

beforeEach(async () => {
  calls = [];
  signIns = 0;
  rejectNextToken = false;
  (await crypto()).__resetClearIrpSession();
});
afterEach(() => vi.unstubAllGlobals());

describe("configuration", () => {
  it("is off until every part is present, and never plain http", async () => {
    const { clearIrpConfig } = await crypto();
    expect(clearIrpConfig(ENV)).not.toBeNull();
    for (const name of Object.keys(ENV)) {
      expect(clearIrpConfig({ ...ENV, [name]: "" })).toBeNull();
    }
    expect(
      clearIrpConfig({ ...ENV, CLEARIRP_BASE_URL: "http://irp.example.test" }),
    ).toBeNull();
    expect(
      clearIrpConfig({ ...ENV, CLEARIRP_GSTIN: "07AAICT5606J1Z" }),
    ).toBeNull();
  });

  it("reads the public key as PEM, with escaped line breaks, or as a bare one-line body", async () => {
    const { parsePublicKey } = await crypto();
    const pem = (publicKey as KeyObject)
      .export({ type: "spki", format: "pem" })
      .toString();
    for (const form of [pem, pem.replace(/\n/g, "\\n"), publicBody]) {
      expect(parsePublicKey(form).asymmetricKeyType).toBe("rsa");
    }
    expect(() => parsePublicKey("not a key")).toThrow();
  });
});

describe("Get GSTIN details", () => {
  it("signs in once, then reads the taxpayer and maps it to the site's shape", async () => {
    installServer();
    const { clearIrpLookup } = await crypto();
    const result = await clearIrpLookup(GSTIN, ENV);

    expect(result).toMatchObject({
      ok: true,
      details: {
        gstin: GSTIN,
        status: "Active",
        legalName: "VIKAS EXPORTS PRIVATE LIMITED",
        tradeName: "VIKAS EXPORTS",
        stateCode: "29",
        stateName: "Karnataka",
        address: {
          line1: "1st floor, 562160, RAMANAGARA",
          line2: "6th main, CHANNAPATNA",
          city: "CHANNAPATNA",
          postcode: "562160",
        },
        registeredOn: "2021-05-03",
      },
    });

    const [auth, lookup] = calls;
    expect(auth).toMatchObject({
      method: "POST",
      headers: { client_id: "cid", client_secret: "csecret", Gstin: OURS },
    });
    expect(lookup).toMatchObject({
      method: "GET",
      url: `${BASE}/eivital/v1.04/Master/gstin/${GSTIN}`,
      headers: {
        client_id: "cid",
        client_secret: "csecret",
        Gstin: OURS,
        user_name: "API_test",
        AuthToken: "token-1",
      },
    });
  });

  it("reuses the token for the next lookup", async () => {
    installServer();
    const { clearIrpLookup } = await crypto();
    await clearIrpLookup(GSTIN, ENV);
    await clearIrpLookup(GSTIN, ENV);
    expect(signIns).toBe(1);
  });

  it("signs in again, once, when the token is refused", async () => {
    installServer();
    const { clearIrpLookup } = await crypto();
    await clearIrpLookup(GSTIN, ENV);
    rejectNextToken = true;
    const result = await clearIrpLookup(GSTIN, ENV);
    expect(result.ok).toBe(true);
    expect(signIns).toBe(2);
  });

  it("reports a GSTIN the system does not know as not found", async () => {
    installServer();
    const { clearIrpLookup } = await crypto();
    expect(await clearIrpLookup("27AAAPL1234C1ZE", ENV)).toEqual({
      ok: false,
      reason: "not_found",
    });
  });

  it("reports a refused sign-in as refused, not as not found", async () => {
    installServer({ signInStatus: 0 });
    const { clearIrpLookup } = await crypto();
    expect(await clearIrpLookup(GSTIN, ENV)).toEqual({
      ok: false,
      reason: "refused",
    });
  });

  it("reports an unreachable service as unreachable", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("connect ECONNREFUSED");
      }),
    );
    const { clearIrpLookup } = await crypto();
    expect(await clearIrpLookup(GSTIN, ENV)).toEqual({
      ok: false,
      reason: "unreachable",
    });
  });

  it("makes no call when it is not configured", async () => {
    installServer();
    const { clearIrpLookup } = await crypto();
    expect(await clearIrpLookup(GSTIN, {})).toEqual({
      ok: false,
      reason: "not_configured",
    });
    expect(calls).toHaveLength(0);
  });

  it("marks a cancelled registration as cancelled", async () => {
    installServer({
      registry: {
        [GSTIN]: { ...REGISTRY[GSTIN]!, Status: "CNL", DtDReg: "2025-04-01" },
      },
    });
    const { clearIrpLookup } = await crypto();
    const result = await clearIrpLookup(GSTIN, ENV);
    expect(result).toMatchObject({
      ok: true,
      details: { status: "Cancelled", cancelledOn: "2025-04-01" },
    });
  });

  it("uses only the two documented calls and never an invoice one", async () => {
    installServer();
    const { clearIrpLookup } = await crypto();
    await clearIrpLookup(GSTIN, ENV);
    for (const call of calls)
      expect(call.url).toMatch(/\/eivital\/v1\.04\/(auth|Master\/gstin\/)/);
  });
});

describe("secrets", () => {
  it("never writes a credential into the log", async () => {
    const lines: string[] = [];
    vi.doMock("@/lib/logger", () => ({
      logger: {
        warn: (...a: unknown[]) => lines.push(JSON.stringify(a)),
        info: () => {},
        error: () => {},
      },
    }));
    vi.resetModules();
    installServer({ signInStatus: 0 });
    const { clearIrpLookup, __resetClearIrpSession } =
      await import("@/lib/clearirp");
    __resetClearIrpSession();
    await clearIrpLookup(GSTIN, ENV);
    expect(lines.length).toBeGreaterThan(0);
    const all = lines.join("\n");
    for (const secret of [
      ENV.CLEARIRP_PASSWORD,
      ENV.CLEARIRP_CLIENT_SECRET,
      ENV.CLEARIRP_PUBLIC_KEY,
    ]) {
      expect(all).not.toContain(secret);
    }
    vi.doUnmock("@/lib/logger");
  });
});
