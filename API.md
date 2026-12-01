# 📘 API Documentation — rpa-admin

> **Dokumentasi API utama untuk extension client** (aplikasi berbeda yang berkomunikasi dengan rpa-admin).
>
> ## ⚠️ Aturan Pemeliharaan (WAJIB)
> **Setiap kali ada API yang ditambah, diubah, atau dihapus** di `routes/web.php` (grup `/api`) atau `routes/api.php`,
> file dokumentasi ini **WAJIB diperbarui pada commit yang sama**.
> API ini dikonsumsi oleh extension client di aplikasi yang berbeda — dokumentasi usang = integrasi rusak.
> Saat menambah endpoint baru: tambahkan juga entri [Changelog](#-changelog) di bagian bawah file ini.

---

## Daftar Isi

1. [Base URL & Autentikasi](#base-url--autentikasi)
2. [Extension API — X-API-Token](#1-extension-api--x-api-token)
3. [Telegram Webhook](#2-telegram-webhook)
4. [RAG API (Session)](#3-rag-api--session)
5. [Users API (Session, Admin)](#4-users-api--session-admin-only)
6. [Knowledge Base API (Session)](#5-knowledge-base-api--session)
7. [Task History API (Session)](#6-task-history-api--session)
8. [Telegram Link API (Session)](#7-telegram-link-api--session)
9. [Extension Keys API (Session)](#8-extension-keys-api--session)
10. [Automation API (Session)](#9-automation-api--session)
11. [Profile API (Session)](#10-profile-api--session)
12. [Kode Error Umum](#kode-error-umum)
13. [Changelog](#-changelog)

---

## Base URL & Autentikasi

| Mode | Dipakai oleh | Cara auth |
|---|---|---|
| **X-API-Token** | Extension client (browser extension) | Header `X-API-Token: <key>` |
| **Session + CSRF** | Frontend web admin (Inertia) | Cookie session + header `X-CSRF-TOKEN` & `X-Requested-With: XMLHttpRequest` (lihat helper `resources/js/lib/api.ts`) |
| **Webhook secret** | Telegram server | Header `X-Telegram-Bot-Api-Secret-Token` |

### X-API-Token

Satu-satunya auth untuk extension: **per-user API key** yang dibuat lewat web
(Profil → tab **Kunci Ekstensi**). **Hanya role `user` yang bisa membuat key** (admin ditolak `403`).

| Keterangan | Nilai |
|---|---|
| Format key | `ext_<40 karakter random>` |
| Pembuatan | `POST /api/extension-keys` (session web) — plaintext ditampilkan **sekali** |
| Penyimpanan server | SHA-256 hash (`api_key_hash`); plaintext tidak pernah disimpan |
| Global `API_TOKEN` legacy | **Dihapus** — tidak lagi diterima |

Response semua endpoint token otomatis menyertakan header CORS:

```
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS
Access-Control-Allow-Headers: Content-Type, X-API-Token, Accept
```

Request `OPTIONS` (preflight) selalu dibalas `204` tanpa auth.

### Session + CSRF

Frontend web memakai helper `apiFetch()` yang otomatis mengirim:

```
Accept: application/json
Content-Type: application/json
X-CSRF-TOKEN: <meta csrf-token>
X-Requested-With: XMLHttpRequest
credentials: same-origin
```

Status `401` → sesi habis (redirect `/login`), `419` → CSRF kedaluwarsa (reload halaman).

---

## 1. Extension API — X-API-Token

Grup: `routes/api.php` → middleware `api.token`.

### GET `/api/ping`

**Test koneksi + identitas auth.** Dipanggil extension saat startup / saat mengganti konfigurasi untuk memastikan URL & key valid.

**Response sukses (200):**

```json
{
  "status": "success",
  "message": "Koneksi API berhasil.",
  "auth_type": "user_key",
  "key_name": "Browser Kantor",
  "user": { "id": 5, "name": "Budi" },
  "server_time": "2026-11-30T14:00:00+00:00"
}
```

- `auth_type` selalu `"user_key"` (global token sudah dihapus).
- **Error:** `401` (`Missing API token` / `Invalid API token`) — artinya URL sudah benar tapi key salah, atau server tidak terjangkau (network error di sisi extension).

---

### GET `/api/user`

**Info profil user pemilik API key** — untuk menampilkan profil di extension.

**Response sukses (200):**

```json
{
  "status": "success",
  "user": {
    "id": 5,
    "name": "Budi",
    "email": "budi@example.com",
    "role": "user",
    "is_active": true,
    "created_at": "2026-11-01T02:00:00+00:00"
  },
  "key": {
    "name": "Browser Kantor",
    "last_used_at": "2026-11-30T14:00:00+00:00"
  }
}
```

**Error:** `401` token invalid, `404` user tidak ditemukan.

---

### POST `/api/next_step`

Menentukan aksi browser berikutnya via LLM. Dipanggil extension pada setiap iterasi automation.

**Request body (JSON):**

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `originalPrompt` | string | ✅ | Goal/task awal |
| `dom` | string | ✅ | DOM halaman (dipotong ke 100.000 char) |
| `remainingWork` | string | — | Sisa pekerjaan; default = `originalPrompt` |
| `history` | array | — | Riwayat aksi sebelumnya (max 20 terakhir dipakai) |
| `iteration` | int | — | Iterasi saat ini (default 1) |
| `maxIterations` | int | — | Batas iterasi |
| `personality` | string | — | Default `profesional` |
| `url` | string | — | URL halaman aktif |
| `taskStartTime` | int | — | Unix timestamp mulai task (guard time cap 600 detik) |
| `ragContext` | mixed | — | Konteks RAG otomatis (by domain) |
| `selectedRag` | object | — | RAG yang dipilih manual oleh user di extension |

**Response sukses (200):**

```json
{
  "status": "success",
  "message": "...",
  "found": [],
  "notFound": [],
  "actions": [{ "...": "aksi browser berikutnya" }],
  "remainingWork": "...",
  "done": false,
  "continueLoop": true,
  "recommendedRags": []
}
```

Response guard `stop` (`reason`: `time_cap_exceeded` / `no_progress`) berbentuk sama dengan `actions: []`, `continueLoop: false`, `done: false`.

**Error:** `400` body validasi (`Missing originalPrompt` / `Missing dom`), `502` LLM gagal, `500` internal.

---

### POST `/api/save_kb`

Simpan langkah automation ke knowledge base. Dipanggil extension setelah task selesai. Saat ini masuk sebagai **system KB** (`user_id = null`).

**Request body (JSON):**

| Field | Tipe | Wajib |
|---|---|---|
| `goal` | string | ✅ |
| `url` | string | ✅ (domain diambil dari URL) |
| `steps` | array | ✅ |

**Response sukses (200):**

```json
{
  "status": "success",
  "message": "Saved to KB",
  "data": { "id": 12, "user_id": null, "domain": "example.com", "goal": "login dengan admin" }
}
```

**Error:** `400` (`Missing goal` / `Missing url` / `Missing or invalid steps` / `Invalid url (no domain)`), `500` internal.

---

### POST `/api/tts`

Text-to-speech via Gemini.

**Request body (JSON):**

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `text` | string | ✅ | Teks yang diucapkan |
| `voice` | string | — | Nama voice Gemini, default `Kore` |

**Response sukses (200):**

```json
{
  "status": "success",
  "audioBase64": "...",
  "mimeType": "audio/L16;rate=24000",
  "sampleRate": 24000
}
```

**Error:** `400` (`Missing text`), `500` (TTS gagal / internal).

---

### Hermes Task API — X-API-Token

Jalankan automation headless langsung dari goal (tanpa memilih RAG via web).

#### POST `/api/run_hermes`

**Request body (JSON):**

| Field | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `goal` | string | ✅ | Task automation |
| `url` | string | — | URL target |
| `personality` | string | — | Default `profesional` |
| `agent` | string | — | `hermes` (default) \| `playwright` — lihat PLAYWRIGHT-AGENT.md |
| `model` | string | — | Model LLM untuk agent `playwright` (nullable, max 100) |
| `selectedRag` | object | — | RAG terpilih (disimpan apa adanya) |

**Response sukses (200):**

```json
{ "status": "success", "taskId": "hermes-xxxx", "agent": "hermes", "pollUrl": "/api/hermes_status?id=hermes-xxxx" }
```

Task dibuat sebagai system task (`user_id = null`, `source = web`) dan langsung di-dispatch ke queue worker.

**Error:** `400` (`Missing goal`), `500` internal.

#### GET `/api/hermes_status?id=hermes-xxxx`

**Response (200):**

```json
{
  "status": "running",
  "progress": {},
  "result": null,
  "error": null,
  "startedAt": "...",
  "completedAt": null
}
```

Status: `queued / running / done / error / cancelled`. **Error:** `400` (`Missing id`), `404` (`Task not found`).

#### POST `/api/hermes_cancel`

Body `{ "id": "hermes-xxxx" }` → `{ "status": "success" }`. Task yang belum selesai diubah menjadi `cancelled`. **Error:** `400` (`Missing id`), `404`.

---

## 2. Telegram Webhook

### POST `/api/telegram/webhook`

Dipanggil **server Telegram** (bukan extension). Tanpa session/API token.

**Auth:** header `X-Telegram-Bot-Api-Secret-Token` harus sama dengan `TELEGRAM_WEBHOOK_SECRET` (`.env`). Gagal → `403`.

**Behavior:** dedup `update_id` via cache (1 jam), processing di-queue, selalu balas `{"ok":true}` (kecuali 403).

---

## 3. RAG API — Session / Hybrid

Grup: `routes/web.php` → `prefix('api')`. Admin lihat semua, user hanya miliknya.

> **Auth hybrid pada 2 endpoint baca:** `GET /api/rags` dan `GET /api/rags/type/domains` menerima **session web ATAU header `X-API-Token`**.
> Dengan API key → scope = RAG milik pemilik key saja (role user, tanpa RAG global). Endpoint mutasi (POST/PUT/DELETE/toggle/copy) tetap session-only.

| Method | Path | Auth | Body / Query | Keterangan |
|---|---|---|---|---|
| GET | `/api/rags` | **hybrid** | query: `user, domain, is_active, q, per_page, page` — param kosong = tanpa filter | List + pagination (`data, page, last_page, per_page, total`) |
| GET | `/api/rags/type/domains` | **hybrid** | query: `user?, q?` | Domain unik (untuk filter bertingkat; user otomatis scope miliknya) |
| POST | `/api/rags/type/copy` | session | `{ "ragIds": [1,2,3] }` | Copy RAG global ke milik user (role user saja) |
| POST | `/api/rags` | session | `{ "name": "...", "domain": "...", "prompt": "...", "description": "..." }` | Admin → global, user → private. `201` |
| GET | `/api/rags/{rag}` | session | — | Detail (kepemilikan via policy) |
| PUT | `/api/rags/{rag}` | session | `{ "prompt": "...", "description": "..." }` | Update (pemilik/admin) |
| DELETE | `/api/rags/{rag}` | session | — | Hapus (pemilik/admin) |
| POST | `/api/rags/{rag}/toggle` | session | — | Toggle `is_active` |

**Contoh response list:**

```json
{
  "data": [{ "id": 3, "name": "...", "domain": "example.com", "prompt": "...", "description": "...", "is_active": 1, "is_global": false, "user_id": 5, "user_name": "Budi", "created_at": "..." }],
  "page": 1, "last_page": 2, "per_page": 10, "total": 15
}
```

Semua mutasi membalas `{ "message": "...", "rag": {...} }`.

---

## 4. Users API — Session (admin only)

Middleware `role.admin`.

| Method | Path | Body / Query |
|---|---|---|
| GET | `/api/users` | query: `per_page, page, q, role, is_active` |
| GET | `/api/users/{user}` | — |
| POST | `/api/users` | `{ name, email, role, password }` |
| PUT | `/api/users/{user}` | `{ name?, email?, role?, password? }` |
| DELETE | `/api/users/{user}` | — |
| POST | `/api/users/{user}/toggle` | toggle `is_active` |

---

## 5. Knowledge Base API — Session

| Method | Path | Body / Query | Keterangan |
|---|---|---|---|
| GET | `/api/knowledge_bases` | query: `user, domain, q, per_page, page` — kosong = tanpa where | Admin semua + filter; user hanya miliknya. `user: 'global'` = system KB |
| POST | `/api/knowledge_bases` | `{ domain, goal, steps, rag_id? }` | Admin → global, user → private; tolak duplikat `(user, domain, goal)` `422` |
| PUT | `/api/knowledge_bases/{id}` | `{ domain?, goal?, steps?, rag_id? }` | Partial update |
| DELETE | `/api/knowledge_bases/{id}` | — | Pemilik / admin |

Serialize item memuat: `id, user_id, user_name, rag_id, rag_name, rag_domain, domain, goal, steps, is_global, created_at, updated_at`.

---

## 6. Task History API — Session

| Method | Path | Body / Query | Keterangan |
|---|---|---|---|
| GET | `/api/tasks` | query: `user, status, q, date_from, date_to, per_page, page` — kosong = tanpa filter | Admin semua; user miliknya. Urut `created_at` DESC |
| GET | `/api/tasks/{id}` | — | Detail; bukan milik (non-admin) → `403`; tidak ada → `404` |
| DELETE | `/api/tasks/{id}` | — | **Admin only**, bukan → `403` |

Item: `id, user_id, user_name, goal, url, status, progress, result, error, selected_rag, source, telegram_chat_id, started_at, completed_at, created_at`.
Status: `queued / running / done / error / cancelled`. Source: `web / api / telegram`.

---

## 7. Telegram Link API — Session

Telegram **khusus role user** — admin ditolak `403`.

| Method | Path | Keterangan |
|---|---|---|
| GET | `/api/telegram/link` | `{ linked, username, linked_at }` |
| POST | `/api/telegram/link-token` | `{ token, deep_link }` — token 15 menit, sekali pakai |
| DELETE | `/api/telegram/link` | Putus koneksi + notifikasi ke chat |

---

## 8. Extension Keys API — Session

Kelola API key untuk extension client. **Hanya role `user`** — admin ditolak `403` di semua endpoint. Key disimpan sebagai **SHA-256 hash**; plaintext hanya dikembalikan **sekali** pada `POST`.

| Method | Path | Body / Keterangan |
|---|---|---|
| GET | `/api/extension-keys` | List milik user: `{ data: [{ id, name, key_prefix, last_used_at, created_at }] }` |
| POST | `/api/extension-keys` | `{ "name": "Browser Kantor" }` → `201 { message, data: { id, name, key_prefix, ..., api_key } }` — `api_key` plaintext `ext_...`, tampil sekali |
| DELETE | `/api/extension-keys/{id}` | Hapus; bukan pemilik → `403`. Ekstensi yang memakai key langsung kehilangan akses |

**Format key:** `ext_` + 40 karakter random. Validasi extension: header `X-API-Token` di-hash SHA-256 lalu dicocokkan ke kolom `api_key_hash`. `last_used_at` ter-update otomatis (throttle 1 menit).

---

## 9. Automation API — Session

| Method | Path | Body / Query | Keterangan |
|---|---|---|---|
| GET | `/api/admin/automation/rag-options` | — | Dropdown: `{ is_admin, users, domains, rags }`. Scope `rags` = menu RAG: admin semua, **role user hanya miliknya (tanpa RAG global)** |
| POST | `/api/admin/automation/run` | `{ "ragId": 1, "personality": "profesional?", "agent": "hermes\|playwright?", "model": "glm-5.3-flash?" }` | Buat HermesTask + dispatch job → `{ status, taskId, agent, task }`. `agent` default `hermes`. `model` hanya relevan untuk `playwright` (nilai UI: `glm-5.3-flash`, `gemini/gemini-3.1-flash-lite`, `deepseek-v4-flash`); kontrak service: PLAYWRIGHT-AGENT.md |
| GET | `/api/admin/automation/status` | query: `id` | `{ id, status, goal, url, selectedRag, progress, result, error, startedAt, completedAt, createdAt }` |
| POST | `/api/admin/automation/cancel` | `{ "id": "hermes-..." }` | Cancel task milik sendiri (admin semua) |

---

## 10. Profile API — Session

| Method | Path | Body | Keterangan |
|---|---|---|---|
| PATCH | `/api/profile` | `{ name, email }` | Update profil |
| PUT | `/api/password` | `{ current_password, password, password_confirmation }` | Ganti password |
| DELETE | `/api/profile` | `{ password }` | Hapus akun |

---

## Kode Error Umum

| Kode | Arti |
|---|---|
| `400` | Body/query tidak valid (pesan di `error` / `message`) |
| `401` | Belum login / token hilang-salah (`Missing API token`, `Invalid API token`) |
| `403` | Dilarang (bukan pemilik / bukan admin / secret salah / role tidak berkenan) |
| `404` | Resource tidak ditemukan |
| `419` | CSRF token kedaluwarsa (reload halaman) |
| `422` | Validasi Laravel gagal (detail per-field) / duplikat data |
| `500` / `502` | Internal / dependency eksternal gagal |

---

## 📋 Changelog

> Wajib diperbarui setiap ada perubahan API.

| Tanggal | Perubahan |
|---|---|
| 2026-12-01 | Tambah pilihan **agent** pada task: kolom `hermes_tasks.agent` (`hermes` \| `playwright`), param `agent` di `POST /api/admin/automation/run` dan `POST /api/run_hermes`. Halaman Automation pakai **tab per agent** (Hermes & Playwright bisa berjalan bersamaan; tiap tab punya form + status task sendiri). Tambah kolom **`model`** + param `model` untuk agent Playwright (UI: `glm-5.3-flash`, `gemini/gemini-3.1-flash-lite`, `deepseek-v4-flash`). Agent Playwright = service terpisah, kontrak di **PLAYWRIGHT-AGENT.md**. Fix: `rag-options` & validasi `/run` untuk role user kini **hanya RAG milik sendiri** (tanpa RAG global), konsisten dengan menu RAG. |
| 2026-11-30 | Tambah **Extension Keys API** (`GET/POST /api/extension-keys`, `DELETE /api/extension-keys/{id}`) — hanya role user. **Hapus global `API_TOKEN` legacy**: extension hanya autentikasi via per-user key. Tambah **`GET /api/ping`** (test koneksi) dan **`GET /api/user`** (info profil user pemilik key). **`GET /api/rags` & `/api/rags/type/domains` kini hybrid auth** (session ATAU X-API-Token; scope milik pemilik key). Dokumentasikan **Hermes Task API** (`/api/run_hermes`, `/api/hermes_status`, `/api/hermes_cancel`). |
| 2026-11-15 | Tambah Task History API (`/api/tasks`), Knowledge Base API v2 (`/api/knowledge_bases`), Telegram webhook + link API. |
| awal | `next_step`, `save_kb`, `tts`, `run_hermes`/`hermes_status`/`hermes_cancel`, RAG API, Users API, Automation API, Profile API. |
