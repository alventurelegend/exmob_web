# PRD: ExamFlow v2 — Restyle EduHub + Ujian Multi-Link (Bulk)

## Introduction

Dua perubahan digabung dalam satu rilis:

1. **Fitur baru: ujian multi-link (bulk).** Satu ruang ujian kini berisi banyak link formulir (misal 5 paket + 1 cadangan) dalam satu baris database (kolom JSON), dengan token unik per link. Detail kontrak backend ada di `tasks/prd-bulk-exam-links.md`.
2. **Restyle UI ke visual language EduHub.** Seluruh halaman (login, shell, dashboard, ruang-ujian, kelola-guru) memakai design system dari `gemini-code-1795519971418.md` + `eduhub_portal_manajemen_sekolah.html`: kanvas slate, kartu putih `rounded-2xl`, biru `#2563EB` untuk guru/aksi, indigo `#4F46E5` untuk admin, font Plus Jakarta Sans, `tabular-nums`.

Masalah yang diselesaikan: guru harus membuat 6 ruang ujian terpisah untuk satu mapel, dan UI sekarang terasa generik (Geist, sidebar 220px, badge non-semantik) sehingga tidak punya identitas akademik.

**Yang diadopsi dari demo EduHub hanya visual language-nya.** Fitur demo yang tidak punya backend (search global, notifikasi, jadwal, perizinan, inbox, tunjangan, dark toggle) **tidak** dibangun. Tidak ada tombol atau menu palsu (R-24, R-26, R-38).

## Design Read

> Reading this as: portal operasional ujian untuk guru dan administrator sekolah, in an academic SaaS language (EduHub: kanvas slate, kartu bento putih, biru operasional + indigo otoritas), dial ENERGY 2 / RHYTHM 2 / MOTION 1.

- **ENERGY 2**: bukan landing page, tapi bukan juga GOV.UK polos. Satu aksen tegas per layar (tombol CTA utama atau angka KPI).
- **RHYTHM 2**: layout konsisten (shell + kartu) dengan variasi nyata: dashboard pakai baris KPI + dua kolom; ruang-ujian pakai tabel/kartu; kelola-guru pakai form 2/3 + panel info 1/3.
- **MOTION 1**: transisi hover/focus saja (`transition-colors` 150ms) + animasi masuk halaman `fadeSlideIn` 180ms yang sudah ada. Tidak ada scroll-reveal, parallax, atau bounce.

Tidak ada `DESIGN.md` di repo; arah visual diambil dari dua file referensi di atas, jadi dial di atas adalah terjemahan eksplisit dari direction tersebut.

## Goals

- Satu ruang ujian memuat banyak link (minimal 1), tiap link punya token + QR sendiri, link bisa ditandai cadangan.
- Guru bisa mengisi link lewat baris dinamis dan tempel massal (1 link per baris).
- Endpoint publik `GET /api/exam/:token` tetap kompatibel dengan aplikasi Android (1 token → 1 link terenkripsi).
- Seluruh halaman memakai satu design system: warna, font, radius, spacing, badge, tabel, modal sesuai direction EduHub.
- Semua halaman tetap responsif (tidak ada overflow horizontal, target sentuh 44px) dan bisa dipakai keyboard.
- Palet aktif tidak melebihi 2 warna inti (biru, indigo) + aksen status semantik (emerald, amber, red).

## User Stories

### US-001: Skema `exam` multi-link
**Description:** As a developer, I need the exam table to store multiple links so one exam row holds a group of forms.

**Acceptance Criteria:**
- [ ] Kolom `links` bertipe JSON di tabel `exam`, struktur `[{"token":"ABC123","link_form":"https://...","label":"Paket A","is_backup":false}]`
- [ ] Kolom lama `token` dan `link_form` dihapus dari DDL
- [ ] `initDatabase` melakukan `DROP TABLE exam` lalu recreate (DB reset, disepakati pengguna)
- [ ] Server start tanpa error, tabel baru terbentuk
- [ ] Typecheck/lint passes

### US-002: Token unik per link
**Description:** As a developer, I need each link to get a unique token so students can join a specific paket.

**Acceptance Criteria:**
- [ ] Setiap elemen `links` mendapat token 6 karakter unik saat ujian dibuat
- [ ] Token dicek ke DB; jika bentrok, generate ulang (maks 5 percobaan per link)
- [ ] Tidak ada dua link dengan token sama di seluruh tabel
- [ ] Typecheck/lint passes

### US-003: Validasi input multi-link
**Description:** As a developer, I need backend validation so broken exams are never saved.

