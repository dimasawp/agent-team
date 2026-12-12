# Decisions (catatan keputusan)

Catatan diskusi/keputusan penting. Ringkas.

## 2026-12-11 — C1 shared memory/resume (locked)

### Keputusan
- **C1-inti (spec locked):** `.agent-team/memory.md` (share-safe, durable: snapshot/project map/decisions/prefs/lessons) + `.agent-team/resume.md` (local resume pointer) + `.agent-team/memory.local.md` (opsional local). Lead-only tulis/baca; memory = hint (verify ke code/state). No secrets/PII/env values. Soft limit ~150 baris/~2k token.
- **Delivery:** 1 rilis, 2 commit (C1-inti lalu `team memory check` no-LLM). Guard exempt memory/resume/local.
- Spec: `docs/C1-MEMORY-SPEC.md`. C2 spec: `docs/C2-DESIGN-SPEC.md`.

## 2026-12-10 — UI/UX spec, mockup, dan kapan tambah role

### Konteks
- Catatan uji coba: review `.md` kadang tidak dibuat per task; fitur terlewat (contoh: kategori ada tapi edit produk hilang); UI/UX terasa sederhana/kurang.
- User sering memberi contoh mockup (gambar) sebagai referensi, diletakkan di root proyek, lewat banyak iterasi/update. (Bukti ditunjukkan di chat; 3 contoh mockup **tidak** disimpan/di-commit ke repo.)

### Keputusan
- **Opsi A (dipakai sekarang):** UI/UX spec **wajib saat pekerjaan menyentuh UI** untuk semua mode (N/T-S/T-M). Bentuk: section `## UI/UX Spec` di plan (markdown checklist + teks singkat): flow/layar, kelengkapan CRUD-aksi (atau `out of scope` eksplisit), state (loading/empty/error/success) + validasi, layout+viewport/responsif, a11y dasar, kriteria verifikasi visual.
- **Mockup/desain visual (di luar spek) hanya dibuat saat diminta user.** Bisa diminta sebelum/saat/sesudah implementasi, di mode apa pun.
  - N: lead yang mengerjakan.
  - T-S: lead/engineer (topi sementara, model sama).
  - T-M: di-assign ke engineer/lead; role terpisah hanya bila beban nyata.
  - Default aman text-only: wireframe teks/ASCII atau prototype HTML/CSS statis. Mockup gambar via tool desain eksternal = backlog.
- **Review per task wajib ada** di Team: `reviews/T-xx.review.md` (ringkas boleh), termasuk cek AC/kelengkapan CRUD/UI.
- **Gambar referensi:** pakai `node .agent-team/bin/team.mjs see <path> --q "<kriteria>"` (path bebas, tidak harus root). Jangan attach gambar ke chat. `see` = vision model eksternal (perlu config/env), bukan vision native model utama. Dokumen PDF/Word/Excel: `see` tidak mendukung; export/screenshot ke gambar atau baca teks.
- **Tambah role baru: BELUM sekarang.** Mulai dari checklist/gate (A) -> eskalasi ke role hanya saat A terbukti kurang.
  - Trigger tambah role: masalah nyata+berulang, ada artifact+gate jelas, manfaat > overhead.
  - N/T-S: lead/engineer pakai "topi" + checklist/gate (tanpa file role baru). T-M: pertimbangkan role/model terpisah hanya bila beban nyata.
  - Jangan buat banyak role "dormant" sekaligus (YAGNI, risiko desync/sumber ganda). Aktifkan per trigger.
- **Trigger kandidat (contoh):** `uiux-designer` bila proyek UI-berat / mockup diminta sangat sering / kualitas UI tetap miss walau A jalan / butuh fokus visual di T-M. `architect` bila sistem kompleks butuh ADR. `security-auditor` bila auth/payment/PII/perimeter sensitif.

### Status implementasi
- **v0.1:** Opsi A — UI/UX spec checklist wajib saat UI disentuh (semua mode), mockup hanya on-request, review file per task wajib, aturan gambar pakai `team see`.
- **v0.1.1:** tambah 3 role on-demand `uiux-designer`, `architect`, `security-auditor` (+ gate/artifact). Syarat ketat: aktif hanya saat trigger terpenuhi DAN ada permintaan/persetujuan lead dan/atau user; N/T-S = lead/engineer pakai "topi"+checklist (tanpa role terpisah), T-M = role/model terpisah hanya bila beban nyata. Bukan default.
- File mockup contoh dihapus; tidak di-commit.
