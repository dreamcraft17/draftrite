import { describe, expect, it } from "vitest";
import { anonymizeText, looksLikePii } from "./anonymize";

describe("anonymizeText", () => {
  it("menyamarkan email", () => {
    expect(anonymizeText("Email: john.doe@uni.edu ok")).toBe("Email: [email] ok");
  });

  it("menyamarkan link", () => {
    expect(anonymizeText("lihat https://example.com/a?b=1 sekarang")).toBe("lihat [link] sekarang");
  });

  it("menyamarkan nomor telepon", () => {
    expect(anonymizeText("Telp +62 812 3456 7890.")).toBe("Telp [phone].");
  });

  it("menyamarkan NIM angka 8-12 digit", () => {
    expect(anonymizeText("NIM 12345678")).toBe("NIM [id]");
  });

  it("menyamarkan nomor matrik berformat fakultas", () => {
    expect(anonymizeText("Matric CSC/21/AB/1234 selesai")).toBe("Matric [id] selesai");
  });

  it("menyamarkan nama setelah label huruf kecil", () => {
    expect(anonymizeText("supervisor: Adaeze Okafor menyetujui")).toBe("[name] menyetujui");
  });

  // Regresi: judul berkapital ("Supervisor", "Dr") dulu lolos karena regex tanpa huruf besar.
  it("menyamarkan nama setelah judul berhuruf kapital", () => {
    expect(anonymizeText("Supervisor: Adaeze Okafor")).toBe("[name]");
    expect(anonymizeText("Dr. Adaeze Okafor")).toBe("[name]");
    expect(anonymizeText("Prof. Budi Santoso")).toBe("[name]");
    expect(anonymizeText("Mrs Okafor")).toBe("[name]");
    expect(anonymizeText("Student: Budi Santoso")).toBe("[name]");
  });

  it("tidak menyamarkan kata biasa yang kebetulan mirip judul", () => {
    expect(anonymizeText("Student Performance in Math")).toBe("Student Performance in Math");
    expect(anonymizeText("Missing Data Handling")).toBe("Missing Data Handling");
    expect(anonymizeText("Professional Skills")).toBe("Professional Skills");
    expect(anonymizeText("Drawing Tools")).toBe("Drawing Tools");
  });

  describe("nama tambahan (extras)", () => {
    it("menyamarkan tanpa peduli huruf besar/kecil", () => {
      expect(anonymizeText("budi santoso menulis", ["Budi Santoso"])).toBe("[name] menulis");
    });

    it("mengabaikan nama kurang dari 3 karakter", () => {
      expect(anonymizeText("Al ada", ["Al"])).toBe("Al ada");
    });

    it("karakter regex di nama tidak jadi wildcard", () => {
      expect(anonymizeText("A.B. dan AXBX", ["A.B."])).toBe("[name] dan AXBX");
    });
  });

  it("merapikan spasi ganda dan trim", () => {
    expect(anonymizeText("  a     b  ")).toBe("a b");
  });

  it("hasilnya tidak lagi terdeteksi sebagai PII", () => {
    const out = anonymizeText("Email a@b.co, telp 0812 3456 7890, NIM CSC/21/AB/1234");
    expect(out).toBe("Email [email], telp [phone], NIM [id]");
    expect(looksLikePii(out)).toBe(false);
  });
});

describe("looksLikePii", () => {
  it.each([
    ["email", "kontak: a@b.co"],
    ["telepon", "+62 812 3456 7890"],
    ["nomor matrik", "CSC/21/AB/1234"],
  ])("mendeteksi %s", (_label, text) => {
    expect(looksLikePii(text)).toBe(true);
  });

  it.each([
    ["kalimat biasa", "Pengaruh media sosial terhadap prestasi"],
    ["tahun", "diterbitkan tahun 2024"],
  ])("tidak salah deteksi %s", (_label, text) => {
    expect(looksLikePii(text)).toBe(false);
  });
});
