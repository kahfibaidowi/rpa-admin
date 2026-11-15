<?php

namespace App\Repositories;

use App\Models\Rag;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class RagRepo
{
    public static function get($id): ?array
    {
        $rag = Rag::with('user:id,name')->find($id);
        return $rag ? self::serialize($rag) : null;
    }

    /**
     * GET /api/rags
     * Params: user, domain, is_active, q, per_page, page
     * Kosong = tanpa where clause.
     */
    public static function gets(array $params, User $viewer): array
    {
        $params['user']      = isset($params['user']) ? trim((string) $params['user']) : '';
        $params['domain']    = isset($params['domain']) ? trim((string) $params['domain']) : '';
        $params['is_active'] = isset($params['is_active']) ? trim((string) $params['is_active']) : '';
        $params['q']         = isset($params['q']) ? trim((string) $params['q']) : '';
        $params['per_page']  = isset($params['per_page']) ? trim((string) $params['per_page']) : '';
        $params['page']      = isset($params['page']) ? max(1, (int) $params['page']) : 1;

        $query = Rag::query()->with('user:id,name');

        if (! $viewer->isAdmin()) {
            $query->where('user_id', $viewer->id);
        } else {
            if ($params['user'] === 'global') {
                $query->whereNull('user_id');
            } elseif ($params['user'] !== '') {
                $query->where('user_id', (int) $params['user']);
            }
        }

        if ($params['domain'] !== '') {
            $query->where('domain', $params['domain']);
        }

        if ($params['is_active'] !== '') {
            $query->where('is_active', (int) $params['is_active']);
        }

        if ($params['q'] !== '') {
            $q = $params['q'];
            $query->where(function ($sub) use ($q) {
                $sub->where('name', 'LIKE', "%{$q}%")
                    ->orWhere('domain', 'LIKE', "%{$q}%")
                    ->orWhere('description', 'LIKE', "%{$q}%");
            });
        }

        $query->orderByDesc('id');

        $paginator = $params['per_page'] === ''
            ? $query->paginate(page: $params['page'])
            : $query->paginate((int) $params['per_page'], page: $params['page']);

        return self::formatPaginator($paginator);
    }

    /**
     * GET /api/rags/type/domains
     * Params: user, q
     */
    public static function domains(array $params, User $viewer): array
    {
        $params['user'] = isset($params['user']) ? trim((string) $params['user']) : '';
        $params['q']    = isset($params['q']) ? trim((string) $params['q']) : '';

        $query = Rag::query();

        if (! $viewer->isAdmin()) {
            $query->where('user_id', $viewer->id);
        } else {
            if ($params['user'] === 'global') {
                $query->whereNull('user_id');
            } elseif ($params['user'] !== '') {
                $query->where('user_id', (int) $params['user']);
            }
        }

        if ($params['q'] !== '') {
            $query->where('domain', 'LIKE', '%' . $params['q'] . '%');
        }

        return $query->select('domain')->distinct()->orderBy('domain')->pluck('domain')->all();
    }

    public static function ragOwners(): array
    {
        return User::whereIn('id', Rag::whereNotNull('user_id')->select('user_id'))
            ->orderBy('name')
            ->get(['id', 'name'])
            ->toArray();
    }

    public static function globalByDomain(string $domain): array
    {
        return Rag::whereNull('user_id')
            ->where('is_active', 1)
            ->where('domain', self::normalizeDomain($domain))
            ->orderBy('name')
            ->get(['id', 'name', 'domain', 'prompt', 'description'])
            ->toArray();
    }

    private static function formatPaginator(LengthAwarePaginator $paginator): array
    {
        return [
            'data'      => collect($paginator->items())
                ->map(fn (Rag $r) => self::serialize($r))
                ->values()
                ->all(),
            'page'      => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page'  => $paginator->perPage(),
            'total'     => $paginator->total(),
        ];
    }

    public static function serialize(Rag $rag): array
    {
        return [
            'id'          => $rag->id,
            'user_id'     => $rag->user_id,
            'user_name'   => $rag->user?->name,
            'name'        => $rag->name,
            'domain'      => $rag->domain,
            'prompt'      => $rag->prompt,
            'description' => $rag->description,
            'is_active'   => (int) $rag->is_active,
            'is_global'   => $rag->user_id === null,
            'created_at'  => $rag->created_at?->toIso8601String(),
        ];
    }

    public static function normalizeDomain(string $input): string
    {
        $domain = preg_replace('#^https?://#i', '', $input);
        $domain = explode('/', $domain)[0];
        $domain = explode('?', $domain)[0];
        $domain = explode('#', $domain)[0];
        $domain = preg_replace('#^www\.#i', '', $domain);
        return strtolower(trim($domain));
    }
}