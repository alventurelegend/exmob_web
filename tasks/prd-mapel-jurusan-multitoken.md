# PRD: Ruang Ujian per Mapel, Link per Jurusan, Multi-Token per Link

## Introduction

Alur sekarang: satu ruang ujian = satu judul bebas + beberapa link + satu token per link. Ini tidak cocok dengan kebutuhan sekolah:

- Link ujian untuk jurusan berbeda itu **berbeda**, walau mapelnya sama. Ujian Bahasa Indonesia untuk 10 TP tidak sama dengan 11 TKJ.
- Guru/admin tidak ingin mengetik mapel dan kelas-jurusan manual; memilih dari daftar.
- Label bebas diganti menjadi **kelas-jurusan**.
- Fitur token cadangan tidak dibutuhkan. Sebagai gantinya, saat menambah link guru menentukan **berapa token digenerate untuk link itu** (satu kelas bisa dibagi beberapa sesi/ruang).

Alur baru membuat ruang ujian:

1. Klik "Buat Ruang Ujian".
2. Pilih **mapel** dari daftar (single select, contoh: "Bahasa Indonesia"). Judul ruang ujian = nama mapel.
3. Masukkan **link pertama**, pilih **kelas-jurusan** dari daftar (contoh: "10 TP"), isi **jumlah token** yang digenerate untuk link tersebut.
4. Tambah baris berikutnya untuk kelas-jurusan lain (link baru + kelas-jurusan + jumlah token).
5. Simpan: sistem membuat ruang ujian bernama sesuai mapel, berisi satu link per kelas-jurusan, masing-masing dengan N token unik.

Satu mapel tetap bisa memiliki lebih dari satu ruang ujian (misal dua guru berbeda atau dua pertemuan); sistem tidak memaksa satu-ke-satu.

## Data Model

### Tabel referensi (baru, dikelola admin)

- `mapel`: `id_mapel INT PK`, `nama VARCHAR(100) UNIQUE NOT NULL`
- `kelas_jurusan`: `id_kelas INT PK`, `nama VARCHAR(50) UNIQUE NOT NULL` (contoh: "10 TP", "11 TKJ")
- Keduanya di-seed dengan data awal; admin dapat menambah/menghapus lewat UI kelola.

### Perubahan tabel `exam`

Kolom `links` (JSON) berubah struktur. Elemen lama `{token, link_form, label, is_backup}` menjadi:

```json
{
  "id_kelas": 3,
  "kelas_jurusan": "10 TP",
  "link_form": "https://forms.gle/xxx",
  "tokens": ["8A2F1C", "9B3E22", "C4D901"]
}
```

- `is_backup` **dihapus total** (DB tidak menyimpannya, API menolak/mengabaikan, UI tidak menampilkannya).
- `label` diganti `id_kelas` + `kelas_jurusan` (denormalisasi nama untuk tampilan cepat; validasi tetap cek `id_kelas` ada di tabel `kelas_jurusan`).
- `tokens` array 1..N string, tiap token unik lintas seluruh tabel.

### Endpoint referensi (baru)

- `GET /api/options` (JWT): `{mapel: [{id_mapel, nama}], kelas: [{id_kelas, nama}]}` untuk mengisi dropdown form.
- `POST /api/mapel` (admin): `{nama}`. `DELETE /api/mapel/:id` (admin).
- `POST /api/kelas` (admin): `{nama}`. `DELETE /api/kelas/:id` (admin).

## User Stories

### US-001: Tabel referensi mapel & kelas-jurusan
**Description:** As a developer, I need reference tables so dropdowns and validation use real data.

**Acceptance Criteria:**
- [ ] `initDatabase` membuat tabel `mapel` dan `kelas_jurusan`
- [ ] Seed awal dijalankan hanya jika tabel kosong (contoh: Bahasa Indonesia, Matematika, dll.; 10 TP, 10 TKJ, 11 TP, 11 TKJ, 12 TP, 12 TKJ)
- [ ] Struktur `exam.links` baru diterapkan; `DROP TABLE exam` kondisional dijalankan bila data lama berformat lama (deteksi lewat ada/tidaknya kolom atau bentuk JSON)
- [ ] Server start tanpa error
- [ ] Typecheck/lint passes

### US-002: Endpoint opsi & kelola referensi
**Description:** As a developer, I need CRUD endpoints for mapel and kelas so the frontend dropdowns stay in sync.

**Acceptance Criteria:**
- [ ] `GET /api/options` mengembalikan kedua daftar, diproteksi JWT
- [ ] `POST/DELETE /api/mapel` dan `POST/DELETE /api/kelas` hanya untuk admin (403 untuk guru)
- [ ] `POST` menolak nama kosong/duplikat (400); `DELETE` id tidak ada → 404
- [ ] Skema route terdokumentasi di Swagger
- [ ] Typecheck/lint passes

### US-003: Validasi backend struktur links baru
**Description:** As a developer, I need strict validation so every link row is complete and valid.

