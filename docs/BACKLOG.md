# Backlog / Future ideas (not now)

Catatan ide pengembangan berikutnya. Bukan scope v0.1.0 ini.

## 1) Shared memory (lintas agent/model) — C1 specced
- Spec: `docs/C1-MEMORY-SPEC.md` (locked). C1-inti: `memory.md` (share-safe) + `resume.md` (local) + `memory.local.md` (optional local) + rules/guard/installer/docs.
- C1 follow-up (same release, commit 2): `team memory check` (CLI, no LLM) — header/limit/date+ref/path-exists check.
- Saat model/sesi berganti, konteks durable tetap tersedia; agent baca bagian relevan saja (hemat token).

## 2) Integrasi tools desain eksternal
- Hubungkan ke tools desain: Stitch / Figma / Paper / dll, atau buat tool desain sederhana sendiri.
- Arah bertahap: (a) spec UI/UX + wireframe teks (sekarang) -> (b) prototype HTML/CSS -> (c) adapter/CLI/MCP ke tool desain eksternal.
- Core pegang kontrak/artifact; implementasi lewat adapter.

## 3) Role tambahan
- Sudah ada (on-demand, strict): `uiux-designer`, `architect`, `security-auditor` (lihat DECISIONS + `core/roles/`). Tetap bukan default; aktif hanya saat trigger + lead/user setuju.
- Kandidat berikutnya (tunggu bukti): perf/qa/dll.
- Pola tetap: trigger + artifact+gate + manfaat>overhead. N/T-S = topi/checklist; T-M = terpisah hanya bila beban nyata.

## Catatan terkait (keputusan saat ini)
- UI/UX spec (checklist) wajib saat pekerjaan menyentuh UI, di semua mode (N/T-S/T-M).
- Mockup/desain visual dibuat hanya saat diminta user.
