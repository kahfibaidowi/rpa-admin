<?php
// app/Http/Controllers/Api/TaskHistoryController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\HermesTask;
use App\Repositories\HermesTaskRepo;
use Illuminate\Http\Request;

class TaskHistoryController extends Controller
{
    /**
     * GET /api/tasks
     * Query: user, status, q, date_from, date_to, per_page, page
     * Param kosong = tanpa where clause (repo).
     */
    public function index(Request $request)
    {
        return response()->json(HermesTaskRepo::gets([
            'user'      => $request->query('user', ''),
            'status'    => $request->query('status', ''),
            'q'         => $request->query('q', ''),
            'date_from' => $request->query('date_from', ''),
            'date_to'   => $request->query('date_to', ''),
            'per_page'  => $request->query('per_page', ''),
            'page'      => $request->query('page', 1),
        ], $request->user()));
    }

    /**
     * GET /api/tasks/{id}
     * Validasi kepemilikan: admin semua, user hanya miliknya.
     */
    public function show(Request $request, string $id)
    {
        $task = HermesTask::with('user:id,name')->find($id);

        if (! $task) {
            abort(404, 'Task tidak ditemukan.');
        }

        if (! $request->user()->isAdmin() && $task->user_id !== $request->user()->id) {
            abort(403, 'Akses ditolak.');
        }

        return response()->json([
            'task' => HermesTaskRepo::serialize($task),
        ]);
    }

    /**
     * DELETE /api/tasks/{id}
     * Admin only.
     */
    public function destroy(Request $request, string $id)
    {
        if (! $request->user()->isAdmin()) {
            abort(403, 'Hanya admin yang bisa menghapus task.');
        }

        $task = HermesTask::find($id);

        if (! $task) {
            abort(404, 'Task tidak ditemukan.');
        }

        $task->delete();

        return response()->json([
            'message' => 'Task berhasil dihapus.',
        ]);
    }
}
