<?php
// app/Http/Controllers/Api/TtsController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\Llm\GeminiTtsClient;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class TtsController extends Controller
{
    public function __construct(private GeminiTtsClient $client)
    {
    }

    public function generate(Request $request)
    {
        try {
            $text = trim((string) $request->input('text', ''));
            $voice = (string) $request->input('voice', 'Kore');

            if ($text === '') {
                return response()->json(['error' => 'Missing text'], 400);
            }

            $result = $this->client->tts($text, $voice);

            if ($result === null) {
                return response()->json(['error' => 'Gemini TTS gagal'], 500);
            }

            return response()->json([
                'status'      => 'success',
                'audioBase64' => $result['audioBase64'],
                'mimeType'    => $result['mimeType'],
                'sampleRate'  => $result['sampleRate'],
            ]);
        } catch (\Throwable $e) {
            Log::error('[tts] ' . $e->getMessage(), [
                'file' => $e->getFile(),
                'line' => $e->getLine(),
            ]);
            return response()->json(['error' => 'Internal server error'], 500);
        }
    }
}