**Acceptance Criteria:**
- [ ] `POST /api/exam` menolak 400 jika `judul` kosong atau `links` bukan array / kosong
- [ ] Setiap `link_form` wajib string diawali `http://` atau `https://`; jika tidak, 400 dengan pesan menyebut indeks link
- [ ] `label` opsional maks 100 karakter, `is_backup` boolean opsional default `false`
- [ ] Skema route `routes/index.js` diperbarui (body array of object, response berisi token)
- [ ] Typecheck/lint passes

### US-004: Guru membuat ruang ujian multi-link
**Description:** As a guru, I want to create one exam room with several form links so I don't manage separate exams per paket.

**Acceptance Criteria:**
- [ ] Modal "Buat Ruang Ujian" punya baris link: input URL, input label, checkbox "Cadangan", tombol hapus baris
- [ ] "+ Tambah Link" menambah baris; baris terakhir tidak bisa dihapus jika tinggal satu
- [ ] Toggle "Tempel massal" membuka textarea; setiap baris non-kosong menjadi satu baris link
- [ ] Setelah sukses, modal menampilkan semua token dan QR per token
- [ ] Modal bisa ditutup dengan Escape, tombol close, dan klik overlay
- [ ] Verify in browser using dev-browser skill

### US-005: Tampilkan daftar link per ruang ujian
**Description:** As a guru/admin, I want to see every link inside an exam room so I know what the room contains.

**Acceptance Criteria:**
- [ ] Baris tabel desktop dan kartu mobile menampilkan badge "N link" dan "N cadangan" jika ada
- [ ] Expand menampilkan label, URL (terpotong, klik membuka tab baru), token masked dengan hover, tombol QR, dan penanda "Cadangan" berwarna amber
- [ ] Monitoring admin tetap menampilkan nama dan instansi guru pembuat
- [ ] Empty state, loading state, dan error state tampil dengan benar
- [ ] Verify in browser using dev-browser skill

### US-006: QR code per link
**Description:** As a guru, I want a QR for each link's token so students join the right paket.

**Acceptance Criteria:**
- [ ] Klik ikon QR pada satu link membuka modal QR dengan token tersebut
- [ ] Unduh PNG menghasilkan `QR-<token>.png`
- [ ] Verify in browser using dev-browser skill

### US-007: Edit ruang ujian multi-link
**Description:** As a guru, I want to edit links in my exam room so I can fix URLs or add a cadangan.

**Acceptance Criteria:**
- [ ] Modal edit terisi URL, label, dan is_backup yang sudah ada
- [ ] Link yang tidak diubah mempertahankan token lama; link baru mendapat token baru setelah simpan
- [ ] `PUT /api/exam/:id_exam` tetap 404 untuk ujian milik guru lain
- [ ] Verify in browser using dev-browser skill

### US-008: Endpoint publik per token tetap kompatibel
**Description:** As an Android app user, I want one token to return one form link so joining works as before.

**Acceptance Criteria:**
- [ ] `GET /api/exam/:token` mencari token di kolom `links` dan mengembalikan `judul`, `guru_name`, `guru_instansi`, `link_form` terenkripsi AES
- [ ] Token tidak ditemukan tetap 404 "Token tidak ditemukan"
- [ ] Shape respons tetap `examDetailSuccessResponse`
- [ ] Typecheck/lint passes

### US-009: Hapus ruang ujian
**Description:** As a guru, I want to delete an exam room so removed rooms disappear with all links.

**Acceptance Criteria:**
- [ ] `DELETE /api/exam/:id_exam` menghapus satu baris beserta seluruh link
- [ ] Dialog konfirmasi menyebut jumlah link yang ikut terhapus
- [ ] Verify in browser using dev-browser skill

### US-010: Design token & font global
**Description:** As a developer, I need one source of truth for colors and typography so every page looks the same.

**Acceptance Criteria:**
- [ ] `globals.css` memuat variabel dari direction: kanvas `#F8FAFC`, surface `#FFFFFF`, inset `#F1F5F9`, border `#E5E7EB` / `#F3F4F6`, primary `#2563EB` / hover `#1D4ED8`, admin `#4F46E5`, soft blue `#EFF6FF`, soft indigo `#EEF2FF`, teks `#111827` / `#374151` / `#4B5563` / `#6B7280` / `#9CA3AF`, sukses `#ECFDF5`/`#065F46`, error `#FEF2F2`/`#B91C1C`, warning `#FFFBEB`/`#B45309`
- [ ] Font `Plus Jakarta Sans` dimuat lewat `next/font/google` dengan variabel CSS, menggantikan Geist
- [ ] Kelas utilitas `.tabular-nums` tersedia dan dipakai pada token, tanggal, dan angka KPI
- [ ] `color-scheme: light` dipertahankan (aplikasi satu tema)
- [ ] Typecheck/lint passes

