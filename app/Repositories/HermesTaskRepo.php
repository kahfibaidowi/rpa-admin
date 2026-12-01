<?php
// app/Repositories/HermesTaskRepo.php

namespace App\Repositories;

use App\Models\HermesTask;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class HermesTaskRepo
{
    /**
     * Ambil satu task (dengan relasi user) by ID.
     */
    public static function get(string $id): ?HermesTask
    {
        return HermesTask::with('user:id,name')->find($id);
    }

    /**
     * GET /api/tasks
     * Params: user, status, q, date_from, date_to, per_page, page
     * Kosong = tanpa where clause (kecuali scoping role user).
     *
     * - Admin  : semua task, filter user/status/q/date
     * - User   : dipaksa user_id miliknya sendiri
     *
     * Order by created_at DESC (BUKAN id DESC, karena id string random).
     */
    public static function gets(array $params, User $viewer): array
    {
        $params['user']      = isset($params['user']) ? trim((string) $params['user']) : '';
        $params['status']    = isset($params['status']) ? trim((string) $params['status']) : '';
        $params['q']         = isset($params['q']) ? trim((string) $params['q']) : '';
        $params['date_from'] = isset($params['date_from']) ? trim((string) $params['date_from']) : '';
        $params['date_to']   = isset($params['date_to']) ? trim((string) $params['date_to']) : '';
        $params['per_page']  = isset($params['per_page']) ? trim((string) $params['per_page']) : '';
        $params['page']      = isset($params['page']) ? max(1, (int) $params['page']) : 1;

        $query = HermesTask::query()->with('user:id,name');

        // Scoping role + filter user
        if (! $viewer->isAdmin()) {
            $query->where('user_id', $viewer->id);
        } else {
            if ($params['user'] !== '') {
                $query->where('user_id', (int) $params['user']);
            }
        }

        // Filter status
        if ($params['status'] !== '') {
            $query->where('status', $params['status']);
        }

        // Pencarian q: goal
        if ($params['q'] !== '') {
            $query->where('goal', 'LIKE', '%' . $params['q'] . '%');
        }

        // Filter tanggal (created_at)
        if ($params['date_from'] !== '') {
            $query->whereDate('created_at', '>=', $params['date_from']);
        }

        if ($params['date_to'] !== '') {
            $query->whereDate('created_at', '<=', $params['date_to']);
        }

        $query->orderByDesc('created_at');

        $paginator = $params['per_page'] === ''
            ? $query->paginate(page: $params['page'])
            : $query->paginate((int) $params['per_page'], page: $params['page']);

        return self::formatPaginator($paginator);
    }

    private static function formatPaginator(LengthAwarePaginator $paginator): array
    {
        return [
            'data'      => collect($paginator->items())
                ->map(fn (HermesTask $task) => self::serialize($task))
                ->values()
                ->all(),
            'page'      => $paginator->currentPage(),
            'last_page' => $paginator->lastPage(),
            'per_page'  => $paginator->perPage(),
            'total'     => $paginator->total(),
        ];
    }

    public static function serialize(HermesTask $task): array
    {
        return [
            'id'           => $task->id,
            'user_id'      => $task->user_id,
            'user_name'    => $task->user?->name,
            'goal'         => $task->goal,
            'url'          => $task->url,
            'agent'        => $task->agent ?? 'hermes',
            'model'        => $task->model,
            'status'       => $task->status,
            'progress'     => $task->progress,
            'result'       => $task->result,
            'error'        => $task->error,
            'selected_rag' => $task->selected_rag,
            'started_at'   => $task->started_at?->toIso8601String(),
            'completed_at' => $task->completed_at?->toIso8601String(),
            'created_at'   => $task->created_at?->toIso8601String(),
        ];
    }
}
