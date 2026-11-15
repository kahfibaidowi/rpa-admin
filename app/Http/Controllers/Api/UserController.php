<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreUserRequest;
use App\Http\Requests\Admin\UpdateUserRequest;
use App\Models\User;
use App\Repositories\UserRepo;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    /**
     * GET /api/users
     */
    public function index(Request $request)
    {
        Gate::authorize('viewAny', User::class);

        return response()->json(UserRepo::gets([
            'role'      => $request->query('role', ''),
            'is_active' => $request->query('is_active', ''),
            'q'         => $request->query('q', ''),
            'per_page'  => $request->query('per_page', ''),
            'page'      => $request->query('page', 1),
        ]));
    }

    public function show(User $user)
    {
        Gate::authorize('view', $user);

        return response()->json([
            'user' => $user->only(['id', 'name', 'email', 'role', 'is_active']),
        ]);
    }

    /**
     * POST /api/users
     */
    public function store(StoreUserRequest $request)
    {
        Gate::authorize('create', User::class);

        $validated = $request->validated();

        $user = User::create([
            'name'      => $validated['name'],
            'email'     => $validated['email'],
            'password'  => Hash::make($validated['password']),
            'role'      => $validated['role'],
            'is_active' => true,
        ]);

        return response()->json([
            'message' => 'User berhasil ditambahkan.',
            'user'    => $user->only(['id', 'name', 'email', 'role', 'is_active']),
        ], 201);
    }

    /**
     * PUT /api/users/{user}
     */
    public function update(UpdateUserRequest $request, User $user)
    {
        Gate::authorize('update', $user);

        $validated = $request->validated();

        $data = [
            'name'  => $validated['name'],
            'email' => $validated['email'],
        ];

        if (! empty($validated['password'])) {
            $data['password'] = Hash::make($validated['password']);
        }

        $user->update($data);

        return response()->json([
            'message' => 'User berhasil diperbarui.',
            'user'    => $user->fresh()->only(['id', 'name', 'email', 'role', 'is_active']),
        ]);
    }

    /**
     * DELETE /api/users/{user}
     */
    public function destroy(User $user)
    {
        Gate::authorize('delete', $user);

        $name = $user->name;
        $user->delete();

        return response()->json([
            'message' => "User \"{$name}\" berhasil dihapus.",
        ]);
    }

    /**
     * POST /api/users/{user}/toggle
     */
    public function toggle(User $user)
    {
        Gate::authorize('toggle', $user);

        $user->update(['is_active' => ! $user->is_active]);

        return response()->json([
            'message' => $user->is_active ? 'User diaktifkan.' : 'User dinonaktifkan.',
            'user'    => $user->only(['id', 'name', 'email', 'role', 'is_active']),
        ]);
    }
}