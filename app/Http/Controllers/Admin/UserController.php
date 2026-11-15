<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;

class UserController extends Controller
{
    /**
     * GET /admin/users
     * Halaman Inertia (data di-fetch frontend via API).
     */
    public function index()
    {
        Gate::authorize('viewAny', User::class);

        return Inertia::render('Admin/Users/Index');
    }

    /**
     * GET /admin/users/create
     * Halaman Inertia (form kosong).
     */
    public function create()
    {
        Gate::authorize('create', User::class);

        return Inertia::render('Admin/Users/Form', [
            'userId' => null,
        ]);
    }

    /**
     * GET /admin/users/{user}/edit
     * Halaman Inertia (form kosong dulu, data di-fetch via API).
     */
    public function edit(User $user)
    {
        Gate::authorize('update', $user);

        return Inertia::render('Admin/Users/Form', [
            'userId' => $user->id,
        ]);
    }
}