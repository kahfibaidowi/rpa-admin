<?php
// config/rpa.php

return [
    /*
    |--------------------------------------------------------------------------
    | API Token (untuk extension)
    |--------------------------------------------------------------------------
    */
    'api_token' => env('API_TOKEN'),

    /*
    |--------------------------------------------------------------------------
    | LLM Provider — Sumopod (OpenAI-compatible)
    |--------------------------------------------------------------------------
    */
    'sumopod' => [
        'url'   => env('SUMOPOD_URL', 'https://ai.sumopod.com/v1/chat/completions'),
        'key'   => env('SUMOPOD_API_KEY'),
        'model' => env('SUMOPOD_MODEL', 'deepseek-v4-flash'),
    ],

    /*
    |--------------------------------------------------------------------------
    | Gemini TTS
    |--------------------------------------------------------------------------
    */
    'gemini' => [
        'key'       => env('GEMINI_API_KEY'),
        'tts_model' => env('GEMINI_TTS_MODEL', 'gemini-2.5-flash-preview-tts'),
        'tts_url'   => env('GEMINI_TTS_URL', 'https://generativelanguage.googleapis.com/v1beta/models/'),
    ],

    /*
    |--------------------------------------------------------------------------
    | Hermes Agent (Nous Research)
    |--------------------------------------------------------------------------
    */
    'hermes' => [
        'url'   => env('HERMES_URL', 'http://127.0.0.1:8642'),
        'key'   => env('HERMES_API_KEY'),
        'model' => env('HERMES_MODEL', 'hermes-agent'),
    ],

    /*
    |--------------------------------------------------------------------------
    | LLM Settings
    |--------------------------------------------------------------------------
    */
    'llm' => [
        'temperature'          => 0,          // 0 = deterministic
        'max_history'          => 20,         // max history dikirim ke LLM
        'max_dom_chars'        => 100000,     // max DOM chars
        'time_cap_seconds'     => 600,        // 10 menit
        'max_rag_prompt_chars' => 2000,       // max panjang prompt RAG
    ],

    /*
    |--------------------------------------------------------------------------
    | Feature Flags
    |--------------------------------------------------------------------------
    */
    'test_api_enabled' => env('TEST_API') === 'enabled',
];