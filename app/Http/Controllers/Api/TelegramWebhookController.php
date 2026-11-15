<?php
// app/Http/Controllers/Api/TelegramWebhookController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\Telegram\TelegramCommandHandler;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class TelegramWebhookController extends Controller
{
    /**
     * POST /api/telegram/webhook
     * Tanpa middleware api.token — auth via secret header Telegram.
     */
    public function __invoke(Request $request)
    {
        // Validasi secret header dari Telegram
        $secret = (string) config('services.telegram.webhook_secret');
        $header = (string) $request->header('X-Telegram-Bot-Api-Secret-Token', '');

        if ($secret === '' || ! hash_equals($secret, $header)) {
            abort(403, 'Invalid secret token.');
        }

        $update = $request->all();
        $updateId = $update['update_id'] ?? null;

        // Guard duplikat: Telegram retry → update yang sama di-skip
        if ($updateId !== null) {
            $key = "telegram_update:{$updateId}";

            if (Cache::has($key)) {
                return response()->json(['ok' => true]);
            }

            Cache::put($key, true, now()->addHour());
        }

        // Proses di queue agar webhook cepat merespons
        dispatch(fn () => app(TelegramCommandHandler::class)->handle($update));

        return response()->json(['ok' => true]);
    }
}
