# 🤖 Playwright Agent — Panduan Penggunaan & Konfigurasi

> Dokumen ini adalah **kontrak lengkap** untuk membangun **agent Playwright** di workspace terpisah,
> yang akan dijalankan oleh **rpa-admin** sebagai pilihan agent kedua (selain Hermes).
> Baca file ini dari awal sampai akhir sebelum mulai coding di workspace baru.

---

## 1. Arsitektur

```
┌─────────────────────┐         ┌───────────────────────────┐
│  rpa-admin (Laravel)│  HTTP   │  Playwright Agent          │
│  (workspace ini)    │ ──────▶ │  (workspace BARU — TS/JS)  │
│                     │         │  Playwright browser bot    │
│ - buat task DB      │         │ - eksekusi automation      │
│ - dispatch queue job│         │ - lapor progress/status    │
│ - poll /status      │         │ - kembalikan result JSON   │
└─────────────────────┘         └───────────────────────────┘
```

- rpa-admin **tidak menjalankan browser**. Ia hanya membuat task di DB (`hermes_tasks`, kolom `agent = 'playwright'`), mengirim task ke service Playwright via HTTP, lalu **polling** status sampai selesai.
- Workspace Playwright sepenuhnya bebas memilih stack — yang penting **mengekspos 3 endpoint HTTP** di bawah (kontrak wajib).

## 2. Alur Task (lifecycle)

```
Web/Telegram/Extension ──▶ rpa-admin: hermes_tasks (agent=playwright, status=queued)
                                   │ RunHermesTaskJob
                                   ▼
                          POST {base}/run ───────────────▶ service menerima task (202)
                                   │
                                   ▼ (poll tiap 3 detik, max PLAYWRIGHT_AGENT_TIMEOUT detik)
                          GET  {base}/status?task_id=…
                                   │  status: queued → running → done | error | cancelled
                                   ▼
rpa-admin: markDone/markError/cancelled ──▶ event HermesTaskCompleted
                                   ▼
                  (task dari Telegram) → notifikasi otomatis ke chat user
                  (task dengan langkah) → simpan ke knowledge_base seperti biasa*
```

\* Menyimpan KB dilakukan oleh `HermesAgent::saveToKnowledgeBase` — untuk Playwright, samakan bentuk `result`
(lihat §5) agar bisa ditangani serupa. Saat ini KB hanya disimpan oleh jalur Hermes; jika ingin Playwright juga
menyimpan KB, tambahkan pemanggilan yang sama setelah `markDone` di `PlaywrightAgent`.

## 3. Kontrak HTTP yang WAJIB di-expose workspace Playwright

Semua request dari rpa-admin membawa header:

```
Authorization: Bearer <PLAYWRIGHT_AGENT_KEY>
Content-Type: application/json
```

Base URL disimpan di `.env` rpa-admin: `PLAYWRIGHT_AGENT_URL` (tanpa trailing slash).

### 3.1 `POST /run` — terima task

**Request:**

```json
{
  "task_id": "hermes-aBcD1234EFGH5678",
  "goal": "Login ke perpus.laravel.test lalu tambahkan buku 'Bumi' karya Tere Liye",
  "url": "https://perpus.laravel.test",
  "personality": "profesional",
  "model": "glm-5.3-flash",
  "selected_rag": {
    "id": 3,
    "name": "Tambah Buku Perpus",
    "prompt": "Langkah-langkah menambah buku...",
    "owner": "global"
  }
}
```

| Field | Keterangan |
|---|---|
| `task_id` | ID unik task (string, format `hermes-...`) — kunci untuk /status & /cancel |
| `goal` | Task automation |
| `url` | URL target (boleh kosong) |
| `personality` | Personalitas, default `profesional` |
| `model` | Model LLM pilihan user di web — **nullable** (null = pakai default service). Nilai yang dipakai UI saat ini: `glm-5.3-flash`, `gemini/gemini-3.1-flash-lite`, `deepseek-v4-flash` |
| `selected_rag` | RAG terpilih (object atau null) |

