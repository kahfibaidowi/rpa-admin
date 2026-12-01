<?php
// app/Services/Telegram/TelegramCommandHandler.php

namespace App\Services\Telegram;

use App\Jobs\RunHermesTaskJob;
use App\Models\HermesTask;
use App\Models\Rag;
use App\Models\TelegramLink;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use RuntimeException;

class TelegramCommandHandler
{
    /** RAG per halaman inline keyboard */
    private const PER_PAGE = 8;

    public function __construct(
        private TelegramNotifier $notifier,
        private TelegramLinkService $linkService,
    ) {
    }

    /**
     * Entry point dari webhook. Dispatch berdasarkan command / callback.
     */
    public function handle(array $update): void
    {
        $message = $update['message'] ?? null;
        $callback = $update['callback_query'] ?? null;

        // ── Command /text message ─────────────────────────────
        if (is_array($message) && isset($message['chat']['id'])) {
            $chatId = (string) $message['chat']['id'];
            $from = $message['from'] ?? [];
            $text = trim((string) ($message['text'] ?? ''));

            if ($text === '' || ! str_starts_with($text, '/')) {
                return; // text biasa diabaikan
            }

            $parts = preg_split('/\s+/', $text) ?: [];
            $command = strtolower($parts[0] ?? '');
            $arg = $parts[1] ?? null;

            match (true) {
                str_starts_with($command, '/start') => $this->handleStart($chatId, $text, $from),
                str_starts_with($command, '/run') => $this->handleRun($chatId),
                str_starts_with($command, '/status') => $this->handleStatus($chatId),
                str_starts_with($command, '/help') => $this->handleHelp($chatId),
                default => $this->notifier->send(
                    $chatId,
                    "Perintah tidak dikenal. Kirim /help untuk melihat daftar perintah."
                ),
            };

            return;
        }

        // ── Callback (inline keyboard) ────────────────────────
        if (is_array($callback)) {
            $callbackId = (string) ($callback['id'] ?? '');
            $chatId = (string) ($callback['message']['chat']['id'] ?? '');
            $data = (string) ($callback['data'] ?? '');

            if ($chatId === '' || $data === '') {
                return;
            }

            // Acknowledge agar spinner di client berhenti.
            $this->notifier->answerCallback($callbackId);

            match (true) {
                $data === 'noop' => null,
                $data === 'back_to_domain' => $this->handleCallbackBackToDomain($chatId),
                $data === 'cancel_run' => $this->handleCallbackCancel($chatId),
                str_starts_with($data, 'domain_page:') => $this->handleCallbackDomainPage($chatId, (int) substr($data, 12)),
                str_starts_with($data, 'domain:') => $this->handleCallbackDomain($chatId, (int) substr($data, 7)),
                str_starts_with($data, 'rag_page:') => $this->handleCallbackRagPage($chatId, (int) substr($data, 9)),
                str_starts_with($data, 'confirm_run:') => $this->handleCallbackConfirmRun($chatId, (int) substr($data, 12)),
                str_starts_with($data, 'rag:') => $this->handleCallbackRag($chatId, (int) substr($data, 4)),
                default => null,
            };
        }
    }

    // ─────────────────────────────────────────────────────────
    // Commands
    // ─────────────────────────────────────────────────────────

