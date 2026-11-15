<?php
// app/Services/Llm/GeminiTtsClient.php

namespace App\Services\Llm;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class GeminiTtsClient
{
    private const ALLOWED_VOICES = [
        'Kore', 'Aoede', 'Leda', 'Callirrhoe', 'Autonoe',
        'Achernar', 'Despina', 'Erinome', 'Laomedeia',
        'Vindemiatrix', 'Sulafat', 'Pulcherrima',
    ];

    private const MAX_TEXT_CHARS = 500;

    /**
     * Generate TTS via Gemini.
     *
     * @return array{audioBase64: string, mimeType: string, sampleRate: int}|null
     */
    public function tts(string $text, string $voice = 'Kore'): ?array
    {
        $apiKey = config('rpa.gemini.key');
        $model  = config('rpa.gemini.tts_model');
        $baseUrl = config('rpa.gemini.tts_url');

        if (!$apiKey) {
            Log::error('[Gemini] API key kosong');
            return null;
        }

        if (!in_array($voice, self::ALLOWED_VOICES, true)) {
            $voice = 'Kore';
        }

        $text = trim(substr($text, 0, self::MAX_TEXT_CHARS));

        if ($text === '') {
            Log::warning('[Gemini] Text kosong setelah trim');
            return null;
        }

        $url = $baseUrl . $model . ':generateContent?key=' . $apiKey;

        $body = [
            'contents' => [
                ['parts' => [['text' => $text]]],
            ],
            'generationConfig' => [
                'responseModalities' => ['AUDIO'],
                'speechConfig' => [
                    'voiceConfig' => [
                        'prebuiltVoiceConfig' => ['voiceName' => $voice],
                    ],
                ],
            ],
        ];

        try {
            $response = Http::withOptions([
                'crypto_method' => STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT,
            ])
                ->withHeaders([
                    'Content-Type' => 'application/json',
                    'User-Agent'   => 'Mozilla/5.0 (compatible; RPA-Backend/1.0)',
                ])
                ->timeout(120)
                ->retry(2, 2000, function ($exception) {
                    return $exception instanceof \Illuminate\Http\Client\ConnectionException;
                })
                ->post($url, $body);

            if (!$response->successful()) {
                Log::error('[Gemini] TTS HTTP ' . $response->status() . ': ' . substr($response->body(), 0, 300));
                return null;
            }

            $data = $response->json();

            $inlineData = $data['candidates'][0]['content']['parts'][0]['inlineData'] ?? null;

            if (!$inlineData || !isset($inlineData['data'])) {
                Log::error('[Gemini] Tidak ada audio dalam response');
                return null;
            }

            $mimeType = $inlineData['mimeType'] ?? 'audio/L16;rate=24000';
            preg_match('/rate=(\d+)/', $mimeType, $matches);
            $sampleRate = isset($matches[1]) ? (int) $matches[1] : 24000;

            return [
                'audioBase64' => $inlineData['data'],
                'mimeType'    => $mimeType,
                'sampleRate'  => $sampleRate,
            ];
        } catch (\Throwable $e) {
            Log::error('[Gemini] TTS exception: ' . $e->getMessage());
            return null;
        }
    }
}