**Wajib merespons cepat (< 5 detik)** — JANGAN tunggu automation selesai:

```json
{ "status": "accepted", "task_id": "hermes-aBcD1234EFGH5678" }
```

| Kode | Arti |
|---|---|
| `200`/`202` | Diterima, akan diproses |
| `400` | Payload tidak valid (body berisi alasan) |
| `401` | Secret salah |
| `409` | task_id sudah ada (dianggap diterima ulang — idempotent) |
| `500` | Error internal service |

### 3.2 `GET /status?task_id=...` — polling status

**Response (200):**

```json
{
  "task_id": "hermes-aBcD1234EFGH5678",
  "status": "running",
  "progress": { "step": 3, "total": 10, "note": "mengisi form buku" },
  "result": null,
  "error": null
}
```

Aturan `status` — sama persis dengan enum `hermes_tasks`:

| Status | Arti | rpa-admin akan… |
|---|---|---|
| `queued` / `running` | masih diproses | terus polling |
| `done` | selesai sukses | `markDone(result)` |
| `error` | gagal | `markError(error)` |
| `cancelled` | dibatalkan dari sisi service | tandai cancelled |

`progress` (opsional, boleh `null`) disalin langsung ke kolom `progress` task — tampil di modal detail Task History.

### 3.3 `POST /cancel` — batalkan task (dipakai rpa-admin saat timeout)

**Request:** `{ "task_id": "hermes-..." }` → `200` (fire-and-forget dari rpa-admin; gagal jaringan diabaikan).

### 3.4 Format `result` saat `done` (WAJIB ikut ini)

Samakan bentuk dengan Hermes supaya notifikasi Telegram & penyimpanan KB seragam:

```json
{
  "message": "Login sukses, buku 'Bumi' berhasil ditambahkan dan muncul di daftar.",
  "finalUrl": "https://perpus.laravel.test/?page=books",
  "success": true,
  "history": [
    { "action": "browser_navigate", "target": "/?page=login", "result": "ok" },
    { "action": "browser_click", "target": "button:Masuk", "result": "ok" }
  ]
}
```

- `message` → muncul di notifikasi Telegram `✅ Selesai: <message>`.
- `finalUrl` → baris kedua notifikasi.
- `history` → langkah yang bisa disimpan ke Knowledge Base.

## 4. Konfigurasi rpa-admin

**`.env`** (rpa-admin):

```env
PLAYWRIGHT_AGENT_URL=http://127.0.0.1:8800
PLAYWRIGHT_AGENT_KEY=string_acak_yang_sama_dengan_workspace_playwright
PLAYWRIGHT_AGENT_TIMEOUT=600
```

| Variabel | Keterangan |
|---|---|
| `PLAYWRIGHT_AGENT_URL` | Base URL service (kosong = agent belum siap; task Playwright akan gagal cepat dengan pesan jelas) |
| `PLAYWRIGHT_AGENT_KEY` | Shared secret; rpa-admin kirim `Authorization: Bearer <key>` — wajib divalidasi oleh service |
| `PLAYWRIGHT_AGENT_TIMEOUT` | Detik maksimum rpa-admin polling (default 600; job queue timeout juga 600) |

** polling interval** 3 detik (konstanta `config('rpa.playwright.poll_interval')`).

## 5. Cara memakai dari aplikasi

| Jalur | Cara |
|---|---|
| **Web (Automation)** | Pilih RAG → dropdown **Agent** → pilih `Playwright` → Jalankan |
| **Extension (`/api/run_hermes`)** | Tambahkan field `"agent": "playwright"` pada body |
| **Telegram** | Saat ini tetap Hermes (belum ada pemilihan agent di bot) |
| **Task History** | Kolom/detail menampilkan agent yang menjalankan task |

Task Playwright yang selesai **otomatis** mendapat notifikasi Telegram (bila dijalankan dari bot) dan muncul di Task History seperti Hermes.

## 6. Checklist membangun workspace Playwright