### US-011: Shell aplikasi (sidebar + topbar) sesuai EduHub
**Description:** As a user, I want a consistent academic shell so navigation feels like a school portal.

**Acceptance Criteria:**
- [ ] Sidebar desktop lebar 240px, `bg-white`, `border-r border-gray-200`; item aktif pil `bg-blue-600 text-white rounded-xl font-semibold`; item non-aktif `text-gray-600 hover:bg-slate-100`
- [ ] Sidebar mobile berupa drawer dengan overlay `bg-black/40`, tombol tutup, dan menutup saat item dipilih
- [ ] Topbar tinggi 64px: judul halaman + breadcrumb kiri; chip profil kanan (avatar inisial, nama, badge peran)
- [ ] Badge peran: guru `bg-blue-100 text-blue-700`, admin `bg-indigo-100 text-indigo-700`, bentuk `rounded-full`
- [ ] Topbar tidak memuat search global, notifikasi, atau tombol tema (tidak ada backend, R-24/R-26)
- [ ] Menu hanya berisi halaman yang ada: Dasbor, Ruang Ujian / Monitoring Ujian, Pendaftaran Guru (admin)
- [ ] Semua elemen bisa dijangkau Tab dengan focus ring terlihat (`focus:ring-2 focus:ring-blue-100`)
- [ ] Verify in browser using dev-browser skill

### US-012: Restyle halaman login
**Description:** As a user, I want a split-screen login that matches the portal identity.

**Acceptance Criteria:**
- [ ] Desktop: panel kiri gradient `from-blue-900 via-blue-600 to-cyan-400` dengan brand, judul, tiga poin fitur nyata (token per link, QR, peran admin/guru); panel kanan putih berisi form
- [ ] Mobile: panel kiri disembunyikan, form memenuhi lebar, input minimal tinggi 44px
- [ ] Input memakai `rounded-xl border-gray-200 bg-slate-50`, fokus `focus:border-blue-600 focus:ring-2 focus:ring-blue-100`
- [ ] Alert error memakai `bg-red-50 border-red-200 text-red-700`
- [ ] Tombol "Masuk" `bg-blue-600 hover:bg-blue-700`, status loading menonaktifkan tombol
- [ ] Teks panel kiri tidak memuat statistik atau klaim tanpa sumber (R-17, R-36)
- [ ] Verify in browser using dev-browser skill

### US-013: Restyle dashboard
**Description:** As a user, I want a dashboard with clear KPI cards so I can read my exam activity quickly.

**Acceptance Criteria:**
- [ ] Baris KPI: kartu pertama admin memakai `bg-indigo-50 border-indigo-200` (Total Ujian Semua Guru), kartu guru memakai `bg-white`; angka `text-[28px] font-extrabold tabular-nums`
- [ ] Kartu "Ujian Dibuat Hari Ini" memakai surface putih dengan aksen emerald pada label tren
- [ ] Angka berasal dari `GET /api/exam` (total ujian, total link, ujian hari ini); tidak ada angka karangan
- [ ] Loading menampilkan placeholder "..." pada nilai, error menampilkan pesan inline `bg-red-50`
- [ ] Panduan langkah dan aksi cepat disesuaikan per peran seperti sekarang
- [ ] Verify in browser using dev-browser skill

### US-014: Restyle halaman ruang ujian (guru + monitoring admin)
**Description:** As a guru/admin, I want the exam room list restyled so bulk links are easy to scan.

**Acceptance Criteria:**
- [ ] Header halaman memuat judul, deskripsi, dan tombol "+ Buat Ruang Ujian" biru
- [ ] Tabel desktop memakai header `bg-slate-100 text-[11px] uppercase text-gray-500`, baris `hover:bg-slate-50`, token `bg-blue-50 text-blue-700 rounded-lg font-mono`
- [ ] Kartu mobile menampilkan info yang sama tanpa overflow horizontal
- [ ] Monitoring admin menampilkan kartu KPI `bg-indigo-50 border-indigo-200` untuk total ruang ujian dan total link
- [ ] Modal memakai `bg-black/40` overlay + kontainer `bg-white rounded-2xl border-gray-200 max-w-lg`
- [ ] Verify in browser using dev-browser skill

