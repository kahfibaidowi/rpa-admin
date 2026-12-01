<?php
// app/Http/Controllers/Api/HermesController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Jobs\RunHermesTaskJob;
use App\Models\HermesTask;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class HermesController extends Controller
{
    /**
     * POST /api/run_hermes
     */
    public function run(Request $request)
    {
        try {
            $goal = trim((string) $request->input('goal', ''));
            $url = trim((string) $request->input('url', ''));
            $personality = (string) $request->input('personality', 'profesional');
            $selectedRag = $request->input('selectedRag');
            $agent = (string) $request->input('agent', 'hermes');
            $model = $request->input('model');

            if ($goal === '') {
                return response()->json(['error' => 'Missing goal'], 400);
            }

            if (!in_array($agent, ['hermes', 'playwright'], true)) {
                return response()->json(['error' => 'Invalid agent (harus: hermes | playwright)'], 400);
            }

            if ($model !== null && (!is_string($model) || mb_strlen($model) > 100)) {
                return response()->json(['error' => 'Invalid model'], 400);
            }

            $taskId = HermesTask::generateId();

            HermesTask::create([
                'id' => $taskId,
                'user_id' => null,
                'goal' => $goal,
                'url' => $url,
                'personality' => $personality,
                'agent' => $agent,
                'model' => $model,
                'selected_rag' => $selectedRag,
                'status' => 'queued',
            ]);

            // Dispatch job
            RunHermesTaskJob::dispatch($taskId);

            Log::info('[Hermes] Task queued', ['task_id' => $taskId, 'goal' => $goal]);

            return response()->json([
                'status' => 'success',
                'taskId' => $taskId,
                'pollUrl' => "/api/hermes_status?id={$taskId}",
            ]);
        } catch (\Throwable $e) {
            Log::error('[Hermes] run error: ' . $e->getMessage());
            return response()->json(['error' => 'Internal server error'], 500);
        }
    }

    /**
     * GET /api/hermes_status?id=xxx
     */
    public function status(Request $request)
    {
        $id = trim((string) $request->query('id', ''));

        if ($id === '') {
            return response()->json(['error' => 'Missing id'], 400);
        }

        $task = HermesTask::find($id);

        if (!$task) {
            return response()->json(['error' => 'Task not found'], 404);
        }

        return response()->json([
            'status' => $task->status,
            'progress' => $task->progress,
            'result' => $task->result,
            'error' => $task->error,
            'startedAt' => $task->started_at?->toIso8601String(),
            'completedAt' => $task->completed_at?->toIso8601String(),
        ]);
    }

    /**
     * POST /api/hermes_cancel
     */
    public function cancel(Request $request)
    {
        $id = trim((string) $request->input('id', ''));

        if ($id === '') {
            return response()->json(['error' => 'Missing id'], 400);
        }

        $task = HermesTask::find($id);

        if (!$task) {
            return response()->json(['error' => 'Task not found'], 404);
        }

        if (!$task->isFinished()) {
            $task->update([
                'status' => 'cancelled',
                'completed_at' => now(),
            ]);
        }

        return response()->json(['status' => 'success']);
    }
}