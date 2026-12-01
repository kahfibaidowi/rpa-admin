<?php
// app/Jobs/RunHermesTaskJob.php

namespace App\Jobs;

use App\Events\HermesTaskCompleted;
use App\Models\HermesTask;
use App\Services\Agents\HermesAgent;
use App\Services\Agents\PlaywrightAgent;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class RunHermesTaskJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $timeout = 600;   // 10 menit max
    public int $tries = 1;

    public function __construct(public string $taskId)
    {
    }

    public function handle(HermesAgent $hermesAgent, PlaywrightAgent $playwrightAgent): void
    {
        $task = HermesTask::find($this->taskId);
        if (!$task) return;

        if ($task->status === 'cancelled') return;

        // Dispatch ke agent sesuai kolom `agent` (hermes | playwright).
        match ($task->agent) {
            'playwright' => $playwrightAgent->runTask($task),
            default      => $hermesAgent->runTask($task),
        };
    }

    public function failed(\Throwable $exception): void
    {
        $task = HermesTask::find($this->taskId);
        if ($task && !$task->isFinished()) {
            $task->markError('Job failed: ' . $exception->getMessage());
            HermesTaskCompleted::dispatch($task);
        }
    }
}