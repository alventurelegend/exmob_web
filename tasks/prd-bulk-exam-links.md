# PRD: Ujian Multi-Link (Bulk) pada Satu Ruang Ujian

## Introduction

Saat ini satu ruang ujian (`exam`) hanya menampung satu link formulir dan satu token. Guru sering membuat beberapa ujian untuk mapel yang sama (contoh: Bahasa Indonesia kelas 11 dengan 5 paket soal berbeda + 1 paket cadangan), sehingga harus membuat 6 ruang ujian terpisah.

Fitur ini mengubah satu ruang ujian menjadi **grup berisi banyak link** dalam satu baris database (JSON), dengan **token terpisah untuk setiap link**. Guru cukup membuat satu ruang ujian "Bahasa Indonesia Kelas 11" berisi 6 link; setiap link mendapat token dan QR code sendiri untuk dibagikan ke siswa.

Sesuai keputusan pengguna: database di-reset (tidak ada migrasi data lama), dan frontend diupdate bersamaan.

## Goals

- Satu ruang ujian dapat memuat banyak link formulir (minimal 1).
- Setiap link dalam ruang ujian memiliki token unik sendiri dan QR code sendiri.
- Link dapat ditandai sebagai **cadangan** (`is_backup`) dan diberi **label** opsional (contoh: "Paket A", "Cadangan").
- Guru memasukkan link lewat baris dinamis (tambah/hapus baris) atau tempel massal (1 link per baris).
- Admin tetap dapat memantau semua ruang ujian milik guru, kini termasuk jumlah link per ruang ujian.
- Aplikasi Android (Exmob) tetap bekerja: endpoint publik `GET /api/exam/:token` tetap menerima satu token dan mengembalikan satu link terenkripsi.

## User Stories

### US-001: Ubah skema `exam` menjadi multi-link
**Description:** As a developer, I need the exam table to store multiple links so one exam row can hold a group of forms.

**Acceptance Criteria:**
- [ ] Tabel `exam` di `backend/src/config/database.js` memiliki kolom `links` bertipe JSON dengan struktur: `[{"token": "ABC123", "link_form": "https://...", "label": "Paket A", "is_backup": false}]`
- [ ] Kolom lama `token` (VARCHAR UNIQUE) dan `link_form` (TEXT) dihapus dari DDL.
- [ ] `initDatabase` menjalankan `DROP TABLE exam` lalu recreate (DB reset, tidak ada migrasi — disepakati pengguna).
- [ ] Server start tanpa error dan tabel baru terbentuk.

### US-002: Generate token unik per link
**Description:** As a developer, I need each link in an exam to get its own unique token so students can access individual forms.

**Acceptance Criteria:**
- [ ] Setiap elemen `links` mendapat token 6 karakter unik saat ujian dibuat.
- [ ] Token dicek ke DB; jika bentrok, generate ulang (retry, maksimal 5 percobaan per link).
- [ ] Tidak ada dua elemen dengan token sama di satu ujian maupun lintas ujian.

### US-003: Validasi input multi-link di backend
**Description:** As a developer, I need backend validation so broken exams are never saved.

**Acceptance Criteria:**
- [ ] `POST /api/exam` menolak (400) jika `judul` kosong atau `links` bukan array / array kosong.
- [ ] Setiap elemen `links` wajib punya `link_form` berupa string diawali `http://` atau `https://`; jika tidak, tolak 400 dengan pesan yang menyebut indeks link yang salah.
- [ ] `label` opsional (maks 100 karakter), `is_backup` boolean opsional (default `false`).
- [ ] Skema route di `routes/index.js` diperbarui: body menerima `links` (array of object), response berisi daftar token.

### US-004: Guru membuat ruang ujian multi-link
**Description:** As a guru, I want to create one exam room with several form links so I don't have to manage separate exams per paket.

**Acceptance Criteria:**
- [ ] Modal "Buat Ruang Ujian" menampilkan daftar baris link: input URL + input label + checkbox "Cadangan" + tombol hapus baris.
- [ ] Tombol "+ Tambah Link" menambah baris; baris terakhir tidak bisa dihapus jika cuma tinggal satu.
- [ ] Tersedia toggle "Tempel massal": textarea tempat guru paste banyak link (satu per baris); saat disubmit/di-parse, setiap baris menjadi satu baris link.
- [ ] Baris yang di-parse dari paste bisa diberi label/flag cadangan setelahnya.
- [ ] Setelah sukses, QR modal menampilkan QR untuk token pertama dan daftar semua token; guru bisa lihat QR per token.
- [ ] Verify in browser using dev-browser skill

### US-005: Tampilkan daftar link pada tabel/kartu ruang ujian
**Description:** As a guru/admin, I want to see all links inside an exam room so I know what each room contains.

**Acceptance Criteria:**
- [ ] Baris tabel (desktop) dan kartu (mobile) menampilkan badge jumlah link (contoh: "6 link") dan badge "N cadangan" jika ada.
- [ ] Klik/expand menampilkan daftar link: label, URL (terpotong, bisa diklik), token badge (masked, hover untuk lihat penuh), tombol QR per token, dan penanda "Cadangan".
- [ ] Tampilan admin monitoring menambah kolom/label guru pembuat seperti sebelumnya, tetap berfungsi.
- [ ] Verify in browser using dev-browser skill

### US-006: QR code per link
**Description:** As a guru, I want to show/download a QR code for each link's token so students can join a specific paket.

**Acceptance Criteria:**
- [ ] Klik ikon QR pada salah satu link membuka QRModal dengan token link tersebut.
- [ ] Tombol unduh PNG tetap berfungsi (`QR-<token>.png`).
- [ ] Verify in browser using dev-browser skill

