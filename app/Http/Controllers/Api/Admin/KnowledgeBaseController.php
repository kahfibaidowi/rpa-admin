<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\KnowledgeBase;
use App\Repositories\KnowledgeBaseRepo;
use App\Repositories\RagRepo;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class KnowledgeBaseController extends Controller
{
    /**
     * GET /api/knowledge_bases
     * Query: user, domain, q, per_page, page
     * Param kosong = tanpa where clause (repo).
     */
    public function index(Request $request)
    {
        Gate::authorize('viewAny', KnowledgeBase::class);

        return response()->json(KnowledgeBaseRepo::gets([
            'user'     => $request->query('user', ''),
            'domain'   => $request->query('domain', ''),
            'q'        => $request->query('q', ''),
            'per_page' => $request->query('per_page', ''),
            'page'     => $request->query('page', 1),
        ], $request->user()));
    }

    /**
     * POST /api/knowledge_bases
     * Admin: global (user_id = null). User: private (user_id = auth).
     */
    public function store(Request $request)
    {
        Gate::authorize('create', KnowledgeBase::class);

        $validated = $request->validate([
            'domain'  => 'required|string|max:255',
            'goal'    => 'required|string|max:255',
            'steps'   => 'required|array',
            'rag_id'  => 'nullable|integer|exists:rags,id',
        ]);

        $user = $request->user();
        $domain = RagRepo::normalizeDomain($validated['domain']);
        $userId = $user->isAdmin() ? null : $user->id;

        // Cek duplikat di level aplikasi (unique DB tidak berlaku untuk user_id NULL).
        $exists = KnowledgeBase::where('domain', $domain)
            ->where('goal', $validated['goal'])
            ->where(function ($q) use ($userId) {
                if ($userId === null) {
                    $q->whereNull('user_id');
                } else {
                    $q->where('user_id', $userId);
                }
            })
            ->exists();

        if ($exists) {
            return response()->json([
                'message' => "KB \"{$domain} / {$validated['goal']}\" sudah ada.",
            ], 422);
        }

        $kb = KnowledgeBase::create([
            'user_id' => $userId,
            'rag_id'  => $validated['rag_id'] ?? null,
            'domain'  => $domain,
            'goal'    => $validated['goal'],
            'steps'   => $validated['steps'],
        ]);

        return response()->json([
            'message' => 'Knowledge Base berhasil ditambahkan.',
            'kb'      => KnowledgeBaseRepo::get($kb->id),
        ], 201);
    }

    /**
     * PUT /api/knowledge_bases/{id}
     */
    public function update(Request $request, KnowledgeBase $knowledgeBase)
    {
        Gate::authorize('update', $knowledgeBase);

        $validated = $request->validate([
            'domain'  => 'sometimes|required|string|max:255',
            'goal'    => 'sometimes|required|string|max:255',
            'steps'   => 'sometimes|required|array',
            'rag_id'  => 'nullable|integer|exists:rags,id',
        ]);

        $data = [];

        if (isset($validated['domain'])) {
            $data['domain'] = RagRepo::normalizeDomain($validated['domain']);
        }
        if (isset($validated['goal'])) {
            $data['goal'] = $validated['goal'];
        }
        if (isset($validated['steps'])) {
            $data['steps'] = $validated['steps'];
        }
        if (array_key_exists('rag_id', $validated)) {
            $data['rag_id'] = $validated['rag_id'];
        }

        $knowledgeBase->update($data);

        return response()->json([
            'message' => 'Knowledge Base berhasil diperbarui.',
            'kb'      => KnowledgeBaseRepo::get($knowledgeBase->id),
        ]);
    }

    /**
     * DELETE /api/knowledge_bases/{id}
     */
    public function destroy(Request $request, KnowledgeBase $knowledgeBase)
    {
        Gate::authorize('delete', $knowledgeBase);

        $domain = $knowledgeBase->domain;
        $goal = $knowledgeBase->goal;
        $knowledgeBase->delete();

        return response()->json([
            'message' => "KB \"{$domain} / {$goal}\" berhasil dihapus.",
        ]);
    }
}
