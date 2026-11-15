<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class KnowledgeBase extends Model
{
    use HasFactory;

    protected $table = 'knowledge_base';

    /**
     * Default per-page: angka besar = semua data.
     * Override via paginate($n) di repository.
     */
    protected $perPage = 1000000;

    protected $fillable = [
        'user_id',
        'rag_id',
        'domain',
        'goal',
        'steps',
    ];

    protected $casts = [
        'steps' => 'array',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function rag(): BelongsTo
    {
        return $this->belongsTo(Rag::class);
    }

    public function isGlobal(): bool
    {
        return $this->user_id === null;
    }
}