<?php

namespace App\Repositories;

use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class UserRepo
{
    public static function get($id): ?array
    {
        $user = User::find($id);
        return $user?->only(['id', 'name', 'email', 'role', 'is_active', 'created_at']);
    }

    /**
     * GET /api/users
     * Params: role, is_active, q, per_page, page
     */
    public static function gets(array $params): array
    {
        $params['role']      = isset($params['role']) ? trim((string) $params['role']) : '';
        $params['is_active'] = isset($params['is_active']) ? trim((string) $params['is_active']) : '';
        $params['q']         = isset($params['q']) ? trim((string) $params['q']) : '';
        $params['per_page']  = isset($params['per_page']) ? trim((string) $params['per_page']) : '';
        $params['page']      = isset($params['page']) ? max(1, (int) $params['page']) : 1;

        $query = User::query();

        if (in_array($params['role'], ['admin', 'user'], true)) {
            $query->where('role', $params['role']);
        }

        if ($params['is_active'] !== '' && in_array($params['is_active'], ['0', '1'], true)) {
            $query->where('is_active', (int) $params['is_active']);
        }

        if ($params['q'] !== '') {
            $q = $params['q'];
            $query->where(function ($sub) use ($q) {
                $sub->where('name', 'LIKE', "%{$q}%")
                    ->orWhere('email', 'LIKE', "%{$q}%");
            });
        }

        // ⭐ id DESC
        $query->orderByDesc('id');

        $paginator = $params['per_page'] === ''
            ? $query->paginate(page: $params['page'])
            : $query->paginate((int) $params['per_page'], page: $params['page']);

        return self::formatPaginator($paginator);
    }

    private static function formatPaginator(LengthAwarePaginator $paginator): array
    {
        return [
            'data'      => collect($paginator->items())
                ->map(fn (User $u) => $u->only(['id', 'name', 'email', 'role', 'is_active', 'created_at']))
                ->values()
                ->all(),
            'page'      => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page'  => $paginator->perPage(),
            'total'     => $paginator->total(),
        ];
    }
}