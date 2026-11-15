<?php
// app/Services/Llm/SumopodClient.php

namespace App\Services\Llm;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class SumopodClient
{
    /**
     * Panggil Sumopod chat completion.
     * Return raw string content dari LLM, atau null kalau gagal.
     */
    public function chat(string $systemPrompt, string $userMessage, float $temperature = 0): ?string
    {
        $url = config('rpa.sumopod.url');
        $key = config('rpa.sumopod.key');
        $model = config('rpa.sumopod.model');

        if (!$url || !$key) {
            Log::error('[Sumopod] URL atau API key belum dikonfigurasi');
            return null;
        }

        try {
            $response = Http::withOptions([
                'crypto_method' => STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT,
            ])
            ->withHeaders([
                'Authorization' => 'Bearer ' . $key,
                'Content-Type'  => 'application/json',
            ])
                ->timeout(60)
                ->retry(2, 2000, function ($exception) {
                    // Retry hanya untuk error network/timeout
                    return $exception instanceof \Illuminate\Http\Client\ConnectionException;
                })
                ->post($url, [
                    'model'    => $model,
                    'messages' => [
                        ['role' => 'system', 'content' => $systemPrompt],
                        ['role' => 'user',   'content' => $userMessage],
                    ],
                    'temperature' => $temperature,
                    'response_format' => ['type' => 'json_object'],
                ]);

            if (!$response->successful()) {
                Log::error('[Sumopod] HTTP ' . $response->status() . ': ' . substr($response->body(), 0, 300));
                return null;
            }

            $content = $response->json('choices.0.message.content');

            if (!is_string($content) || $content === '') {
                Log::error('[Sumopod] Response kosong atau format tidak valid');
                return null;
            }

            return $content;
        } catch (\Throwable $e) {
            Log::error('[Sumopod] Exception: ' . $e->getMessage());
            return null;
        }
    }
}