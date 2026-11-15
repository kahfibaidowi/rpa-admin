<?php

namespace App\Http\Controllers\Api\Admin;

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
     * GET /api/admin/users
     * Query: per_page, page, q, role, status
     */
    public function index(Request $request)
    {
        Gate::authorize('viewAny', User::class);

        $result = UserRepo::gets([
            'per_page' => $request->query('per_page', ''),
            'page'     => $request->query('page', 1),
            'q'        => $request->query('q', ''),
            'role'     => $request->query('role', ''),
            'status'   => $request->query('status', ''),
        ]);

        return response()->json($result);
    }

    public function show(User $user)
    {
        Gate::authorize('view', $user);

        return response()->json([
            'user' => $user->only(['id', 'name', 'email', 'role', 'is_active']),
        ]);
    }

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

    public function destroy(User $user)
    {
        Gate::authorize('delete', $user);

        $name = $user->name;
        $user->delete();

        return response()->json([
            'message' => "User \"{$name}\" berhasil dihapus.",
        ]);
    }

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