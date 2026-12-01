<?php
// app/Models/HermesTask.php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class HermesTask extends Model
{
    use HasFactory;

    protected $table = 'hermes_tasks';
    protected $primaryKey = 'id';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'user_id',
        'goal',
        'url',
        'personality',
        'agent',
        'model',
        'selected_rag',
        'status',
        'source',
        'telegram_chat_id',
        'progress',
        'result',
        'error',
        'started_at',
        'completed_at',
    ];

    protected $casts = [
        'selected_rag' => 'array',
        'progress' => 'array',
        'result' => 'array',
        'started_at' => 'datetime',
        'completed_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public static function generateId(): string
    {
        return 'hermes-' . Str::random(16);
    }

    public function isFinished(): bool
    {
        return in_array($this->status, ['done', 'error', 'cancelled']);
    }

    public function markRunning(): void
    {
        $this->update([
            'status' => 'running',
            'started_at' => now(),
        ]);
    }

    public function markDone(array $result): void
    {
        $this->update([
            'status' => 'done',
            'result' => $result,
            'completed_at' => now(),
        ]);
    }

    public function markError(string $error): void
    {
        $this->update([
            'status' => 'error',
            'error' => $error,
            'completed_at' => now(),
        ]);
    }

    public function updateProgress(array $progress): void
    {
        $this->update(['progress' => $progress]);
    }
}