    private function handleStart(string $chatId, string $text, array $from): void
    {
        // /start <token> → linking dari web
        $parts = preg_split('/\s+/', $text) ?: [];
        $token = trim($parts[1] ?? '');

        if ($token !== '') {
            $user = $this->linkService->consumeToken($token);

            if (! $user) {
                $this->notifier->send($chatId, "⚠️ Token tidak valid atau sudah kadaluarsa. Buat token baru di web: Profil → tab Telegram.");
                return;
            }

            // Telegram khusus role user — admin tidak bisa menghubungkan bot.
            if ($user->isAdmin()) {
                $this->notifier->send($chatId, "⚠️ Telegram hanya tersedia untuk role user. Akun admin tidak bisa menghubungkan bot.");
                return;
            }

            try {
                $this->linkService->linkUser($user->id, $chatId, $from['username'] ?? null);
            } catch (RuntimeException $e) {
                $this->notifier->send($chatId, "⚠️ {$e->getMessage()}");
                return;
            }

            $this->notifier->send(
                $chatId,
                "✅ Berhasil terhubung sebagai {$user->name}!\n\nKirim /run untuk menjalankan automation, /help untuk bantuan."
            );
            return;
        }

        $user = $this->userFromChat($chatId);

        if ($user) {
            // Segarkan username Telegram bila berubah (mis. user baru set @username).
            $username = $from['username'] ?? null;
            $link = TelegramLink::where('chat_id', $chatId)->first();

            if ($link && $link->username !== $username) {
                $link->update(['username' => $username]);
            }

            $this->notifier->send(
                $chatId,
                "👋 Hai, {$user->name}! Akun sudah terhubung.\n\nKirim /run untuk memilih automation, /status untuk cek task terakhir."
            );
            return;
        }

        $this->notifier->send(
            $chatId,
            "👋 Hai! Akun Telegram ini belum terhubung.\n\nHubungkan dulu via web: buka rpa-admin → Profil → tab Telegram → \"Hubungkan Telegram\", lalu klik link yang muncul.\n\nSetelah terhubung, kirim /run di sini untuk menjalankan automation."
        );
    }

    private function handleRun(string $chatId): void
    {
        $user = $this->userFromChat($chatId);

        if (! $user) {
            $this->notifier->send($chatId, $this->notLinkedMessage());
            return;
        }

        if ($this->rejectIfBusy($chatId, $user->id)) {
            return;
        }

        $domains = $this->accessibleDomains($user->id);

        if ($domains === []) {
            $this->notifier->send($chatId, "Kamu belum punya RAG aktif. Buat/aktifkan RAG milikmu dulu di web, lalu kirim /run lagi.");
            return;
        }

        $this->setState($chatId, ['phase' => 'select_domain', 'domains' => $domains]);

        $this->sendDomainKeyboard($chatId, $domains, 1);
    }

    private function handleStatus(string $chatId): void
    {
        $user = $this->userFromChat($chatId);

        if (! $user) {
            $this->notifier->send($chatId, $this->notLinkedMessage());
            return;
        }

        $task = HermesTask::where('user_id', $user->id)
            ->orderByDesc('created_at')
            ->first();

        if (! $task) {
            $this->notifier->send($chatId, "Belum ada task. Kirim /run untuk menjalankan automation pertama.");
            return;
        }

        $goal = mb_substr($task->goal ?? '', 0, 80);

        $lines = [
            "{$this->statusEmoji($task->status)} Status: {$task->status}",
            'ID: ' . $task->id,
        ];

        if ($goal !== '') {
            $lines[] = "Goal: {$goal}";
        }

        $lines[] = 'Waktu: ' . optional($task->created_at)->timezone(config('app.timezone'))->format('d M Y H:i');

        if ($task->isFinished() && $task->started_at && $task->completed_at) {
            $lines[] = 'Durasi: ' . $this->duration($task->started_at->getTimestamp(), $task->completed_at->getTimestamp());
        }

        if ($task->status === 'error' && $task->error) {
            $lines[] = 'Error: ' . mb_substr($task->error, 0, 120);
        }

        $this->notifier->send($chatId, implode("\n", $lines));
    }

    private function handleHelp(string $chatId): void
    {
        $this->notifier->send($chatId, implode("\n", [
            '📖 Daftar perintah:',
            '',
            '/run — jalankan automation (pilih domain & RAG)',
            '/status — status task terakhir',
            '/help — bantuan',
            '',
            'Konfigurasi (link/unlink) hanya bisa dari web: Profil → Telegram.',
        ]));
    }

    // ─────────────────────────────────────────────────────────
    // Callbacks — inline keyboard
    // ─────────────────────────────────────────────────────────

