<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Laravel\Socialite\Facades\Socialite;

class GoogleController extends Controller
{
    /**
     * GET /auth/google/redirect?popup=1
     * Redirect ke Google OAuth.
     * Flag popup disimpan di session agar callback tahu harus render halaman popup.
     */
    public function redirect(Request $request)
    {
        if ($request->query('popup') === '1') {
            session(['google_popup' => true]);
        } else {
            session()->forget('google_popup');
        }

        return Socialite::driver('google')
            ->scopes(['openid', 'email', 'profile'])
            ->redirect();
    }

    /**
     * GET /auth/google/callback
     */
    public function callback(Request $request)
    {
        $isPopup = session()->pull('google_popup', false);

        try {
            $googleUser = Socialite::driver('google')->user();
        } catch (\Throwable $e) {
            return $this->handleError($isPopup, 'Gagal login dengan Google. Silakan coba lagi.');
        }

        $googleId = $googleUser->getId();
        $email    = $googleUser->getEmail();
        $name     = $googleUser->getName() ?: $googleUser->getNickname() ?: 'User';

        if (!$email) {
            return $this->handleError($isPopup, 'Email Google tidak tersedia.');
        }

        // 1. Cari by google_id
        $user = User::where('google_id', $googleId)->first();

        if (!$user) {
            // 2. Cari by email (link otomatis)
            $user = User::where('email', $email)->first();

            if ($user) {
                if (!$user->is_active) {
                    return $this->handleError(
                        $isPopup,
                        'Akun dinonaktifkan, hubungi administrator untuk info lebih lanjut.'
                    );
                }

                $user->update([
                    'google_id'         => $googleId,
                    'email_verified_at' => $user->email_verified_at ?? now(),
                ]);
            } else {
                // 3. Auto-register
                $user = User::create([
                    'name'              => $name,
                    'email'             => $email,
                    'google_id'         => $googleId,
                    'password'          => null,
                    'role'              => 'user',
                    'is_active'         => true,
                    'email_verified_at' => now(),
                ]);
            }
        } else {
            if (!$user->is_active) {
                return $this->handleError(
                    $isPopup,
                    'Akun dinonaktifkan, hubungi administrator untuk info lebih lanjut.'
                );
            }
        }

        Auth::login($user, true);
        $request->session()->regenerate();

        // Popup → render halaman yang kirim postMessage + close
        if ($isPopup) {
            return response()->view('auth.google-popup-callback');
        }

        return redirect()->intended('/admin');
    }

    /**
     * Handle error: popup → render halaman error popup; non-popup → redirect /login.
     */
    private function handleError(bool $isPopup, string $message)
    {
        if ($isPopup) {
            return response()->view('auth.google-popup-callback', [
                'error' => $message,
            ]);
        }

        return redirect('/login')->withErrors(['email' => $message]);
    }
}