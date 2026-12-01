<?php
// app/Http/Middleware/HybridAuth.php

namespace App\Http\Middleware;

use App\Models\ExtensionKey;
use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;

/**
 * Auth gabungan untuk endpoint yang dipakai web (session) SEKALIGUS extension (X-API-Token):
 * - Ada session user (web admin) → lanjut sebagai user tersebut.
 * - Ada header X-API-Token valid → resolve user pemilik key + setUserResolver,
 *   sehingga controller yang memakai $request->user() tetap bekerja.
 * - Selain itu → 401.
 */
class HybridAuth
{
    public function handle(Request $request, Closure $next)
    {
        if ($request->isMethod('OPTIONS')) {
            return response('', 204)
                ->header('Access-Control-Allow-Origin', '*')
                ->header('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS')
                ->header('Access-Control-Allow-Headers', 'Content-Type, X-API-Token, Accept');
        }

        // 1. Session user (web admin)
        $sessionUser = $request->user();
        if ($sessionUser) {
            return $this->corsResponse($next($request));
        }

        // 2. Per-user extension key
        $provided = $request->header('X-API-Token');
        if ($provided) {
            $key = ExtensionKey::where('api_key_hash', ExtensionKey::hashKey($provided))->first();

            if (!$key) {
                return $this->corsResponse(
                    response()->json(['error' => 'Invalid API token'], 401)
                );
            }

            $user = User::find($key->user_id);
            if (!$user) {
                return $this->corsResponse(
                    response()->json(['error' => 'User tidak ditemukan.'], 401)
                );
            }

            // Controller yang memakai $request->user() akan mendapat pemilik key,
            // dan Gate::authorize juga membaca user dari guard (per-request, tanpa session).
            Auth::guard('web')->setUser($user);
            $request->setUserResolver(fn () => $user);
            $request->attributes->set('extension_user_id', $key->user_id);
            $request->attributes->set('extension_key_name', $key->name);
            $request->attributes->set('extension_auth_type', 'user_key');

            if ($key->last_used_at === null || $key->last_used_at->lt(now()->subMinute())) {
                try {
                    $key->forceFill(['last_used_at' => now()])->save();
                } catch (\Throwable $e) {
                    Log::warning('[extension-key] Gagal update last_used_at: ' . $e->getMessage());
                }
            }
            $request->attributes->set('extension_key_last_used_at', $key->last_used_at?->toIso8601String());

            return $this->corsResponse($next($request));
        }

        return $this->corsResponse(
            response()->json([
                'error' => 'Unauthenticated — butuh session login atau header X-API-Token.',
            ], 401)
        );
    }

    private function corsResponse($response)
    {
        $response->headers->set('Access-Control-Allow-Origin', '*');
        $response->headers->set('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
        $response->headers->set('Access-Control-Allow-Headers', 'Content-Type, X-API-Token, Accept');
        return $response;
    }
}
