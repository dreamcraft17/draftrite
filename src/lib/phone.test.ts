import { afterEach, describe, expect, it, vi } from "vitest";
import { CODE_RE, generateCode, hmacHex, isFlagOn, maskPhone, normalizePhone } from "./phone";

afterEach(() => vi.unstubAllEnvs());

describe("normalizePhone", () => {
  it.each([
    ["0812-3456-7890", "+6281234567890"],
    ["+62 812 3456 7890", "+6281234567890"],
    ["6281234567890", "+6281234567890"],
    ["81234567890", "+6281234567890"],
    ["006281234567890", "+6281234567890"],
    ["+14155552671", "+14155552671"],
  ])("normalkan %s ke %s", (input, expected) => {
    expect(normalizePhone(input)).toBe(expected);
  });

  it.each([
    ["kosong", ""],
    ["huruf", "abc"],
    ["campur huruf", "0812abc7890"],
    ["Indonesia bukan 08x", "0712345678"],
    ["Indonesia terlalu pendek", "0812345"],
    ["terlalu pendek", "+1234"],
    ["terlalu panjang", "+1234567890123456"],
  ])("tolak %s", (_label, input) => {
    expect(normalizePhone(input)).toBeNull();
  });
});

describe("generateCode", () => {
  it("formatnya VERIFY- + 8 karakter tanpa 0/1/I/O", () => {
    for (let i = 0; i < 200; i++) {
      expect(generateCode()).toMatch(/^VERIFY-[A-HJ-NP-Z2-9]{8}$/);
    }
  });

  it("tidak mengulang kode dalam 200 kali panggil", () => {
    const codes = new Set(Array.from({ length: 200 }, () => generateCode()));
    expect(codes.size).toBe(200);
  });
});

describe("CODE_RE", () => {
  it("menemukan kode di tengah pesan WA", () => {
    expect("halo VERIFY-ABCD2345 tolong".match(CODE_RE)?.[0]).toBe("VERIFY-ABCD2345");
  });

  it("tidak cocok huruf kecil atau kode terlalu pendek", () => {
    expect("verify-abcd2345".match(CODE_RE)).toBeNull();
    expect("VERIFY-ABC".match(CODE_RE)).toBeNull();
  });
});

describe("hmacHex", () => {
  it("melempar error kalau PHONE_CODE_HMAC_KEY kosong", () => {
    vi.stubEnv("PHONE_CODE_HMAC_KEY", "");
    expect(() => hmacHex("VERIFY-ABCD2345")).toThrow("PHONE_CODE_HMAC_KEY belum diisi");
  });

  it("deterministik, 64 hex, dan bergantung pada nilai", () => {
    vi.stubEnv("PHONE_CODE_HMAC_KEY", "kunci-tes-a");
    const a = hmacHex("VERIFY-ABCD2345");
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(hmacHex("VERIFY-ABCD2345")).toBe(a);
    expect(hmacHex("VERIFY-ABCD2346")).not.toBe(a);
  });

  it("kunci berbeda menghasilkan hash berbeda", () => {
    vi.stubEnv("PHONE_CODE_HMAC_KEY", "kunci-tes-a");
    const a = hmacHex("VERIFY-ABCD2345");
    vi.stubEnv("PHONE_CODE_HMAC_KEY", "kunci-tes-b");
    expect(hmacHex("VERIFY-ABCD2345")).not.toBe(a);
  });
});

describe("maskPhone", () => {
  it("sisakan 3 awal dan 3 akhir", () => {
    expect(maskPhone("+6281234567890")).toBe("+62********890");
  });

  it("nomor sangat pendek disamarkan penuh", () => {
    expect(maskPhone("+62123")).toBe("***");
  });

  it("panjang 7 menyisakan satu bintang", () => {
    expect(maskPhone("+621234")).toBe("+62*234");
  });

  it("tidak membocorkan digit tengah", () => {
    expect(maskPhone("+6281234567890")).not.toContain("1234567");
  });
});

describe("isFlagOn", () => {
  it("hanya string persis 'true' yang menyala", () => {
    vi.stubEnv("PHONE_VERIFY_ENABLED", "true");
    expect(isFlagOn()).toBe(true);
    for (const v of ["false", "TRUE", "1", ""]) {
      vi.stubEnv("PHONE_VERIFY_ENABLED", v);
      expect(isFlagOn()).toBe(false);
    }
  });
});
