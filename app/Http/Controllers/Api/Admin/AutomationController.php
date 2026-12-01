<?php

namespace App\Http\Controllers\Api\Admin;

use App\Events\HermesTaskCompleted;
use App\Http\Controllers\Controller;
use App\Jobs\RunHermesTaskJob;
use App\Models\HermesTask;
use App\Models\Rag;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class AutomationController extends Controller
{
    /**
     * GET /api/admin/automation/rag-options
     * Return semua data untuk dropdown (type, user, domain, rag).
     */
    public function ragOptions(Request $request)
    {
        $user = $request->user();
        $isAdmin = $user->isAdmin();

        // Scope sama dengan menu RAG: admin semua, role user HANYA miliknya
        // (RAG global/template tidak muncul untuk role user).
        $rags = $this->accessibleRags($user)
            ->with('user:id,name')
            ->orderBy('domain')
            ->orderBy('name')
            ->get()
            ->map(fn (Rag $r) => [
                'id'        => $r->id,
                'name'      => $r->name,
                'domain'    => $r->domain,
                'user_id'   => $r->user_id,
                'user_name' => $r->user?->name,
                'is_global' => $r->user_id === null,
            ]);

        $users = $isAdmin
            ? User::where('role', 'user')->active()->orderBy('name')->get(['id', 'name'])
            : collect();

        $domains = $rags->pluck('domain')->unique()->sort()->values();

        return response()->json([
            'is_admin' => $isAdmin,
            'users'    => $users,
            'domains'  => $domains,
            'rags'     => $rags,
        ]);
    }

    /**
     * POST /api/admin/automation/run
     */
    public function run(Request $request)
    {
        $validated = $request->validate([
            'ragId'       => 'required|integer',
            'personality' => 'nullable|string|max:50',
            'agent'       => 'nullable|in:hermes,playwright',
            'model'       => 'nullable|string|max:100',
        ]);

        $user = $request->user();

        $rag = $this->accessibleRags($user)->find($validated['ragId']);

        if (!$rag) {
            return response()->json(['error' => 'RAG tidak ditemukan atau tidak dapat diakses'], 404);
        }

        $url = $this->buildUrlFromDomain($rag->domain);
        if ($url === '') {
            return response()->json([
                'error' => "Domain RAG \"{$rag->name}\" tidak valid: {$rag->domain}",
            ], 400);
        }

        $taskId = HermesTask::generateId();

        HermesTask::create([
            'id'           => $taskId,
            'user_id'      => $user->id,
            'goal'         => $rag->prompt,
            'url'          => $url,
            'personality'  => $validated['personality'] ?? 'profesional',
            'agent'        => $validated['agent'] ?? 'hermes',
            'model'        => $validated['model'] ?? null,
            'selected_rag' => [
                'id'     => $rag->id,
                'name'   => $rag->name,
                'prompt' => $rag->prompt,
                'owner'  => $rag->user_id === null ? 'global' : $rag->user?->name,
            ],
            'status' => 'queued',
        ]);

        RunHermesTaskJob::dispatch($taskId);

        return response()->json([
            'status' => 'success',
            'taskId' => $taskId,
            'agent'  => $validated['agent'] ?? 'hermes',
            'task'   => [
                'id'          => $taskId,
                'goal'        => $rag->prompt,
                'url'         => $url,
                'personality' => $validated['personality'] ?? 'profesional',
                'agent'       => $validated['agent'] ?? 'hermes',
                'model'       => $validated['model'] ?? null,
                'selectedRag' => [
                    'name'   => $rag->name,
                    'prompt' => $rag->prompt,
                ],
                'status'      => 'queued',
                'progress'    => null,
                'result'      => null,
                'error'       => null,
                'createdAt'   => now()->toIso8601String(),
            ],
        ]);
    }

    /**
     * GET /api/admin/automation/status?id=
     */
    public function status(Request $request)
    {
        $id = trim((string) $request->query('id', ''));

        if ($id === '') {
            return response()->json(['error' => 'Missing id'], 400);
        }

        $user = $request->user();
        $query = HermesTask::query();

        // User hanya lihat task miliknya; admin semua.
        if (! $user->isAdmin()) {
            $query->where('user_id', $user->id);
        }

        $task = $query->find($id);

        if (!$task) {
            return response()->json(['error' => 'Task not found'], 404);
        }

        return response()->json([
            'id'          => $task->id,
            'status'      => $task->status,
            'goal'        => $task->goal,
            'url'         => $task->url,
            'selectedRag' => $task->selected_rag,
            'progress'    => $task->progress,
            'result'      => $task->result,
            'error'       => $task->error,
            'startedAt'   => $task->started_at?->toIso8601String(),
            'completedAt' => $task->completed_at?->toIso8601String(),
            'createdAt'   => $task->created_at?->toIso8601String(),
        ]);
    }

    /**
     * POST /api/admin/automation/cancel
     */
    public function cancel(Request $request)
    {
        $id = trim((string) $request->input('id', ''));

        if ($id === '') {
            return response()->json(['error' => 'Missing id'], 400);
        }

        $user = $request->user();
        $query = HermesTask::query();

        // User hanya cancel task miliknya; admin semua.
        if (! $user->isAdmin()) {
            $query->where('user_id', $user->id);
        }

        $task = $query->find($id);

        if (!$task) {
            return response()->json(['error' => 'Task not found'], 404);
        }

        if (!$task->isFinished()) {
            $task->update([
                'status'       => 'cancelled',
                'completed_at' => now(),
            ]);

            // Notifikasi (jika task dari Telegram) + hapus flag busy chat.
            HermesTaskCompleted::dispatch($task->refresh());
        }

        return response()->json(['status' => 'success']);
    }

    private function buildUrlFromDomain(string $domain): string
    {
        $domain = trim($domain);

        if ($domain === '') {
            return '';
        }

        $clean = preg_replace('#^https?://#i', '', $domain);
        $clean = rtrim($clean, '/');

        if ($clean === '' || (!str_contains($clean, '.') && $clean !== 'localhost')) {
            return '';
        }

        return 'https://' . $clean;
    }

    /**
     * Scope RAG untuk automation — SAMA dengan menu RAG (RagRepo::gets):
     * admin lihat semua, role user hanya RAG miliknya sendiri (is_active 1).
     * RAG global/template tidak ikut untuk role user.
     */
    private function accessibleRags(User $user)
    {
        $query = Rag::where('is_active', 1);

        if (! $user->isAdmin()) {
            $query->where('user_id', $user->id);
        }

        return $query;
    }
}