    private function handleCallbackDomainPage(string $chatId, int $page): void
    {
        $state = $this->getState($chatId);
        $domains = $state['domains'] ?? [];

        if ($domains === []) {
            $this->notifier->send($chatId, "Sesi kadaluarsa. Kirim /run lagi.");
            return;
        }

        $this->sendDomainKeyboard($chatId, $domains, $page);
    }

    private function handleCallbackDomain(string $chatId, int $index): void
    {
        $state = $this->getState($chatId);
        $domains = $state['domains'] ?? [];

        if (! isset($domains[$index])) {
            $this->notifier->send($chatId, "Sesi kadaluarsa. Kirim /run lagi.");
            return;
        }

        $user = $this->userFromChat($chatId);

        if (! $user) {
            $this->notifier->send($chatId, $this->notLinkedMessage());
            return;
        }

        $domain = $domains[$index];

        $this->setState($chatId, [
            'phase'   => 'select_rag',
            'domains' => $domains,
            'domain'  => $domain,
        ]);

        $this->sendRagKeyboard($chatId, $user->id, $domain, 1);
    }

    private function handleCallbackRagPage(string $chatId, int $page): void
    {
        $state = $this->getState($chatId);
        $domain = $state['domain'] ?? null;
        $user = $this->userFromChat($chatId);

        if ($domain === null || ! $user) {
            $this->notifier->send($chatId, "Sesi kadaluarsa. Kirim /run lagi.");
            return;
        }

        $this->sendRagKeyboard($chatId, $user->id, $domain, $page);
    }

    private function handleCallbackBackToDomain(string $chatId): void
    {
        $state = $this->getState($chatId);
        $domains = $state['domains'] ?? [];

        if ($domains === []) {
            $this->notifier->send($chatId, "Sesi kadaluarsa. Kirim /run lagi.");
            return;
        }

        $this->setState($chatId, ['phase' => 'select_domain', 'domains' => $domains]);

        $this->sendDomainKeyboard($chatId, $domains, (int) ($state['domain_page'] ?? 1));
    }

    private function handleCallbackRag(string $chatId, int $ragId): void
    {
        $user = $this->userFromChat($chatId);

        if (! $user) {
            $this->notifier->send($chatId, $this->notLinkedMessage());
            return;
        }

        if ($this->rejectIfBusy($chatId, $user->id)) {
            return;
        }

        $rag = $this->accessibleRags($user->id)->find($ragId);

        if (! $rag) {
            $this->notifier->send($chatId, "RAG tidak tersedia atau tidak aktif.");
            return;
        }

        $this->setState($chatId, [
            'phase'   => 'confirm',
            'rag_id'  => $rag->id,
            'domains' => $this->getState($chatId)['domains'] ?? [],
            'domain'  => $rag->domain,
        ]);

        $description = $rag->description ? mb_substr($rag->description, 0, 200) : '—';

        $this->notifier->send(
            $chatId,
            "🤖 Konfirmasi Automation\n\nNama: {$rag->name}\nDomain: {$rag->domain}\nDeskripsi: {$description}",
            [
                'inline_keyboard' => [
                    [['text' => '✅ Ya, jalankan', 'callback_data' => "confirm_run:{$rag->id}"]],
                    [['text' => '❌ Batal', 'callback_data' => 'cancel_run']],
                ],
            ]
        );
    }

