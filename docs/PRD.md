# PRD - Verifikasi nomor HP via WhatsApp

> **Author:** Dozer


Pengguna memverifikasi nomor HP dengan mengirim kode dari WhatsApp miliknya ke nomor bisnis kita, tanpa biaya OTP keluar. Asumsi: dipakai di DraftRite.

### Masalah

- Nomor HP pengguna belum terbukti miliknya
- OTP SMS dan WhatsApp keluar ditagih per pesan

### Tujuan dan ukuran sukses

| Ukuran | Target usulan (belum ada data dasar) |
| --- | --- |
| Verifikasi selesai dari yang dimulai | ≥ 80% |
| Median waktu dari klik sampai terverifikasi | ≤ 30 detik |
| Biaya pesan per verifikasi | Rp0 selama balasan dalam jatah gratis |

### Ruang lingkup

- **Masuk MVP:** verifikasi saat daftar dan saat ganti nomor, webhook, status di layar, penanganan nomor tersembunyi
- **Di luar MVP:** OTP SMS cadangan, login tanpa password, pesan promosi, chat CS

### Alur pengguna

1. Pengguna memasukkan nomor HP, lalu menekan **Verifikasi via WhatsApp**
2. WhatsApp terbuka dengan pesan berisi kode. Di desktop, pengguna memindai QR
3. Pengguna menekan kirim
4. Layar aplikasi berubah menjadi terverifikasi

### Risiko

| Risiko | Penanganan |
| --- | --- |
| Pengguna batal saat pindah aplikasi | Ukur tiap langkah, siapkan OTP berbayar bila target tidak tercapai |
| Pengguna tidak punya WhatsApp di nomor itu | Jalur manual lewat admin sampai ada cadangan SMS |
| Nomor pengirim tersembunyi karena username WhatsApp | Minta pengguna membagikan nomornya lewat tombol resmi |
| Harga atau aturan Meta berubah | Cek tarif berkala, lapisan verifikasi dibuat bisa diganti |

### Pertanyaan terbuka

- [ ] Nomor bisnis mana yang dipakai untuk menerima pesan?
- [ ] Satu nomor HP boleh dipakai berapa akun? Draft ini mengasumsikan satu.
