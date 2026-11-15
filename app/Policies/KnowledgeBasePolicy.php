<?php

namespace App\Policies;

use App\Models\KnowledgeBase;
use App\Models\User;

class KnowledgeBasePolicy
{
    public function viewAny(User $user): bool
    {
        return true;  // semua login bisa lihat list (repo membatasi per role)
    }

    public function view(User $user, KnowledgeBase $kb): bool
    {
        return $user->isAdmin() || $kb->user_id === $user->id;
    }

    public function create(User $user): bool
    {
        return true;  // admin global, user private
    }

    /**
     * Update: pemilik KB.
     * - KB global (user_id=NULL): hanya admin.
     * - KB private: hanya pemilik.
     */
    public function update(User $user, KnowledgeBase $kb): bool
    {
        if ($kb->user_id === null) {
            return $user->isAdmin();
        }
        return $kb->user_id === $user->id;
    }

    /**
     * Hapus: pemilik atau admin.
     */
    public function delete(User $user, KnowledgeBase $kb): bool
    {
        if ($user->isAdmin()) {
            return true;
        }
        return $kb->user_id === $user->id;
    }
}
