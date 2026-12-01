<?php
// app/Services/Agents/PlaywrightAgent.php

namespace App\Services\Agents;

use App\Events\HermesTaskCompleted;
use App\Models\HermesTask;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Agent Playwright — service TERPISAH di workspace sendiri.
 * Kontrak lengkap: PLAYWRIGHT-AGENT.md (di root project ini).
 *
 * Alur:
 *  1. POST {base}/run        → service menerima task (202)
 *  2. Poll GET {base}/status → sampai done/error/cancelled (interval config)
 *  3. markDone / markError   → event HermesTaskCompleted terpicik oleh job utama
 *
 * Kalau PLAYWRIGHT_AGENT_URL belum diisi → task gagal cepat dengan pesan jelas.
 */
class PlaywrightAgent
{
    public function runTask(HermesTask $task): void
    {
        $base = rtrim((string) config('rpa.playwright.url'), '/');

        if ($base === '') {
            $task->markError(
                'Agent Playwright belum dikonfigurasi: isi PLAYWRIGHT_AGENT_URL (dan PLAYWRIGHT_AGENT_KEY) di .env. '
                . 'Kontrak lengkap ada di PLAYWRIGHT-AGENT.md.'
            );
            HermesTaskCompleted::dispatch($task);
            return;
        }

        try {
            $task->markRunning();

            // 1. Kirim task ke service Playwright
            $run = Http::withToken((string) config('rpa.playwright.key'))
                ->timeout(30)
                ->post("{$base}/run", [
                    'task_id'      => $task->id,
                    'goal'         => $task->goal,
                    'url'          => $task->url,
                    'personality'  => $task->personality ?? 'profesional',
                    'model'        => $task->model,   // model LLM pilihan user (null = default service)
                    'selected_rag' => $task->selected_rag,
                ]);

            if (!$run->successful()) {
                $task->markError('Playwright agent menolak task (HTTP ' . $run->status() . '): ' . substr($run->body(), 0, 300));
                HermesTaskCompleted::dispatch($task);
                return;
            }

            // 2. Poll status sampai selesai / habis waktu
            $deadline = now()->addSeconds((int) config('rpa.playwright.timeout', 600));
            $interval = max(1, (int) config('rpa.playwright.poll_interval', 3));

            while (now()->lt($deadline)) {
                sleep($interval);

                $status = Http::withToken((string) config('rpa.playwright.key'))
                    ->timeout(15)
                    ->get("{$base}/status", ['task_id' => $task->id]);

                if (!$status->successful()) {
                    continue; // transien — coba lagi sampai deadline
                }

                $payload = $status->json();
                $remoteStatus = $payload['status'] ?? 'running';

                if (isset($payload['progress']) && is_array($payload['progress'])) {
                    $task->updateProgress($payload['progress']);
                }

                if ($remoteStatus === 'done') {
                    $task->markDone($payload['result'] ?? ['message' => 'Task Playwright selesai.']);
                    HermesTaskCompleted::dispatch($task);
                    return;
                }

                if ($remoteStatus === 'error') {
                    $task->markError((string) ($payload['error'] ?? 'Unknown error dari Playwright agent'));
                    HermesTaskCompleted::dispatch($task);
                    return;
                }

                if ($remoteStatus === 'cancelled') {
                    $task->update(['status' => 'cancelled', 'completed_at' => now()]);
                    HermesTaskCompleted::dispatch($task);
                    return;
                }
            }

            // Timeout → coba batalkan di sisi service (fire-and-forget)
            $this->requestCancel($base, $task->id);
            $task->markError('Task Playwright melebihi batas waktu ' . config('rpa.playwright.timeout') . ' detik.');
            HermesTaskCompleted::dispatch($task);
        } catch (\Throwable $e) {
            Log::error('[Playwright] Task error: ' . $e->getMessage(), [
                'task_id' => $task->id,
            ]);
            $task->markError('Playwright agent: ' . $e->getMessage());
            HermesTaskCompleted::dispatch($task);
        }
    }

    /**
     * Minta service Playwright membatalkan task (dipanggil saat timeout).
     */
    public function requestCancel(string $base, string $taskId): void
    {
        try {
            Http::withToken((string) config('rpa.playwright.key'))
                ->timeout(10)
                ->post("{$base}/cancel", ['task_id' => $taskId]);
        } catch (\Throwable $e) {
            Log::warning('[Playwright] Gagal kirim cancel: ' . $e->getMessage());
        }
    }
}
