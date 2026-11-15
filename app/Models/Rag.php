<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Rag extends Model
{
    use HasFactory;

    /**
     * Default per-page: angka besar = semua data.
     * Override via paginate($n) di repository.
     */
    protected $perPage = 1000000;

    protected $fillable = [
        'user_id',
        'name',
        'domain',
        'prompt',
        'description',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'integer',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function isGlobal(): bool
    {
        return $this->user_id === null;
    }

    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        if ($user->isAdmin()) {
            return $query;
        }

        return $query->where(function (Builder $q) use ($user) {
            $q->whereNull('user_id')
              ->orWhere('user_id', $user->id);
        });
    }
}