### US-015: Restyle halaman pendaftaran guru
**Description:** As an admin, I want the teacher registration page restyled so it matches the admin identity.

**Acceptance Criteria:**
- [ ] Form 2/3 lebar, panel info 1/3 di desktop; tumpuk satu kolom di mobile
- [ ] Panel "Tips Administrator" memakai `bg-indigo-50 border-indigo-200 rounded-2xl`
- [ ] Badge "Panel Administrator" `bg-indigo-100 text-indigo-700`
- [ ] Halaman `/register` (redirect) memakai gaya kartu yang sama
- [ ] Verify in browser using dev-browser skill

### US-016: Verifikasi responsif dan aksesibilitas menyeluruh
**Description:** As a user, I want the app usable on phone and keyboard so nothing breaks.

**Acceptance Criteria:**
- [ ] Tidak ada overflow horizontal pada lebar 360px, 768px, 1280px di semua halaman
- [ ] Target sentuh minimal 44px untuk tombol aksi utama dan item navigasi
- [ ] Modal bisa ditutup dengan Escape; fokus terlihat pada semua elemen interaktif
- [ ] Kontras teks lolos WCAG AA (4.5:1 teks normal, 3:1 teks besar); teks `text-gray-400` hanya untuk metadata besar
- [ ] Verify in browser using dev-browser skill

## Functional Requirements

- FR-1: Kolom `exam.links` JSON berisi `{token, link_form, label, is_backup}`, minimal 1 elemen, token unik global.
- FR-2: `POST /api/exam` menerima `{judul, links:[{link_form,label?,is_backup?}]}` dan mengembalikan `{status,message,data:{id_exam,judul,links}}`.
- FR-3: `GET /api/exam` mengembalikan ruang ujian milik guru (semua untuk admin) lengkap dengan array `links`.
- FR-4: `GET /api/exam/:token` publik mencari token di `links`, mengembalikan satu link dengan `link_form` terenkripsi AES-CBC.
- FR-5: `PUT /api/exam/:id_exam` menerima `{judul, links}`; token lama dipertahankan, link baru mendapat token baru.
- FR-6: `DELETE /api/exam/:id_exam` menghapus ruang ujian beserta semua link.
- FR-7: `is_backup` hanya penanda; tidak mengubah akses siswa.
- FR-8: Otorisasi kepemilikan (`id_exam AND id_user`) dipertahankan untuk update dan delete.
- FR-9: Frontend mem-parse tempel massal per baris, membuang baris kosong dan spasi tepi.
- FR-10: Semua warna permukaan, teks, aksi, dan status memakai token dari US-010; tidak ada nilai warna baru di luar direction.
- FR-11: Font aplikasi Plus Jakarta Sans dengan fallback `Inter, system-ui, sans-serif`.
- FR-12: Sidebar 240px desktop, drawer mobile; topbar 64px.
- FR-13: Peran guru memakai biru `#2563EB`, peran admin memakai indigo `#4F46E5` / `#EEF2FF`; tidak dicampur.
- FR-14: Angka, token, dan tanggal memakai `tabular-nums`.
- FR-15: Tidak menambah elemen navigasi atau kontrol tanpa tujuan nyata.

## Non-Goals (Out of Scope)

- Tidak ada migrasi data lama; DB di-reset (`DROP TABLE exam`).
- Tidak ada batas atas jumlah link per ruang ujian (validasi minimal 1 saja).
- Tidak ada QR grup yang memuat banyak token sekaligus.
- Tidak ada search global, notifikasi, kalender, perizinan, inbox, tunjangan, atau grafik yang tidak punya data nyata.
- Tidak ada dark mode / theme toggle (aplikasi satu tema terang sesuai direction).
- Tidak ada perubahan fitur login/register/kelola-guru selain tampilan.
- Tidak ada perubahan skema keamanan (hash password, kunci AES terpisah) di PRD ini.
- Tidak ada lucide-react atau library UI baru; ikon tetap SVG inline yang sudah ada.

## Design Considerations

