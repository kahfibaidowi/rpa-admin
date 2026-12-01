<?php
// app/Http/Middleware/ApiTokenAuth.php

namespace App\Http\Middleware;

use App\Models\ExtensionKey;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class ApiTokenAuth
{
    public function handle(Request $request, Closure $next)
    {
        // ⭐ Handle CORS preflight (OPTIONS) tanpa auth
        if ($request->isMethod('OPTIONS')) {
            return response('', 204)
                ->header('Access-Control-Allow-Origin', '*')
                ->header('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS')
                ->header('Access-Control-Allow-Headers', 'Content-Type, X-API-Token, Accept');
        }

        // Auth — HANYA per-user extension key (tabel extension_keys, lookup SHA-256 hash).
        // Global API_TOKEN legacy sudah dihapus: role user membuat key-nya sendiri via web.
        $provided = $request->header('X-API-Token');

        if (!$provided) {
            return $this->corsResponse(
                response()->json(['error' => 'Missing API token'], 401)
            );
        }

        $extensionKey = ExtensionKey::where(
            'api_key_hash',
            ExtensionKey::hashKey($provided)
        )->first();

        if (!$extensionKey) {
            return $this->corsResponse(
                response()->json(['error' => 'Invalid API token'], 401)
            );
        }

        $request->attributes->set('extension_user_id', $extensionKey->user_id);
        $request->attributes->set('extension_key_name', $extensionKey->name);
        $request->attributes->set('extension_auth_type', 'user_key');

        // Catat pemakaian key (throttle: update maksimal 1x per menit per request burst)
        if ($extensionKey->last_used_at === null || $extensionKey->last_used_at->lt(now()->subMinute())) {
            try {
                $extensionKey->forceFill(['last_used_at' => now()])->save();
            } catch (\Throwable $e) {
                Log::warning('[extension-key] Gagal update last_used_at: ' . $e->getMessage());
            }
        }

        $request->attributes->set('extension_key_last_used_at', $extensionKey->last_used_at?->toIso8601String());

        $response = $next($request);

        return $this->corsResponse($response);
    }

    private function corsResponse($response)
    {
        $response->headers->set('Access-Control-Allow-Origin', '*');
        $response->headers->set('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
        $response->headers->set('Access-Control-Allow-Headers', 'Content-Type, X-API-Token, Accept');
        return $response;
    }
}