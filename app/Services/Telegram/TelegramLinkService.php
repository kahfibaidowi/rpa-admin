<?php
// app/Services/Telegram/TelegramLinkService.php

namespace App\Services\Telegram;

use App\Models\TelegramLink;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use RuntimeException;

class TelegramLinkService
{
    /**
     * Buat token linking (15 menit) untuk user.
     */
    public function generateToken(User $user): string
    {
        $token = Str::random(32);

        Cache::put("telegram_link:{$token}", $user->id, now()->addMinutes(15));

        return $token;
    }

    /**
     * Konsumsi token linking dari /start <token>. Sekali pakai.
     */
    public function consumeToken(string $token): ?User
    {
        $userId = Cache::pull("telegram_link:{$token}");

        if (! $userId) {
            return null;
        }

        return User::find($userId);
    }

    /**
     * Deep link ke bot: https://t.me/<bot_username>?start=<token>
     */
    public function getDeepLink(string $token): string
    {
        $username = trim((string) config('services.telegram.bot_username'));

        return "https://t.me/{$username}?start={$token}";
    }

    /**
     * Hubungkan user dengan chat Telegram.
     * - Satu user satu Telegram (user_id unique).
     * - Satu Telegram satu user (chat_id unique).
     *
     * @throws RuntimeException jika sudah terhubung / chat dipakai user lain.
     */
    public function linkUser(int $userId, string $chatId, ?string $username): TelegramLink
    {
        // Telegram khusus role user — admin tidak boleh menghubungkan bot.
        $user = User::find($userId);

        if ($user && $user->isAdmin()) {
            throw new RuntimeException('Telegram hanya tersedia untuk role user.');
        }

        $existing = TelegramLink::where('user_id', $userId)->first();

        if ($existing) {
            throw new RuntimeException(
                'Akun web ini sudah terhubung ke Telegram (@' . ($existing->username ?? $existing->chat_id) . '). Putuskan dulu via web.'
            );
        }

        $chatTaken = TelegramLink::where('chat_id', $chatId)->first();

        if ($chatTaken) {
            throw new RuntimeException('Akun Telegram ini sudah dipakai oleh user lain.');
        }

        return TelegramLink::create([
            'user_id'   => $userId,
            'chat_id'   => (string) $chatId,
            'username'  => $username,
            'linked_at' => now(),
        ]);
    }

    /**
     * Putuskan koneksi user. Kirim notifikasi ke chat sebelum hapus.
     */
    public function unlinkUser(int $userId): void
    {
        $link = TelegramLink::where('user_id', $userId)->first();

        if (! $link) {
            return;
        }

        $chatId = $link->chat_id;
        $username = $link->username;

        $link->delete();

        app(TelegramNotifier::class)->send(
            $chatId,
            "🔌 Koneksi akun {$this->displayUsername($username)} telah diputus dari web. Hubungkan kembali lewat menu Profil → Telegram jika ingin lanjut memakai bot."
        );

        Cache::forget("telegram_busy:{$chatId}");
        Cache::forget("telegram_state:{$chatId}");
    }

    private function displayUsername(?string $username): string
    {
        return $username ? '@' . $username : 'Telegram';
    }
}