**Acceptance Criteria:**
- [ ] `POST/PUT /api/exam` menerima `judul` (nama mapel) + `links[]` dengan field `id_kelas`, `link_form`, `token_count` (1..20)
- [ ] `id_kelas` wajib ada di tabel `kelas_jurusan`; jika tidak → 400 menyebut baris ke-berapa
- [ ] `link_form` wajib `http(s)://`; `token_count` integer 1..20, default 1
- [ ] `is_backup` diabaikan; field `label` tidak lagi diterima
- [ ] Token digenerate sebanyak `token_count` per link, unik lintas tabel, retry maks 5 per token
- [ ] Typecheck/lint passes

### US-004: Update endpoint publik per token
**Description:** As an Android app user, I want one token to return its form link so scanning works as before.

**Acceptance Criteria:**
- [ ] `GET /api/exam/:token` mencari token di semua array `tokens`, mengembalikan `judul` (mapel), `kelas_jurusan`, `guru_name`, `guru_instansi`, `link_form` terenkripsi
- [ ] Respons tetap kompatibel shape lama + field tambahan `kelas_jurusan`
- [ ] Token tidak ada → 404 "Token tidak ditemukan"
- [ ] Typecheck/lint passes

### US-005: Form buat ruang ujian alur baru
**Description:** As a guru/admin, I want to pick mapel and kelas-jurusan from lists so I never type them.

**Acceptance Criteria:**
- [ ] Modal "Buat Ruang Ujian" membuka dengan single-select **mapel** (dropdown dari `GET /api/options`), judul tidak diketik manual
- [ ] Baris link: input URL + dropdown **kelas-jurusan** + input angka **jumlah token** (min 1, maks 20, default 1) + tombol hapus baris
- [ ] Tombol "+ Tambah Kelas/Jurusan" menambah baris; satu kelas-jurusan tidak boleh dobel dalam satu ruang ujian (validasi klien + server)
- [ ] Toggle tempel massal dihapus dari form (link per jurusan berbeda, tidak lagi satu link per baris)
- [ ] Setelah simpan, modal hasil menampilkan setiap kelas-jurusan dengan daftar token + tombol QR per token
- [ ] Modal tutup via Escape/overlay/tombol
- [ ] Verify in browser using dev-browser skill

### US-006: Tampilkan ruang ujian dengan kelas-jurusan & multi-token
**Description:** As a guru/admin, I want to see each kelas-jurusan with its tokens so I can distribute them.

**Acceptance Criteria:**
- [ ] Kartu mobile dan baris tabel desktop menampilkan nama mapel, badge jumlah kelas (contoh: "3 kelas"), total token
- [ ] Expand menampilkan per kelas-jurusan: nama kelas, link, daftar token (masked, hover/klik untuk lihat), tombol QR per token
- [ ] Badge "cadangan" tidak ada lagi di seluruh UI
- [ ] Empty/loading/error state tetap tampil
- [ ] Verify in browser using dev-browser skill

### US-007: Edit ruang ujian
**Description:** As a guru, I want to edit my exam room so I can fix links or add another kelas.

**Acceptance Criteria:**
- [ ] Modal edit: mapel tetap (tidak berubah), baris link per kelas terisi data existing
- [ ] Token existing dipertahankan; menambah `token_count` pada baris existing menambah token baru (token lama tidak hilang)
- [ ] Menghapus baris menghapus kelas beserta semua tokennya
- [ ] `PUT /api/exam/:id_exam` tetap 404 untuk ujian milik guru lain
- [ ] Verify in browser using dev-browser skill

### US-008: QR per token
**Description:** As a guru, I want a QR for each token so each sesi/ruang gets its own code.

**Acceptance Criteria:**
- [ ] Klik QR pada satu token membuka modal QR token tersebut, unduh PNG `QR-<token>.png`
- [ ] Verify in browser using dev-browser skill

### US-009: UI kelola mapel & kelas-jurusan (admin)
**Description:** As an admin, I want to manage the mapel and kelas lists so dropdowns match my school.

**Acceptance Criteria:**
- [ ] Halaman baru `/kelola-referensi` (khusus admin, menu sidebar): dua panel, daftar mapel dan daftar kelas-jurusan
- [ ] Tambah via input + tombol; hapus via tombol per baris dengan konfirmasi
- [ ] Guru yang membuka halaman ini dialihkan ke dashboard
- [ ] Error dan sukses ditampilkan inline
- [ ] Verify in browser using dev-browser skill

### US-010: Dashboard tetap akurat
**Description:** As a user, I want dashboard stats to reflect the new structure.

**Acceptance Criteria:**
- [ ] KPI: ruang ujian, total kelas (jumlah elemen links), total token, token dibuat hari ini bila mudah; tanpa metrik cadangan
- [ ] Verify in browser using dev-browser skill

## Functional Requirements

