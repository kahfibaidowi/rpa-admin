<?php

namespace App\Policies;

use App\Models\User;

class UserPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isAdmin();
    }

    public function view(User $user, User $target): bool
    {
        return $user->isAdmin();
    }

    public function create(User $user): bool
    {
        return $user->isAdmin();
    }

    public function update(User $user, User $target): bool
    {
        return $user->isAdmin();
    }

    /**
     * Admin tidak bisa dinonaktifkan.
     */
    public function toggle(User $user, User $target): bool
    {
        return $user->isAdmin() && ! $target->isAdmin();
    }

    /**
     * Hapus user — semua role boleh dihapus oleh admin,
     * KECUALI diri sendiri (biar admin tidak menghapus akunnya).
     */
    public function delete(User $user, User $target): bool
    {
        return $user->isAdmin() && $user->id !== $target->id;
    }
}