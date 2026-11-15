<?php

namespace App\Services\Agents;

use App\Events\HermesTaskCompleted;
use App\Models\HermesTask;
use App\Models\KnowledgeBase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class HermesAgent
{
    /**
     * Jalankan task Hermes.
     */
    public function runTask(HermesTask $task): void
    {
        try {
            $task->markRunning();

            $systemPrompt = $this->buildPrompt($task);
            $result = $this->callHermes($systemPrompt);

            if ($result === null) {
                $task->markError('Hermes tidak mengembalikan response');
                return;
            }

            $parsed = $this->parseResponse($result);

            if ($parsed === null) {
                $task->markError('Response Hermes bukan JSON valid: ' . substr($result, 0, 200));
                return;
            }

            $task->markDone($parsed);
            $this->saveToKnowledgeBase($task, $parsed);
        } catch (\Throwable $e) {
            Log::error('[Hermes] Task error: ' . $e->getMessage(), [
                'task_id' => $task->id,
                'trace'   => $e->getTraceAsString(),
            ]);
            $task->markError($e->getMessage());
        }

        // Pancarkan event selesai (done/error) — listener kirim notifikasi Telegram.
        if ($task->isFinished()) {
            HermesTaskCompleted::dispatch($task);
        }
    }

    /**
     * Build prompt yang dikirim ke Hermes.
     */
    private function buildPrompt(HermesTask $task): string
    {
        $goal = $task->goal;
        $url = $task->url ?: 'halaman saat ini';

        $ragSection = '';
        if (!empty($task->selected_rag) && is_array($task->selected_rag)) {
            $ragName = $task->selected_rag['name'] ?? '';
            $ragPrompt = $task->selected_rag['prompt'] ?? '';
            if ($ragName && $ragPrompt) {
                $ragSection = "\n\nTEMPLATE RAG \"{$ragName}\":\n\"{$ragPrompt}\"\n";
            }
        }

        return <<<PROMPT
Kamu adalah agent web automation. Jalankan task berikut di BROWSER.

TASK: {$goal}
TARGET URL: {$url}
{$ragSection}

=== ATURAN KRITIS ===

1. **GUNAKAN BROWSER TOOL** (browser_navigate, browser_click, browser_type, browser_select, browser_snapshot).
   - JANGAN pakai terminal untuk interaksi web.
   - JANGAN pakai action fiktif seperti "login", "fill_form", "submit_form".
   - Login = type field email + type field password + click tombol Masuk.
   - Isi form = type SATU PER SATU field, bukan "fill_form".

2. **SETIAP LANGKAH HARUS PAKAI BROWSER TOOL NYATA:**
   - browser_navigate: buka URL
   - browser_snapshot: ambil snapshot DOM (WAJIB sebelum klik/type)
   - browser_click: klik elemen (berdasarkan snapshot)
   - browser_type: ketik ke field (berdasarkan snapshot)
   - browser_select: pilih dropdown (berdasarkan snapshot)

3. **ALUR LOGIN (WAJIB):**
   a. browser_navigate ke /?page=login
   b. browser_snapshot → cari field email & password
   c. browser_type email → "admin@perpus.test"
   d. browser_type password → "admin123"
   e. browser_click tombol "Masuk"
   f. Tunggu 2 detik
   g. browser_snapshot → cek apakah sudah login:
      - Ada menu user / avatar? → LOGIN SUKSES
      - Masih ada form login? → LOGIN GAGAL → return {success: false, error: "login gagal"}

4. **ALUR TAMBAH BUKU (sesuai task):**
   a. browser_navigate ke /?page=books
   b. browser_snapshot → cari tombol "+ Tambah Buku"
   c. browser_click "+ Tambah Buku"
   d. Tunggu 1 detik (modal muncul)
   e. browser_snapshot → pastikan modal punya field: judul, penulis, isbn, kategori, tahun, stok, deskripsi
      - Kalau modal tidak muncul → return {success: false, error: "modal tidak muncul"}
   f. browser_type field JUDUL → isi sesuai task
   g. browser_type field PENULIS → isi sesuai task
   h. browser_type field ISBN → isi sesuai task
   i. browser_select dropdown KATEGORI → pilih sesuai task
   j. browser_type field TAHUN → isi sesuai task
   k. browser_type field STOK → isi sesuai task
   l. browser_type field DESKRIPSI → isi sesuai task
   m. browser_snapshot → pastikan semua field terisi (value tidak kosong)
   n. browser_click tombol "Simpan"
   o. Tunggu 2 detik
   p. browser_snapshot → VERIFIKASI:
      - Modal tertutup?
      - Buku muncul di list?
      - Ada notifikasi sukses?
   q. KALAU buku TIDAK muncul di list:
      - Cek apakah ada error validasi di form (browser_snapshot)
      - Kalau ada error → return {success: false, error: "<error dari form>"}
      - Kalau tidak ada error tapi buku tetap tidak muncul → return {success: false, error: "buku tidak muncul setelah submit"}

5. **JANGAN KLAIM BERHASIL TANPA BUKTI:**
   - "Berhasil" = buku benar-benar muncul di list setelah submit.
   - "result: ok" dari browser_click BUKAN berarti submit berhasil.
   - Kalau ragu, return {success: false}.

=== FORMAT RESPONSE (JSON ONLY) ===
{
  "message": "<ringkasan, sebutkan apakah verifikasi berhasil>",
  "finalUrl": "<URL akhir>",
  "success": true|false,
  "verification": {
    "loginSuccess": true|false,
    "modalOpened": true|false,
    "fieldsFilled": true|false,
    "submitSuccess": true|false,
    "bookInList": true|false
  },
  "error": "<error message kalau success: false>",
  "history": [
    { "action": "<browser_navigate|browser_click|browser_type|browser_select|browser_snapshot>", "target": "<target>", "result": "ok|error" }
  ]
}

Balas HANYA JSON.
PROMPT;
    }

    /**
     * Panggil Hermes API.
     */
    private function callHermes(string $prompt): ?string
    {
        $url = config('rpa.hermes.url');
        $key = config('rpa.hermes.key');
        $model = config('rpa.hermes.model');

        if (!$url || !$key) {
            Log::error('[Hermes] URL atau API key kosong');
            return null;
        }

        try {
            $response = Http::withOptions([
                'crypto_method' => STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT,
            ])
                ->withHeaders([
                    'Authorization' => 'Bearer ' . $key,
                    'Content-Type'  => 'application/json',
                    'User-Agent'    => 'Mozilla/5.0 (compatible; RPA-Backend/1.0)',
                ])
                ->timeout(600)
                ->post(rtrim($url, '/') . '/v1/chat/completions', [
                    'model'    => $model,
                    'messages' => [
                        ['role' => 'user', 'content' => $prompt],
                    ],
                    'stream' => false,
                ]);

            if (!$response->successful()) {
                Log::error('[Hermes] HTTP ' . $response->status() . ': ' . substr($response->body(), 0, 500));
                return null;
            }

            return $response->json('choices.0.message.content');
        } catch (\Throwable $e) {
            Log::error('[Hermes] Exception: ' . $e->getMessage());
            return null;
        }
    }

    /**
     * Parse response JSON dari Hermes.
     */
    private function parseResponse(string $raw): ?array
    {
        $clean = preg_replace('/```json\s*|\s*```/', '', $raw);
        $clean = trim($clean);

        $parsed = json_decode($clean, true);
        if (is_array($parsed)) return $parsed;

        if (preg_match('/\{[\s\S]*\}/', $clean, $m)) {
            $parsed = json_decode($m[0], true);
            if (is_array($parsed)) return $parsed;
        }

        return null;
    }

    /**
     * Simpan ke knowledge_base.
     * - user_id dari task (pemilik task).
     * - Jika task dari API/system (user_id null) → KB system (user_id null).
     */
    private function saveToKnowledgeBase(HermesTask $task, array $result): void
    {
        try {
            $domain = parse_url($task->url, PHP_URL_HOST) ?: 'unknown';
            $domain = strtolower(preg_replace('#^www\.#i', '', $domain));

            $goal = mb_substr(mb_strtolower(trim($task->goal)), 0, 255);
            $steps = $result['history'] ?? [];

            $userId = $task->user_id;

            if ($userId === null) {
                // System KB: validasi manual duplikat (karena NULL tidak di-enforce unique)
                $existing = KnowledgeBase::whereNull('user_id')
                    ->where('domain', $domain)
                    ->where('goal', $goal)
                    ->first();

                if ($existing) {
                    $existing->update(['steps' => $steps]);
                } else {
                    KnowledgeBase::create([
                        'user_id' => null,
                        'domain'  => $domain,
                        'goal'    => $goal,
                        'steps'   => $steps,
                    ]);
                }
            } else {
                // User KB: unique enforced
                KnowledgeBase::updateOrCreate(
                    ['user_id' => $userId, 'domain' => $domain, 'goal' => $goal],
                    ['steps' => $steps]
                );
            }

            Log::info('[Hermes] Saved to knowledge_base', [
                'user_id'     => $userId,
                'domain'      => $domain,
                'goal'        => $goal,
                'steps_count' => count($steps),
            ]);
        } catch (\Throwable $e) {
            Log::warning('[Hermes] Gagal simpan ke knowledge_base: ' . $e->getMessage());
        }
    }
}