- FR-1: Tabel `mapel` dan `kelas_jurusan` dengan seed awal; hanya admin yang mengelola.
- FR-2: `exam.links[i] = {id_kelas, kelas_jurusan, link_form, tokens:[string]}`; `tokens.length >= 1`.
- FR-3: `POST /api/exam` body: `{judul (nama mapel), links:[{id_kelas, link_form, token_count}]}`.
- FR-4: `PUT /api/exam/:id_exam` body sama; token existing di `tokens` lama dipertahankan selama baris kelas masih ada.
- FR-5: `GET /api/exam/:token` publik mencari token di semua `tokens[]`, mengembalikan `kelas_jurusan` link pemiliknya.
- FR-6: Duplikasi `id_kelas` dalam satu ruang ujian ditolak 400.
- FR-7: `token_count` 1..20; token unik global, retry maks 5.
- FR-8: Otorisasi kepemilikan `id_exam AND id_user` tetap.
- FR-9: `GET /api/options` untuk dropdown; kelola referensi admin-only.
- FR-10: UI: dropdown mapel & kelas dari server; input angka jumlah token per baris; tanpa fitur cadangan di seluruh UI dan API.

## Non-Goals (Out of Scope)

- Tidak ada relasi foreign key dari JSON `links` ke `kelas_jurusan` (validasi di aplikasi; JSON tidak bisa FK).
- Tidak ada penomoran sesi/ruang otomatis pada token; token tetap random 6 karakter.
- Tidak ada batas ruang ujian per mapel; satu mapel boleh punya banyak ruang ujian.
- Tidak ada migrasi data lama; tabel exam lama di-drop bila formatnya sudah tidak cocok.
- Tidak ada hash password, kunci AES terpisah, atau perubahan keamanan lain.
- Tidak ada fitur search global, notifikasi, dark mode.

## Design Considerations

- Dropdown memakai `<select>` native dengan gaya input existing (`rounded-xl border-gray-200 bg-slate-100`), label uppercase kecil di atasnya.
- Input jumlah token: `type="number"` min 1 maks 20, lebar sempit, berdampingan dengan dropdown kelas di desktop.
- Token list per kelas: chip `bg-blue-50 text-blue-700 font-mono` memakai `TokenBadge` existing; QR tetap ikon di ujung baris.
- Halaman `/kelola-referensi` memakai dua kartu `bg-white rounded-2xl border-gray-200` berdampingan (satu kolom di mobile).
- Warna tetap direction EduHub: biru guru, indigo admin; badge cadangan (amber) dihapus.

## Technical Considerations

- Pencarian token publik: tetap scan semua baris exam di aplikasi (data kecil); tidak perlu `JSON_TABLE`.
- Saat update: bandingkan `id_kelas` baris baru vs lama; baris yang sama pertahankan tokennya, kekurangan `token_count` ditambah token baru, kelebihan dipangkas dari belakang.
- `GET /api/options` ringan; frontend memuatnya sekali saat membuka modal create/edit dan halaman kelola referensi.
- Frontend memuat opsi dengan hook kecil `useOptions()` di `src/lib/useOptions.js` agar tidak duplikasi.
- DB reset lagi sekali (drop exam) karena struktur links berubah; mapel/kelas baru di-seed otomatis.
- Verifikasi: `npm run build`, `npm run lint`, uji API create/update/publik/delete lewat script, klik-through browser manual oleh pengguna.

## Success Metrics

- Guru membuat ruang ujian "Bahasa Indonesia" dengan 3 kelas (10 TP, 11 TKJ, 12 TP) masing-masing 3 token dalam satu submit, tanpa mengetik mapel/kelas.
- Semua 9 token mengembalikan link + kelas_jurusan yang benar lewat endpoint publik.
- Admin dapat menambah kelas-jurusan baru dan langsung memakainya di form.
- Build dan lint lolos; tidak ada referensi `is_backup` tersisa di kode.

## Delivery Gate (antislop, during)

- Hard Gate: R-02 tanpa em dash; R-03 mobile tanpa overflow; R-24 nav hanya halaman nyata (menu baru `/kelola-referensi` punya halaman asli); R-26 semua kontrol berfungsi; R-27 empty/loading/error; R-32 keyboard + focus; R-35 build + klik-through tercatat; R-36/R-38 tanpa data karangan.
- Purpose-Gate: dropdown native (bukan komponen berat), badge jumlah kelas/token fungsional, tanpa dekorasi baru.
- Liveliness: dial tetap ENERGY 2 / RHYTHM 2 / MOTION 1; motif pil biru/indigo dipertahankan.
- Craftsmanship: palet tetap 2 inti + status; tanpa kloning; setiap keputusan punya alasan satu baris.

## Open Questions

- Apakah token perlu awalan kelas (misal `10TP-XXXX`) agar mudah dibedakan saat dibagikan, atau tetap random murni?
- Apakah menghapus kelas-jurusan yang masih dipakai ruang ujian perlu diblokir, atau dibiarkan (nama terdenormalisasi tetap tampil)?
- Apakah guru juga boleh menambah mapel/kelas dari form (quick-add) bila daftar belum ada, atau admin-only saja?
