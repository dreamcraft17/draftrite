# SDD - Verifikasi nomor HP via WhatsApp

> **Author:** Dozer


Backend membuat kode, Meta mengantarkan pesan pengguna ke webhook, lalu worker mencocokkan kode dan nomor. Desain ini tidak mengikat stack tertentu.

```mermaid
sequenceDiagram
    actor U as Pengguna
    participant F as Frontend
    participant B as Backend
    participant M as WhatsApp (Meta)
    U->>F: 1. Isi nomor HP
    F->>B: 2. Minta sesi
    B-->>F: 3. Kode + tautan
    U->>M: 4. Kirim kode
    M->>B: 5. Webhook
    B->>B: 6. Cocokkan kode dan nomor
    F->>B: 7. Cek status (polling)
    B-->>F: Status
```

### Komponen

| Komponen | Tugas |
| --- | --- |
| Frontend | Form nomor, tombol dan QR wa.me, polling status tiap 3 detik |
| Verification API | Membuat sesi verifikasi, rate limit, memberi status |
| Webhook handler | Cek tanda tangan, taruh ke antrean, balas 200 |
| Worker | Cocokkan kode dan nomor, ubah status, kirim balasan |
| Database | Menyimpan sesi dan log |

### API

| Endpoint | Request | Response |
| --- | --- | --- |
| `POST /v1/phone-verifications` (perlu sesi login atau daftar) | `{ "phone": "0812…" }` | 201 `{ id, waLink, expiresAt }`, 409 nomor dipakai, 429 rate limit |
| `GET /v1/phone-verifications/{id}` (hanya pemilik sesi) | - | 200 `{ status, expiresAt }` |
| `GET /webhooks/whatsapp` | `hub.mode`, `hub.verify_token`, `hub.challenge` | 200 berisi challenge bila token cocok |
| `POST /webhooks/whatsapp` | Payload Meta + header `X-Hub-Signature-256` | 200, atau 401 bila tanda tangan salah |

### Data model

```sql
CREATE TABLE phone_verifications (
  id            UUID PRIMARY KEY,
  user_id       UUID NOT NULL,
  phone_e164    VARCHAR(16) NOT NULL,
  code_hmac     CHAR(64) NOT NULL UNIQUE,
  status        VARCHAR(16) NOT NULL, -- pending, need_phone, verified, rejected, expired, cancelled
  wa_bsuid      VARCHAR(160),
  expires_at    TIMESTAMP NOT NULL,
  verified_at   TIMESTAMP,
  created_at    TIMESTAMP NOT NULL
);

CREATE TABLE wa_inbound_events (
  message_id    VARCHAR(128) PRIMARY KEY, -- idempotensi
  received_at   TIMESTAMP NOT NULL
);

-- di tabel users: phone_e164 (unik bila terisi), phone_verified_at
```

### Logika worker

1. Lewati jika `message_id` sudah pernah diproses
2. Ambil kode `VERIFY-XXXXXXXX` dari teks, lalu cari HMAC-nya pada sesi `pending` yang belum kedaluwarsa
3. Nomor pengirim ada dan sama: tandai `verified` dan isi `users.phone_verified_at` dalam satu transaksi
4. Nomor pengirim ada tetapi beda: tandai `rejected`
5. Nomor pengirim kosong: simpan BSUID, set `need_phone`, kirim tombol minta kontak
6. Kontak diterima: verifikasi hanya jika terbukti nomor milik BSUID itu dan sama dengan nomor terdaftar

### Nomor yang tersembunyi

Pengguna yang memakai username WhatsApp bisa mengirim pesan [tanpa nomor HP di webhook](https://www.infobip.com/docs/whatsapp/manage-integration/usernames-and-user-ids), hanya dengan BSUID. Meta menyediakan tombol `REQUEST_CONTACT_INFO` untuk memintanya.

- [ ] Cek di dokumentasi Meta cara memastikan kontak yang dibagikan milik pengirim, bukan kontak orang lain. Sebelum terjawab, kasus ini masuk jalur manual

### Keamanan

- Kode 8 karakter acak dari generator kriptografis
- Tanda tangan webhook dihitung dari raw body dengan app secret, dibandingkan secara constant-time
- Pengguna diperingatkan: jangan kirim kode yang diberikan orang lain
- Penipu bisa membujuk pemilik nomor mengirim kode milik si penipu, jadi balasan menyebut akun yang diverifikasi dan cara membatalkan

### Testing dan rilis

- Unit test: normalisasi nomor, masa berlaku, pencocokan kode
- Integration test: tanda tangan salah, webhook ganda, payload tanpa nomor
- Uji nyata: Android, iOS, desktop dengan QR
- Rilis di belakang feature flag, mulai dari sebagian pengguna baru

### Sumber

- [Infobip: username dan BSUID WhatsApp](https://www.infobip.com/docs/whatsapp/manage-integration/usernames-and-user-ids)
- [SleekFlow: harga WhatsApp dan 1.000 balasan gratis](https://sleekflow.io/blog/whatsapp-business-price), dicek 24 Des 2026
