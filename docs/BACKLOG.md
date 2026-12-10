# Backlog / Future ideas (not now)

Catatan ide pengembangan berikutnya. Bukan scope v0.1.0 ini.

## 1) Shared memory (lintas agent/model)
- Kumpulkan memory/konteks dari semua agent/subagent/role ke 1 tempat (`.agent-team/memory/` atau setara).
- Saat model berganti/sesi baru, konteks tetap tersedia; agent hanya baca bagian yang relevan/dibutuhkan (hemat token).
- Perlu aturan: apa yang disimpan (keputusan, progres, blocker, preferensi user), format ringkas, dan batas ukuran/retensi.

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
