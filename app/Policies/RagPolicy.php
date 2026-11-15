<?php

namespace App\Policies;

use App\Models\Rag;
use App\Models\User;

class RagPolicy
{
    public function viewAny(User $user): bool
    {
        return true;  // semua login bisa lihat list (difilter visibleTo)
    }

    public function view(User $user, Rag $rag): bool
    {
        return $user->isAdmin()
            || $rag->user_id === null
            || $rag->user_id === $user->id;
    }

    public function create(User $user): bool
    {
        return true;  // admin global, user private
    }

    /**
     * Edit prompt: hanya pemilik.
     * - RAG global (user_id=NULL): hanya admin.
     * - RAG private: hanya pemilik (admin TIDAK bisa edit).
     */
    public function update(User $user, Rag $rag): bool
    {
        if ($rag->user_id === null) {
            return $user->isAdmin();
        }
        return $rag->user_id === $user->id;
    }

    /**
     * Hapus: pemilik atau admin.
     */
    public function delete(User $user, Rag $rag): bool
    {
        if ($user->isAdmin()) {
            return true;
        }
        return $rag->user_id === $user->id;
    }

    /**
     * Toggle: pemilik atau admin.
     */
    public function toggle(User $user, Rag $rag): bool
    {
        if ($user->isAdmin()) {
            return true;
        }
        return $rag->user_id === $user->id;
    }

    /**
     * Copy: semua user bisa copy RAG global aktif.
     */
    public function copy(User $user, Rag $rag): bool
    {
        return $rag->user_id === null && $rag->is_active === 1;
    }
}