- **Sumber direction:** `gemini-code-1795519971418.md` (token warna, tipografi, komponen) dan `eduhub_portal_manajemen_sekolah.html` (markup contoh).
- **Identitas motif:** pil biru untuk aksi guru + pil indigo untuk otoritas admin, dipakai konsisten di badge, sidebar aktif, dan kartu KPI admin. Ini satu-satunya aksen; tidak ditambah glow, gradient kartu, atau dekorasi lain.
- **Gradient** hanya di panel kiri login, alasan: memisahkan brand panel dari area kerja (hierarki), bukan hiasan halaman penuh (R-01).
- **Ikon** tetap SVG inline 18px stroke 1.8, relevan dengan menu (dashboard grid, dokumen ujian, tambah guru). Tidak memakai sparkle/lightning (R-04).
- **Radius:** kartu `rounded-2xl` (16px), tombol dan input `rounded-xl` (12px), badge `rounded-full`, token `rounded-lg`. Variasi ini memisahkan kontainer, kontrol, dan label (R-11).
- **Shadow:** hanya `shadow-xs` pada modal dan kartu mengambang; tabel dan kartu halaman flat dengan border (R-12).
- **Whitespace:** padding kartu 20px desktop / 16px mobile, jarak antar kartu 16-20px, jarak label ke angka KPI 4-6px.
- **Copy:** bahasa Indonesia, tanpa em dash, tanpa kata "seamless/powerful/revolutionary". CTA spesifik: "Buat Ruang Ujian", "Daftarkan Guru", "Simpan Perubahan".
- **Empty state:** ikon netral + satu kalimat + tombol aksi yang relevan per peran.

## Technical Considerations

- Next.js 16 App Router, React 19, Tailwind 4 (`@import "tailwindcss"`). Token warna ditulis sebagai CSS variables di `globals.css` dan dipakai lewat kelas Tailwind (`bg-blue-600` dll.) agar konsisten dengan kode yang ada.
- Font: ganti `Geist` / `Geist_Mono` di `src/app/layout.js` dengan `Plus_Jakarta_Sans` dari `next/font/google`, ekspos sebagai `--font-sans`.
- Komponen yang dipakai ulang dan dipindah ke `src/components/`: `Modal`, `QRModal`, `TokenBadge`, `StatusBadge`, `RoleBadge`, `AvatarCircle`, `StatCard`, `LinkEditor`. Alasan: dipakai lebih dari satu halaman setelah bulk link ditambahkan.
- State link di modal dikelola sebagai array; parse tempel massal di klien sebelum submit.
- MySQL JSON column (5.7+). Pencarian token dilakukan dengan filter di aplikasi karena jumlah data kecil.
- `encryptLinkForm` existing dipakai hanya untuk link yang cocok pada endpoint publik.
- DB dev boleh direset; pastikan `.env` lokal menunjuk DB dev, bukan produksi.
- Verifikasi wajib: `npm run build` di `frontend` dan `npm run lint`, plus klik-through manual di browser (R-35).

## Success Metrics

- Guru membuat 1 ruang ujian berisi 6 link (5 + 1 cadangan) dalam satu submit.
- Keenam token mengembalikan link yang benar lewat `GET /api/exam/:token`.
- Tidak ada overflow horizontal di 360px pada lima halaman utama.
- Build dan lint frontend lolos tanpa error.
- Tidak ada regresi pada login, monitoring admin, dan hapus ruang ujian.

## Delivery Gate (wajib dilaporkan saat implementasi)

Laporan PASS/FAIL per blok antislop disertakan bersama hasil kerja:

- **Hard Gate:** R-02 (tanpa em dash), R-03 (mobile), R-17/R-36 (tanpa angka/klaim karangan), R-23 (aset tanpa instruksi), R-24 (nav nyata), R-25 (kontras AA), R-26 (tanpa kontrol mati), R-27 (empty/loading/error), R-32 (keyboard + focus), R-34 (satu tema, konsisten), R-35 (build + klik-through tercatat), R-37 (dial ditetapkan), R-38 (tanpa konten palsu).
- **Purpose-Gate:** R-01 gradient login, R-04 ikon, R-06 font, R-09 badge peran/status, R-12 shadow, R-14 kartu KPI, R-19 animasi 180ms.
- **Liveliness:** dial ENERGY 2 / RHYTHM 2 / MOTION 1, satu focal point per layar, satu aksen, motif pil biru/indigo.
- **Craftsmanship:** C-1..C-5, R-05, R-11, R-15, R-16, R-20, R-21, R-29, R-30, R-31.

## Open Questions

- Apakah perlu batas atas jumlah link (misal 20) untuk mencegah penyalahgunaan?
- Apakah aplikasi Android perlu menerima `label` dan `is_backup` lewat endpoint publik, atau cukup `link_form`?
- Apakah token link yang dihapus saat edit perlu dinonaktifkan eksplisit, atau cukup hilang bersama barisnya?
- Apakah dashboard perlu KPI "Total Link" selain "Total Ujian"?
