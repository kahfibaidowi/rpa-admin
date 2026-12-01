<?php
// routes/api.php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\NextStepController;
use App\Http\Controllers\Api\KnowledgeBaseController;
use App\Http\Controllers\Api\TtsController;
use App\Http\Controllers\Api\HermesController;
use App\Http\Controllers\Api\TelegramWebhookController;
use App\Http\Controllers\Api\PingController;
use App\Http\Controllers\Api\UserInfoController;

// ⭐ Telegram webhook (auth via secret header, bukan api.token)
Route::post('telegram/webhook', TelegramWebhookController::class);

Route::middleware('api.token')->group(function () {
    // ⭐ Test koneksi + identitas auth
    Route::get('/ping', PingController::class);

    // ⭐ Info profil user pemilik API key
    Route::get('/user', UserInfoController::class);

    // ⭐ Extension endpoints
    Route::post('/next_step', [NextStepController::class, 'handle']);
    Route::post('/save_kb', [KnowledgeBaseController::class, 'store']);
    Route::post('/tts', [TtsController::class, 'generate']);

    // ℹ️ RAG list untuk extension pindah ke routes/web.php (grup hybrid.auth):
    //    GET /api/rags + GET /api/rags/type/domains menerima session ATAU X-API-Token.

    // ⭐ Hermes endpoints
    Route::post('/run_hermes', [HermesController::class, 'run']);
    Route::get('/hermes_status', [HermesController::class, 'status']);
    Route::post('/hermes_cancel', [HermesController::class, 'cancel']);
});

// ℹ️ Manajemen Extension Key ada di routes/web.php (grup /api, session auth):
//    GET / POST /api/extension-keys, DELETE /api/extension-keys/{id}
//    — jangan duplikat di sini (sebelumnya menunjuk class yang tidak ada → route:list fatal).