<?php
// routes/api.php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\NextStepController;
use App\Http\Controllers\Api\RagController;
use App\Http\Controllers\Api\KnowledgeBaseController;
use App\Http\Controllers\Api\TtsController;
use App\Http\Controllers\Api\HermesController;
use App\Http\Controllers\Api\TelegramWebhookController;

// ⭐ Telegram webhook (auth via secret header, bukan api.token)
Route::post('telegram/webhook', TelegramWebhookController::class);

Route::middleware('api.token')->group(function () {
    // ⭐ Extension endpoints
    Route::post('/next_step', [NextStepController::class, 'handle']);
    Route::post('/save_kb', [KnowledgeBaseController::class, 'store']);
    Route::post('/tts', [TtsController::class, 'generate']);

    // ⭐ RAG management
    Route::get('/rags', [RagController::class, 'index']);          // list (filter domain via query)
    Route::post('/rags', [RagController::class, 'store']);         // create/update
    Route::post('/rags/{rag}/toggle', [RagController::class, 'toggle']);
    Route::delete('/rags/{rag}', [RagController::class, 'destroy']);

    // ⭐ Hermes endpoints
    Route::post('/run_hermes', [HermesController::class, 'run']);
    Route::get('/hermes_status', [HermesController::class, 'status']);
    Route::post('/hermes_cancel', [HermesController::class, 'cancel']);
});