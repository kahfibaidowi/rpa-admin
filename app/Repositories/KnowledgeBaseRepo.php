<?php

namespace App\Repositories;

use App\Models\KnowledgeBase;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class KnowledgeBaseRepo
{
    /**
     * Ambil satu KB by ID.
     */
    public static function get($id): ?array
    {
        $kb = KnowledgeBase::with(['user:id,name', 'rag:id,name,domain'])->find($id);

        return $kb ? self::serialize($kb) : null;
    }

    /**
     * GET /api/knowledge_bases
     * Params: user, domain, q, per_page, page
     * Kosong = tanpa where clause (kecuali scoping role user).
     *
     * - Admin  : user ('' = semua, 'global' = system, angka = user_id)
     * - User   : dipaksa user_id miliknya sendiri
     * - domain : diambil dari relasi rag_id (domain RAG)
     */
    public static function gets(array $params, User $viewer): array
    {
        $params['user']     = isset($params['user']) ? trim((string) $params['user']) : '';
        $params['domain']   = isset($params['domain']) ? trim((string) $params['domain']) : '';
        $params['q']        = isset($params['q']) ? trim((string) $params['q']) : '';
        $params['per_page'] = isset($params['per_page']) ? trim((string) $params['per_page']) : '';
        $params['page']     = isset($params['page']) ? max(1, (int) $params['page']) : 1;

        $query = KnowledgeBase::query()->with(['user:id,name', 'rag:id,name,domain']);

        // Scoping role + filter user
        if (! $viewer->isAdmin()) {
            // Role user: hanya KB miliknya sendiri.
            $query->where('user_id', $viewer->id);
        } else {
            if ($params['user'] === 'global') {
                $query->whereNull('user_id');
            } elseif ($params['user'] !== '') {
                $query->where('user_id', (int) $params['user']);
            }
        }

        // Filter domain
        if ($params['domain'] !== '') {
            $query->where('domain', $params['domain']);
        }

        // Pencarian q: domain + goal
        if ($params['q'] !== '') {
            $q = $params['q'];
            $query->where(function ($sub) use ($q) {
                $sub->where('domain', 'LIKE', "%{$q}%")
                    ->orWhere('goal', 'LIKE', "%{$q}%");
            });
        }

        $query->orderByDesc('updated_at');

        $paginator = $params['per_page'] === ''
            ? $query->paginate(page: $params['page'])
            : $query->paginate((int) $params['per_page'], page: $params['page']);

        return self::formatPaginator($paginator);
    }

    private static function formatPaginator(LengthAwarePaginator $paginator): array
    {
        return [
            'data'      => collect($paginator->items())
                ->map(fn (KnowledgeBase $kb) => self::serialize($kb))
                ->values()
                ->all(),
            'page'      => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page'  => $paginator->perPage(),
            'total'     => $paginator->total(),
        ];
    }

    public static function serialize(KnowledgeBase $kb): array
    {
        return [
            'id'         => $kb->id,
            'user_id'    => $kb->user_id,
            'user_name'  => $kb->user?->name,
            'rag_id'     => $kb->rag_id,
            'rag_name'   => $kb->rag?->name,
            'rag_domain' => $kb->rag?->domain,
            'domain'     => $kb->domain,
            'goal'       => $kb->goal,
            'steps'      => $kb->steps,
            'is_global'  => $kb->user_id === null,
            'created_at' => $kb->created_at?->toIso8601String(),
            'updated_at' => $kb->updated_at?->toIso8601String(),
        ];
    }
}