- [ ] Expose `POST /run`, `GET /status`, `POST /cancel` sesuai kontrak §3.
- [ ] Validasi `Authorization: Bearer <PLAYWRIGHT_AGENT_KEY>` di semua endpoint (401 jika salah).
- [ ] `POST /run` respons cepat, proses automation di background (queue internal / child process).
- [ ] Status task idempotent per `task_id` (duplicate /run → 409 atau dianggap sama).
- [ ] Hormati field `model` pada /run (fallback ke model default service bila null).
- [ ] Hasil `done` mengikuti format result §3.4.
- [ ] Error menyimpan string yang bisa dibaca manusia di field `error`.
- [ ] (Opsional) progress update tiap langkah → tampil di Task History.
- [ ] Set secret yang sama dengan `PLAYWRIGHT_AGENT_KEY` di rpa-admin.
- [ ] Deploy: port sendiri (mis. 8800), supervisor/systemd di aaPanel, firewall hanya izinkan IP rpa-admin bila lintas server.

## 7. Contoh implementasi minimal (pseudocode Express.js)

```ts
// workspace playwright (contoh — stack bebas)
import express from 'express';
const app = express();
app.use(express.json());

const KEY = process.env.PLAYWRIGHT_AGENT_KEY;
const tasks = new Map(); // task_id → { status, result, error, progress }

app.post('/run', (req, res) => {
  if (req.header('authorization') !== `Bearer ${KEY}`) return res.status(401).end();
  const { task_id, goal, url, selected_rag } = req.body;
  if (!goal) return res.status(400).json({ error: 'Missing goal' });
  if (tasks.has(task_id)) return res.status(409).json({ status: 'accepted' });

  tasks.set(task_id, { status: 'running', result: null, error: null, progress: null });
  res.status(202).json({ status: 'accepted', task_id });

  // jalankan automation di background (child process / playwright runner)
  runPlaywright(task_id, goal, url, selected_rag).then((result) => {
    const t = tasks.get(task_id)!;
    t.status = result.success ? 'done' : 'error';
    t.result = result;
    t.error = result.error ?? null;
  }).catch((e) => {
    const t = tasks.get(task_id)!;
    t.status = 'error';
    t.error = String(e);
  });
});

app.get('/status', (req, res) => {
  if (req.header('authorization') !== `Bearer ${KEY}`) return res.status(401).end();
  const t = tasks.get(String(req.query.task_id));
  if (!t) return res.status(404).json({ error: 'Task not found' });
  res.json({ task_id: req.query.task_id, ...t });
});

app.post('/cancel', (req, res) => {
  if (req.header('authorization') !== `Bearer ${KEY}`) return res.status(401).end();
  const t = tasks.get(String(req.body.task_id));
  if (t && !['done', 'error', 'cancelled'].includes(t.status)) t.status = 'cancelled';
  res.json({ status: 'success' });
});

app.listen(8800);
```

> Pseudocode di atas hanya untuk memperjelas kontrak — produksi sebaiknya pakai queue internal
> (mis. BullMQ) agar restart service tidak menghilangkan task berjalan.

## 8. Troubleshooting

| Gejala | Penyebab | Solusi |
|---|---|---|
| Task langsung error: "Agent Playwright belum dikonfigurasi" | `PLAYWRIGHT_AGENT_URL` kosong | Isi `.env` + restart worker |
| Error: "menolak task (HTTP 401)" | Secret tidak sama | Samakan `PLAYWRIGHT_AGENT_KEY` dua sisi |
| Polling selalu gagal sampai timeout | Service mati / URL salah | Cek service & `curl {base}/status?task_id=x -H "Authorization: Bearer ..."` |
| Timeout 600 detik | Automation terlalu lama / service hang | Naikkan timeout **kedua sisi** (job queue juga 600s) atau perbaiki service |
| Notifikasi Telegram tidak muncul | Task dijalankan dari web (bukan bot) — normal | Notifikasi hanya untuk task dari Telegram |