    private function handleCallbackConfirmRun(string $chatId, int $ragId): void
    {
        $user = $this->userFromChat($chatId);

        if (! $user) {
            $this->notifier->send($chatId, $this->notLinkedMessage());
            return;
        }

        if ($this->rejectIfBusy($chatId, $user->id)) {
            return;
        }

        $rag = $this->accessibleRags($user->id)->find($ragId);

        if (! $rag) {
            $this->notifier->send($chatId, "RAG tidak tersedia atau tidak aktif.");
            $this->clearState($chatId);
            return;
        }

        $url = $this->buildUrlFromDomain($rag->domain);

        if ($url === '') {
            $this->notifier->send($chatId, "Domain RAG \"{$rag->name}\" tidak valid: {$rag->domain}");
            return;
        }

        $taskId = HermesTask::generateId();

        HermesTask::create([
            'id'               => $taskId,
            'user_id'          => $user->id,
            'goal'             => $rag->prompt,
            'url'              => $url,
            'personality'      => 'profesional',
            'selected_rag'     => [
                'id'     => $rag->id,
                'name'   => $rag->name,
                'prompt' => $rag->prompt,
                'owner'  => $rag->user_id === null ? 'global' : $rag->user?->name,
            ],
            'status'           => 'queued',
            'source'           => 'telegram',
            'telegram_chat_id' => $chatId,
        ]);

        RunHermesTaskJob::dispatch($taskId);

        // Task aktif → tandai busy sampai notifikasi selesai menghapusnya.
        Cache::put("telegram_busy:{$chatId}", true, now()->addHours(4));
        $this->clearState($chatId);

        $this->notifier->send($chatId, "🚀 Task dimulai (id: {$taskId}).\n\nKirim /status untuk cek progres.");
    }

    private function handleCallbackCancel(string $chatId): void
    {
        $this->clearState($chatId);
        $this->notifier->send($chatId, "❌ Dibatalkan.");
    }

    // ─────────────────────────────────────────────────────────
    // Helpers — akses data
    // ─────────────────────────────────────────────────────────

    private function userFromChat(string $chatId): ?User
    {
        $link = TelegramLink::where('chat_id', $chatId)->first();

        return $link?->user;
    }

    private function notLinkedMessage(): string
    {
        return "⚠️ Akun Telegram ini belum terhubung.\n\nHubungkan via web: Profil → tab Telegram → \"Hubungkan Telegram\".";
    }

    /**
     * RAG yang bisa dijalankan via bot: HANYA milik user sendiri (bukan global)
     * dan harus aktif. Telegram memang khusus role user.
     */
    private function accessibleRags(int $userId)
    {
        return Rag::query()
            ->where('is_active', 1)
            ->where('user_id', $userId);
    }

    private function accessibleDomains(int $userId): array
    {
        return $this->accessibleRags($userId)
            ->select('domain')
            ->distinct()
            ->orderBy('domain')
            ->pluck('domain')
            ->all();
    }

    private function activeTask(int $userId): ?HermesTask
    {
        return HermesTask::where('user_id', $userId)
            ->whereIn('status', ['queued', 'running'])
            ->orderByDesc('created_at')
            ->first();
    }

    /**
     * Task aktif → spam diabaikan: balas sekali (saat flag belum ada), lalu diam.
     */
    private function rejectIfBusy(string $chatId, int $userId): bool
    {
        $active = $this->activeTask($userId);

        if (! $active) {
            return false;
        }

        $busyKey = "telegram_busy:{$chatId}";

        if (Cache::has($busyKey)) {
            return true; // sudah pernah dibalas → diam
        }

        Cache::put($busyKey, true, now()->addHours(4));

        $this->notifier->send(
            $chatId,
            "⏳ Masih ada task aktif ({$active->status}, id: {$active->id}). Tunggu sampai selesai — notifikasi akan dikirim ke sini."
        );

        return true;
    }

    // ─────────────────────────────────────────────────────────
    // Helpers — keyboard & state
    // ─────────────────────────────────────────────────────────

    private function sendDomainKeyboard(string $chatId, array $domains, int $page): void
    {
        [$rows, $page, $pages] = $this->paginateRows(
            array_map(fn (string $domain) => ['text' => $domain, 'callback_data' => null], $domains),
            fn (array $item, int $index) => ['text' => $item['text'], 'callback_data' => "domain:{$index}"],
            fn (int $p) => "domain_page:{$p}",
            $page
        );

        $this->setState($chatId, array_merge($this->getState($chatId) ?? [], [
            'phase'       => 'select_domain',
            'domains'     => $domains,
            'domain_page' => $page,
        ]));

        $this->notifier->send($chatId, "🌐 Pilih domain:", ['inline_keyboard' => $rows]);
    }

