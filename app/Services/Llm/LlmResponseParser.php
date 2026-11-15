<?php
// app/Services/Llm/LlmResponseParser.php

namespace App\Services\Llm;

use Illuminate\Support\Facades\Log;

class LlmResponseParser
{
    /**
     * Parse JSON dari raw LLM response.
     * Return array atau null kalau gagal.
     */
    public static function parse(string $raw): ?array
    {
        // Strip markdown code fences
        $clean = preg_replace('/```json\s*|\s*```/', '', $raw);
        $clean = trim($clean);

        // Direct parse
        $parsed = json_decode($clean, true);
        if (is_array($parsed)) {
            return $parsed;
        }

        // Fallback: cari JSON object pertama di dalam response
        if (preg_match('/\{[\s\S]*\}/', $clean, $m)) {
            $parsed = json_decode($m[0], true);
            if (is_array($parsed)) {
                return $parsed;
            }
        }

        return null;
    }

    /**
     * Parse dengan retry — kalau gagal, panggil LLM lagi dengan prompt lebih keras.
     *
     * @param string   $raw       Raw response pertama
     * @param callable $retryFn   function(string $extraInstruction): ?string
     */
    public static function parseWithRetry(string $raw, callable $retryFn): ?array
    {
        $parsed = self::parse($raw);
        if ($parsed !== null) {
            return $parsed;
        }

        Log::warning('[LLMParser] Parse gagal, retry. Raw: ' . substr($raw, 0, 300));

        // Retry dengan instruksi lebih keras
        $retryRaw = $retryFn('Balas HANYA JSON mentah tanpa penjelasan, tanpa markdown, tanpa teks lain.');
        if ($retryRaw === null) {
            return null;
        }

        return self::parse($retryRaw);
    }
}