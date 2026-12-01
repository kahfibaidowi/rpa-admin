<?php
// app/Http/Controllers/Api/UserInfoController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;

class UserInfoController extends Controller
{
    /**
     * GET /api/user — info profil user pemilik API key (untuk extension).
     * Melalui middleware api.token; middleware menyimpan identitas di attributes.
     */
    public function __invoke(Request $request)
    {
        $userId = $request->attributes->get('extension_user_id');
        $user = $userId ? User::find($userId) : null;

        if (!$user) {
            return response()->json(['error' => 'User tidak ditemukan.'], 404);
        }

        return response()->json([
            'status' => 'success',
            'user'   => [
                'id'         => $user->id,
                'name'       => $user->name,
                'email'      => $user->email,
                'role'       => $user->role,
                'is_active'  => (bool) $user->is_active,
                'created_at' => $user->created_at?->toIso8601String(),
            ],
            'key'    => [
                'name'         => $request->attributes->get('extension_key_name'),
                'last_used_at' => $request->attributes->get('extension_key_last_used_at'),
            ],
        ]);
    }
}