### US-007: Edit ruang ujian multi-link
**Description:** As a guru, I want to edit the links of my exam room so I can fix URLs or add a cadangan later.

**Acceptance Criteria:**
- [ ] Modal edit menampilkan baris link yang sudah ada (URL, label, is_backup terisi).
- [ ] Guru bisa menambah/menghapus baris; token link yang tidak berubah tetap sama.
- [ ] Link baru mendapat token baru setelah disimpan; daftar di halaman diperbarui.
- [ ] `PUT /api/exam/:id_exam` tetap menolak ujian milik guru lain (404, `WHERE id_exam AND id_user`).
- [ ] Verify in browser using dev-browser skill

### US-008: Endpoint publik per token tetap kompatibel
**Description:** As an Android app user (siswa), I want to scan one token and get one form link so joining works as before.

**Acceptance Criteria:**
- [ ] `GET /api/exam/:token` mencari token di dalam kolom `links` (semua ujian), mengembalikan `judul`, `guru_name`, `guru_instansi`, dan `link_form` milik token tersebut terenkripsi AES.
- [ ] Token tidak ditemukan tetap 404 dengan pesan "Token tidak ditemukan".
- [ ] Respons tetap memakai shape `examDetailSuccessResponse` lama agar aplikasi Android tidak rusak.

### US-009: Hapus ruang ujian tetap berfungsi
**Description:** As a guru, I want to delete an exam room so removed rooms disappear with all their links.

**Acceptance Criteria:**
- [ ] `DELETE /api/exam/:id_exam` menghapus satu baris (beserta semua link di dalamnya).
- [ ] Dialog konfirmasi menyebut jumlah link yang ikut terhapus.
- [ ] Verify in browser using dev-browser skill

## Functional Requirements

- FR-1: Kolom `exam.links` bertipe JSON berisi array objek `{token, link_form, label, is_backup}`; minimal 1 elemen, token unik lintas seluruh tabel.
- FR-2: `POST /api/exam` menerima `{judul, links: [{link_form, label?, is_backup?}]}` dan mengembalikan `{status, message, data: {id_exam, judul, links: [{token, link_form, label, is_backup}]}}`.
- FR-3: `GET /api/exam` mengembalikan daftar ruang ujian (milik guru, atau semua untuk admin) lengkap dengan array `links`.
- FR-4: `GET /api/exam/:token` (publik) mencari token di dalam `links` dan mengembalikan detail satu link, `link_form` terenkripsi AES-CBC seperti perilaku lama.
- FR-5: `PUT /api/exam/:id_exam` menerima `{judul, links}`; token dipertahankan untuk link lama, token baru dibuat untuk link tambahan.
- FR-6: `DELETE /api/exam/:id_exam` menghapus ruang ujian beserta seluruh link-nya.
- FR-7: Link cadangan hanya ditandai `is_backup: true` — tidak mengubah perilaku akses siswa.
- FR-8: Guru hanya dapat mengubah/menghapus ruang ujian miliknya (logika `id_user` existing dipertahankan).
- FR-9: Frontend mem-paste massal dengan memisah per baris baru, mengabaikan baris kosong, dan menghapus spasi di awal/akhir setiap URL.

## Non-Goals (Out of Scope)

- Tidak ada migrasi data lama — DB di-reset (`DROP TABLE exam`), sesuai keputusan.
- Tidak ada batas atas jumlah link per ruang ujian pada iterasi ini (validasi hanya minimal 1).
- Tidak ada QR code "grup" yang berisi banyak token sekaligus.
- Tidak ada perubahan halaman Dasbor (statistik tetap menghitung per ruang ujian, bukan per link).
- Tidak ada perubahan fitur login/register/kelola-guru.
- Tidak ada enkripsi tambahan atau perubahan skema keamanan (plaintext password, AES key, dsb. di luar PRD ini).

## Design Considerations

- Ikuti pola UI existing: modal putih rounded-2xl, label uppercase kecil, tombol biru `bg-blue-600`, badge token `TokenBadge` (masked + hover).
- Komponen yang dipakai ulang: `Modal`, `QRModal`, `TokenBadge`, `ActionDropdown` di `frontend/src/app/(main)/ruang-ujian/page.js`.
- Baris link dalam modal: grid 1 kolom di mobile, URL melebar di desktop; checkbox "Cadangan" berdampingan dengan label.
- Badge "Cadangan" pada daftar link memakai warna amber/abu agar beda dari badge token biru.

## Technical Considerations

- MySQL via `@fastify/mysql`; JSON column type (`JSON`) didukung MySQL 5.7+. Query pencarian token: `JSON_SEARCH` atau filter di aplikasi — pilih filter di aplikasi (jumlah data kecil, lebih mudah diuji).
- Enkripsi `link_form` saat respons publik memakai `encryptLinkForm` existing di `Exam.js` — terapkan pada link yang cocok saja.
- Frontend mengelola state array link di modal; parsing paste massal dilakukan di sisi klien sebelum submit.
- DB dev dapat direset bebas; pastikan `.env` lokal menunjuk ke DB dev, bukan produksi.

## Success Metrics

- Guru dapat membuat 1 ruang ujian berisi 6 link (5 + 1 cadangan) dalam satu submit.
- Semua 6 token mengembalikan link yang benar lewat `GET /api/exam/:token`.
- Tidak ada regresi pada fitur login, monitoring admin, dan hapus ruang ujian.

## Open Questions

- Apakah perlu batas atas jumlah link (misal 20) untuk mencegah penyalahgunaan?
- Apakah aplikasi Android perlu tahu flag `is_backup`/`label` lewat endpoint publik, atau cukup link saja?
- Apakah token link yang dihapus saat edit perlu dinonaktifkan eksplisit, atau cukup hilang bersama barisnya?
