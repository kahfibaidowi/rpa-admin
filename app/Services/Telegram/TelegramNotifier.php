<?php
// app/Services/Telegram/TelegramNotifier.php

namespace App\Services\Telegram;

use DefStudio\Telegraph\Facades\Telegraph as TelegraphFacade;
use DefStudio\Telegraph\Models\TelegraphChat;
use Illuminate\Support\Facades\Log;

class TelegramNotifier
{
    /**
     * Kirim pesan ke chat Telegram (opsional dengan inline keyboard).
     * Error (termasuk 403 bot di-block) hanya di-log, tidak retry.
     */
    public function send(string $chatId, string $message, ?array $keyboard = null): void
    {
        try {
            $telegraph = TelegraphFacade::bot($this->token())
                ->chat(TelegraphChat::make(['chat_id' => (string) $chatId]))
                ->message($message);

            if ($keyboard !== null) {
                $telegraph = $telegraph->withData('reply_markup', $keyboard);
            }

            $response = $telegraph->send();

            if (! $response->telegraphOk()) {
                Log::warning('[Telegram] Gagal kirim pesan', [
                    'chat_id' => $chatId,
                ]);
            }
        } catch (\Throwable $e) {
            // Contoh: 403 "bot was blocked by the user" — cukup log, jangan retry.
            Log::warning('[Telegram] Exception kirim pesan: ' . $e->getMessage(), [
                'chat_id' => $chatId,
            ]);
        }
    }

    /**
     * Acknowledge callback query (hentikan spinner di client Telegram).
     */
    public function answerCallback(string $callbackId, string $text = ''): void
    {
        try {
            $telegraph = TelegraphFacade::bot($this->token())
                ->withEndpoint('answerCallbackQuery')
                ->withData('callback_query_id', $callbackId);

            if ($text !== '') {
                $telegraph = $telegraph->withData('text', $text);
            }

            $telegraph->send();
        } catch (\Throwable $e) {
            Log::warning('[Telegram] answerCallbackQuery gagal: ' . $e->getMessage());
        }
    }

    private function token(): string
    {
        $token = (string) config('services.telegram.token');

        if ($token === '') {
            throw new \RuntimeException('TELEGRAM_BOT_TOKEN belum dikonfigurasi.');
        }

        return $token;
    }
}
