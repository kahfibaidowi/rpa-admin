<?php
// app/Listeners/NotifyTelegramOnTaskCompleted.php

namespace App\Listeners;

use App\Events\HermesTaskCompleted;
use App\Services\Telegram\TelegramNotifier;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Support\Facades\Cache;

class NotifyTelegramOnTaskCompleted implements ShouldQueue
{
    public function handle(HermesTaskCompleted $event): void
    {
        $task = $event->task;

        // Notifikasi hanya untuk task yang dijalankan dari Telegram
        if ($task->source !== 'telegram' || ! $task->telegram_chat_id) {
            return;
        }

        $chatId = (string) $task->telegram_chat_id;
        $notifier = app(TelegramNotifier::class);

        $keyboard = null;
        $ragId = is_array($task->selected_rag) ? ($task->selected_rag['id'] ?? null) : null;

        switch ($task->status) {
            case 'done':
                $message = (string) ($task->result['message'] ?? 'Task selesai.');
                $finalUrl = $task->result['finalUrl'] ?? $task->url;

                $text = "✅ Selesai: {$message}";
                if ($finalUrl) {
                    $text .= "\n{$finalUrl}";
                }

                // Tombol "Jalankan lagi" (callback rag:<id>) jika RAG masih diketahui
                if ($ragId) {
                    $keyboard = [
                        'inline_keyboard' => [
                            [['text' => '🔁 Jalankan lagi', 'callback_data' => "rag:{$ragId}"]],
                        ],
                    ];
                }
                break;

            case 'error':
                $text = '❌ Gagal: ' . mb_substr((string) ($task->error ?? 'unknown error'), 0, 300);
                break;

            case 'cancelled':
                $text = '⏹️ Dibatalkan.';
                break;

            default:
                return; // queued/running bukan "completed"
        }

        $notifier->send($chatId, $text, $keyboard);

        // Task selesai → buka blokir busy untuk chat ini.
        Cache::forget("telegram_busy:{$chatId}");
    }
}
