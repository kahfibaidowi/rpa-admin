<?php
// app/Http/Controllers/Api/TelegramLinkController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\TelegramLink;
use App\Services\Telegram\TelegramLinkService;
use Illuminate\Http\Request;

class TelegramLinkController extends Controller
{
    /**
     * GET /api/telegram/link
     */
    public function status(Request $request)
    {
        $this->rejectAdmin($request);

        $link = TelegramLink::where('user_id', $request->user()->id)->first();

        return response()->json([
            'linked'    => $link !== null,
            'username'  => $link?->username,
            'linked_at' => $link?->linked_at?->toIso8601String(),
        ]);
    }

    /**
     * POST /api/telegram/link-token
     */
    public function generateToken(Request $request)
    {
        $this->rejectAdmin($request);

        $service = app(TelegramLinkService::class);
        $token = $service->generateToken($request->user());

        return response()->json([
            'token'     => $token,
            'deep_link' => $service->getDeepLink($token),
        ]);
    }

    /**
     * DELETE /api/telegram/link
     */
    public function unlink(Request $request)
    {
        $this->rejectAdmin($request);

        app(TelegramLinkService::class)->unlinkUser($request->user()->id);

        return response()->json([
            'message' => 'Berhasil memutus koneksi Telegram.',
        ]);
    }

    /**
     * Telegram khusus role user — admin ditolak.
     */
    private function rejectAdmin(Request $request): void
    {
        if ($request->user()->isAdmin()) {
            abort(403, 'Telegram hanya tersedia untuk role user.');
        }
    }
}
