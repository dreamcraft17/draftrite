# SRS - Verifikasi nomor HP via WhatsApp

> **Author:** Dozer


Sistem menandai nomor terverifikasi hanya jika kode valid diterima dari nomor yang sama lewat webhook Meta yang tanda tangannya sah.

### Kebutuhan fungsional

| ID | Kebutuhan |
| --- | --- |
| FR-01 | Menerima nomor HP dan menormalkannya ke format E.164 (+62…) |
| FR-02 | Menolak nomor yang sudah terverifikasi di akun lain |
| FR-03 | Membuat kode acak sekali pakai, berlaku 5 menit, beserta tautan wa.me dan QR |
| FR-04 | Membatalkan kode lama saat pengguna meminta kode baru |
| FR-05 | Menerima pesan masuk lewat webhook dan mencocokkan kode |
| FR-06 | Memverifikasi hanya jika nomor pengirim sama dengan nomor yang didaftarkan |
| FR-07 | Jika nomor pengirim tidak ada, meminta pengguna membagikan nomornya, lalu memastikan itu nomor miliknya sendiri |
| FR-08 | Menampilkan status: menunggu, butuh nomor, terverifikasi, ditolak, kedaluwarsa |
| FR-09 | Membalas hasil verifikasi di WhatsApp (bisa dimatikan) |
| FR-10 | Mencatat setiap percobaan untuk audit |

### Kebutuhan non-fungsional

| ID | Kebutuhan |
| --- | --- |
| NFR-01 | Webhook membalas 200 dalam ≤ 2 detik, proses dijalankan di antrean |
| NFR-02 | Pemrosesan idempoten berdasarkan ID pesan |
| NFR-03 | Semua endpoint memakai HTTPS |
| NFR-04 | Kode disimpan sebagai HMAC, token Meta disimpan di secret manager |
| NFR-05 | Rate limit: 3 permintaan per nomor per 15 menit, 10 per IP per jam |
| NFR-06 | Nomor HP disamarkan di log |
| NFR-07 | Data percobaan dihapus setelah 90 hari |

### Acceptance criteria

- [ ] Kode benar dari nomor yang benar: status terverifikasi
- [ ] Kode benar dari nomor lain: ditolak, nomor tidak berubah
- [ ] Kode kedaluwarsa atau sudah dipakai: ditolak
- [ ] Webhook dengan tanda tangan salah: HTTP 401, tidak diproses
- [ ] Webhook yang sama dikirim dua kali: diproses sekali
- [ ] Pesan tanpa nomor pengirim: status butuh nomor, bukan error
