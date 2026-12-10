# Agent Team untuk OpenCode (v0.1.0)

Tim AI berbasis file: `lead` (satu-satunya yang bicara denganmu), `engineer-sr`, `engineer-jr`, `reviewer`.
Tanpa dependensi, cukup Node >= 18. Tidak perlu build.

## Pasang

```bash
# 1) Pribadi, berlaku di semua proyek, tidak muncul di git  (disarankan untuk mulai)
node install.mjs --scope user --lead opencode/big-pickle --jr nvidia/NAMA-MODEL \
     --vision-model NAMA-MODEL-VISION

# 2) Per proyek, ikut di-commit (untuk dibagi ke tim)
node install.mjs --scope project --target /path/proyek

# 3) Per proyek tapi privat (dikecualikan lewat .git/info/exclude)
node install.mjs --scope local --target /path/proyek --lead opencode/big-pickle
```

- Nama model berformat `provider/model` (lihat `opencode models`). **Yang dikosongkan mengikuti model sesi** (mode satu model).
- Tanpa flag dan di terminal interaktif, installer bertanya sendiri.
- `--dry-run` untuk melihat apa yang akan dibuat, `--force` untuk menimpa file agent milikmu sendiri, `--uninstall` untuk menghapus (sesuai manifest).
- Scope `project`: **commit dulu** `.opencode/`, `.team/bin`, `.team/templates`, `.team/project.json`, `.gitignore` sebelum run pertama (scope guard menandai file tooling yang belum di-commit).

## Pakai

1. Di OpenCode, tekan **Tab** sampai agent `lead` terpilih (cek: `opencode agent list`).
2. Bicara saja ke `lead`. Ia memilih mode sendiri:
   - **SOLO** (default): tugas kecil, ia mengerjakan sendiri.
   - **TEAM**: ada >= 2 bagian independen atau tugas besar: plan, persetujuanmu, brief per task, engineer, verifikasi, review.
3. Paksa mode: `/solo <tujuan>` atau `/team <tujuan>`. Setelah kuota habis / sesi baru / ganti model lead: `/resume`.
4. Status kerja ada di `.team/` (plan.md, tasks/, review/). Itu satu-satunya sumber kebenaran, jadi lead model apa pun bisa melanjutkan.

## Alat (CLI) yang dipanggil agent, tanpa token LLM

| Perintah | Fungsi |
|---|---|
| `team verify` | jalankan lint / typecheck / test dari `.team/project.json` |
| `team guard <brief>` | file yang berubah harus ada di `allowed_files` |
| `team status` | ringkasan run (untuk `/resume`) |
| `team detect --write` | deteksi Laravel / Node / Python, tulis `.team/project.json` (cek dan ubah bila salah) |
| `team see <gambar> --q "kriteria"` | model vision menjelaskan gambar sebagai teks (lead teks-saja tetap bisa "melihat") |
| `team shot <url>` | screenshot + cek overflow/console (perlu `npm i -D playwright`) |
| `team archive` | arsipkan run selesai ke `.team/archive/` |

**Vision:** `team see` memakai endpoint OpenAI-compatible. Default base URL NVIDIA; ganti dengan `--vision-base-url` atau env `TEAM_VISION_BASE_URL`. Kunci API dibaca dari env (`NVIDIA_API_KEY` atau nama lain lewat `--vision-key-env`), tidak pernah disimpan ke file. Beri gambar lewat **path file**, bukan ditempel ke chat.

## Mobile, game, desktop

Protokol (plan, brief, engineer, review) tidak terikat bahasa. Yang bergantung pada stack hanya **perintah cek** di `.team/project.json`.

- **Terdeteksi otomatis:** Laravel/PHP, Node (termasuk React Native), Python, Rust (Cargo), Go, Flutter, Android (Gradle), .NET.
- **Godot / Unity / iOS / lainnya:** `detect` hanya mengenali stack-nya; isi sendiri `commands`, contoh:

```json
{ "commands": {
    "typecheck": "godot --headless --check-only --path .",
    "test": "godot --headless -s addons/gut/gut_cmdln.gd",
    "build": "xcodebuild -scheme App -destination 'platform=iOS Simulator,name=iPhone 15' build"
} }
```
(nama perintah di atas contoh; sesuaikan dengan proyekmu.)

- **Yang tidak bisa dicek otomatis:** tampilan dan perilaku di emulator/game. `verify` hanya menangkap error build/test/lint. Untuk UI, ambil screenshot sendiri (emulator, in-game, atau jendela aplikasi), simpan sebagai PNG, lalu minta lead memeriksanya dengan `team see <path> --q "kriteria"`. `team shot` khusus web.
- **Game:** jangan harap tim menilai "terasa enak dimainkan". Tugas yang cocok: logika, sistem data, bug, refactor, UI berbasis kriteria yang jelas. Penilaian akhir tetap kamu.

## Yang dipasang di mana

| | user | project | local |
|---|---|---|---|
| Agent + command | `~/.config/opencode/` | `<proyek>/.opencode/` | `<proyek>/.opencode/` (di-exclude) |
| CLI + template | `~/.config/agent-team/` | `<proyek>/.team/` | `<proyek>/.team/` (di-exclude) |
| State run | `<proyek>/.team/` | `<proyek>/.team/` (di-ignore) | `<proyek>/.team/` (di-exclude) |

## Belum teruji (harap dicek saat pertama pakai)

- **Belum dijalankan di OpenCode asli** (hanya diuji: installer, CLI, guard, verify, status, tiga scope, uninstall, validitas YAML). Agent memakai format frontmatter V1; dokumentasi V2 menyatakan file V1 diterjemahkan otomatis. Kalau agent tidak muncul atau ada peringatan, kirim pesan errornya.
- `team see` belum diuji dengan API vision sungguhan; sesuaikan base URL / model / kunci dengan providermu.
- Windows belum diuji (path memakai `/` dan dikutip).
- Model gratis: kepatuhan `engineer-jr` pada aturan `blocked` dan kepatuhan lead pada aturan triase perlu dilihat langsung.

## Beda dari spesifikasi

- JavaScript (bukan TypeScript), supaya langsung jalan tanpa build.
- `see_image` jadi perintah CLI lewat bash, bukan plugin OpenCode (plugin berbeda antara V1 dan V2).
- `lead` **boleh mengedit kode** (perlu agar mode SOLO jalan). Di mode TEAM, larangannya lewat prompt dan dicek `team guard`, bukan izin keras.
- Belum ada: `events.jsonl`, `team lint`, `team stats`, memori bersama, paralel/worktree.