    private function sendRagKeyboard(string $chatId, int $userId, string $domain, int $page): void
    {
        $rags = $this->accessibleRags($userId)
            ->where('domain', $domain)
            ->orderBy('name')
            ->get(['id', 'name']);

        if ($rags->isEmpty()) {
            $this->notifier->send($chatId, "Tidak ada RAG aktif untuk domain {$domain}.", [
                'inline_keyboard' => [
                    [['text' => '« Kembali', 'callback_data' => 'back_to_domain']],
                ],
            ]);
            return;
        }

        $items = $rags->map(fn ($rag) => ['id' => $rag->id, 'text' => $rag->name])->values()->all();

        [$rows, $page, $pages] = $this->paginateRows(
            $items,
            fn (array $item, int $index) => ['text' => $item['text'], 'callback_data' => "rag:{$item['id']}"],
            fn (int $p) => "rag_page:{$p}",
            $page,
            [['text' => '« Kembali', 'callback_data' => 'back_to_domain']]
        );

        $this->notifier->send($chatId, "📋 Pilih RAG untuk {$domain}:", ['inline_keyboard' => $rows]);
    }

    /**
     * Bangun rows inline keyboard dengan pagination 8 item/halaman.
     * $renderButton(item, absoluteIndex) → tombol; $pageCallback(page) → callback navigasi.
     * $extraRow = baris tambahan (mis. « Kembali) di bawah nav.
     *
     * @return array{0: array, 1: int, 2: int} rows, halaman efektif, total halaman
     */
    private function paginateRows(array $items, callable $renderButton, callable $pageCallback, int $page = 1, array $extraRow = []): array
    {
        $total = count($items);
        $pages = max(1, (int) ceil($total / self::PER_PAGE));
        $page = min(max(1, $page), $pages);

        $rows = [];
        foreach (array_slice($items, ($page - 1) * self::PER_PAGE, self::PER_PAGE) as $i => $item) {
            $rows[] = [$renderButton($item, ($page - 1) * self::PER_PAGE + $i)];
        }

        $nav = [];
        if ($page > 1) {
            $nav[] = ['text' => '«', 'callback_data' => $pageCallback($page - 1)];
        }
        $nav[] = ['text' => "{$page}/{$pages}", 'callback_data' => 'noop'];
        if ($page < $pages) {
            $nav[] = ['text' => '»', 'callback_data' => $pageCallback($page + 1)];
        }
        $rows[] = $nav;

        if ($extraRow !== []) {
            $rows[] = $extraRow;
        }

        return [$rows, $page, $pages];
    }

    // ─────────────────────────────────────────────────────────
    // Helpers — kecil
    // ─────────────────────────────────────────────────────────

    private function getState(string $chatId): ?array
    {
        return Cache::get("telegram_state:{$chatId}");
    }

    private function setState(string $chatId, array $state): void
    {
        Cache::put("telegram_state:{$chatId}", $state, now()->addMinutes(15));
    }

    private function clearState(string $chatId): void
    {
        Cache::forget("telegram_state:{$chatId}");
    }

    private function buildUrlFromDomain(string $domain): string
    {
        $domain = trim($domain);

        if ($domain === '') {
            return '';
        }

        $clean = preg_replace('#^https?://#i', '', $domain);
        $clean = rtrim($clean, '/');

        if ($clean === '' || (! str_contains($clean, '.') && $clean !== 'localhost')) {
            return '';
        }

        return 'https://' . $clean;
    }

    private function statusEmoji(string $status): string
    {
        return match ($status) {
            'queued'    => '⏳',
            'running'   => '🔄',
            'done'      => '✅',
            'error'     => '❌',
            'cancelled' => '⏹️',
            default     => '•',
        };
    }

    private function duration(int $startTs, int $endTs): string
    {
        $totalSec = max(0, $endTs - $startTs);

        if ($totalSec < 60) {
            return "{$totalSec}s";
        }

        $m = intdiv($totalSec, 60);
        $s = $totalSec % 60;

        return "{$m}m {$s}s";
    }
}
