<?php
// app/Http/Controllers/Api/ExtensionKeyController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ExtensionKey;
use Illuminate\Http\Request;

class ExtensionKeyController extends Controller
{
    /**
     * GET /api/extension-keys
     * List key extension milik user login.
     */
    public function index(Request $request)
    {
        $this->rejectAdmin($request);

        $keys = ExtensionKey::where('user_id', $request->user()->id)
            ->orderByDesc('created_at')
            ->get(['id', 'name', 'key_prefix', 'last_used_at', 'created_at']);

        return response()->json([
            'data' => $keys->map(fn (ExtensionKey $k) => $this->serialize($k))->values()->all(),
        ]);
    }

    /**
     * POST /api/extension-keys
     * Body: { name: "Browser Kantor" }
     * Plaintext key HANYA dikembalikan sekali di sini (DB simpan hash).
     */
    public function store(Request $request)
    {
        // Hanya role user yang boleh membuat API key.
        $this->rejectAdmin($request);

        $validated = $request->validate([
            'name' => 'required|string|max:100',
        ]);

        $plainKey = ExtensionKey::generatePlainKey();

        $key = ExtensionKey::create([
            'user_id'     => $request->user()->id,
            'name'        => $validated['name'],
            'key_prefix'  => substr($plainKey, 0, 8),
            'api_key_hash'=> ExtensionKey::hashKey($plainKey),
        ]);

        return response()->json([
            'message' => 'API Key berhasil dibuat. Salin sekarang — tidak akan ditampilkan lagi.',
            'data'    => array_merge($this->serialize($key), [
                'api_key' => $plainKey,
            ]),
        ], 201);
    }

    /**
     * DELETE /api/extension-keys/{id}
     */
    public function destroy(Request $request, ExtensionKey $extensionKey)
    {
        $this->rejectAdmin($request);

        if ($extensionKey->user_id !== $request->user()->id) {
            abort(403, 'Akses ditolak.');
        }

        $name = $extensionKey->name;
        $extensionKey->delete();

        return response()->json([
            'message' => "Key \"{$name}\" berhasil dihapus.",
        ]);
    }

    private function serialize(ExtensionKey $key): array
    {
        return [
            'id'           => $key->id,
            'name'         => $key->name,
            'key_prefix'   => $key->key_prefix,
            'last_used_at' => $key->last_used_at?->toIso8601String(),
            'created_at'   => $key->created_at?->toIso8601String(),
        ];
    }

    /**
     * Extension Keys khusus role user — admin ditolak.
     */
    private function rejectAdmin(Request $request): void
    {
        if ($request->user()->isAdmin()) {
            abort(403, 'Hanya role user yang bisa mengelola API key.');
        }
    }
}
