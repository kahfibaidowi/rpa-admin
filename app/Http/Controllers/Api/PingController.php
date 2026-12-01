<?php
// app/Http/Controllers/Api/PingController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;

class PingController extends Controller
{
    /**
     * GET /api/ping — test koneksi + identitas auth untuk extension client.
     * Melalui middleware api.token: jika sampai di sini, token valid.
     */
    public function __invoke(Request $request)
    {
        $authType = $request->attributes->get('extension_auth_type', 'global_token');
        $userId = $request->attributes->get('extension_user_id');
        $user = $userId ? User::find($userId) : null;

        return response()->json([
            'status'      => 'success',
            'message'     => 'Koneksi API berhasil.',
            'auth_type'   => $authType,            // 'user_key' | 'global_token'
            'key_name'    => $request->attributes->get('extension_key_name'),
            'user'        => $user ? ['id' => $user->id, 'name' => $user->name] : null,
            'server_time' => now()->toIso8601String(),
        ]);
    }
}
