<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Rag;
use App\Repositories\RagRepo;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class RagController extends Controller
{
    /**
     * GET /api/admin/rags
     * Query: per_page, page, q, domain, type, user_id
     */
    public function index(Request $request)
    {
        Gate::authorize('viewAny', Rag::class);

        $result = RagRepo::gets([
            'per_page' => $request->query('per_page', ''),
            'page'     => $request->query('page', 1),
            'q'        => $request->query('q', ''),
            'domain'   => $request->query('domain', ''),
            'type'     => $request->query('type', ''),
            'user_id'  => $request->query('user_id', ''),
        ], $request->user());

        return response()->json($result);
    }

    /**
     * GET /api/admin/rags/domains
     */
    public function domains(Request $request)
    {
        $user = $request->user();

        if ($user->isAdmin()) {
            return response()->json([
                'domains' => RagRepo::domains($user),
            ]);
        }

        // ⭐ User: hanya domain dari RAG miliknya
        return response()->json([
            'domains' => RagRepo::domainsByUser($user->id),
        ]);
    }

    /**
     * GET /api/admin/rags/owners
     * List user yang punya RAG (untuk filter admin).
     */
    public function owners(Request $request)
    {
        Gate::authorize('viewAny', Rag::class);

        return response()->json([
            'owners' => RagRepo::ragOwners(),
        ]);
    }

    /**
     * GET /api/admin/rags/{rag}
     */
    public function show(Request $request, Rag $rag)
    {
        Gate::authorize('view', $rag);

        return response()->json([
            'rag' => RagRepo::get($rag->id),
        ]);
    }

    /**
     * POST /api/admin/rags
     */
    public function store(Request $request)
    {
        Gate::authorize('create', Rag::class);

        $validated = $request->validate([
            'name'        => 'required|string|max:100',
            'domain'      => 'required|string|max:255',
            'prompt'      => 'required|string',
            'description' => 'nullable|string|max:255',
        ]);

        $user = $request->user();
        $domain = RagRepo::normalizeDomain($validated['domain']);

        $rag = Rag::create([
            'user_id'     => $user->isAdmin() ? null : $user->id,
            'name'        => $validated['name'],
            'domain'      => $domain,
            'prompt'      => $validated['prompt'],
            'description' => $validated['description'] ?? null,
            'is_active'   => true,
        ]);

        return response()->json([
            'message' => 'RAG berhasil ditambahkan.',
            'rag'     => RagRepo::get($rag->id),
        ], 201);
    }

    /**
     * PUT /api/admin/rags/{rag}
     */
    public function update(Request $request, Rag $rag)
    {
        Gate::authorize('update', $rag);

        $validated = $request->validate([
            'prompt'      => 'required|string',
            'description' => 'nullable|string|max:255',
        ]);

        $rag->update([
            'prompt'      => $validated['prompt'],
            'description' => $validated['description'] ?? null,
        ]);

        return response()->json([
            'message' => 'RAG berhasil diperbarui.',
            'rag'     => RagRepo::get($rag->id),
        ]);
    }

    /**
     * DELETE /api/admin/rags/{rag}
     */
    public function destroy(Rag $rag)
    {
        Gate::authorize('delete', $rag);

        $name = $rag->name;
        $rag->delete();

        return response()->json([
            'message' => "RAG \"{$name}\" berhasil dihapus.",
        ]);
    }

    /**
     * POST /api/admin/rags/{rag}/toggle
     */
    public function toggle(Rag $rag)
    {
        Gate::authorize('toggle', $rag);

        $rag->update(['is_active' => ! $rag->is_active]);

        return response()->json([
            'message' => $rag->is_active ? 'RAG diaktifkan.' : 'RAG dinonaktifkan.',
            'rag'     => RagRepo::get($rag->id),
        ]);
    }

    /**
     * GET /api/admin/rags/global?domain=
     */
    public function globalList(Request $request)
    {
        $domain = trim((string) $request->query('domain', ''));

        if ($domain === '') {
            return response()->json(['rags' => []]);
        }

        return response()->json([
            'rags' => RagRepo::globalByDomain($domain),
        ]);
    }

    /**
     * POST /api/admin/rags/copy
     */
    public function copy(Request $request)
    {
        $validated = $request->validate([
            'ragIds'   => 'required|array|min:1',
            'ragIds.*' => 'integer|exists:rags,id',
        ]);

        $user = $request->user();
        $copied = [];

        $rags = Rag::whereIn('id', $validated['ragIds'])
            ->whereNull('user_id')
            ->where('is_active', 1)
            ->get();

        foreach ($rags as $source) {
            Gate::authorize('copy', $source);

            $copy = Rag::create([
                'user_id'     => $user->id,
                'name'        => $source->name,
                'domain'      => $source->domain,
                'prompt'      => $source->prompt,
                'description' => $source->description,
                'is_active'   => true,
            ]);

            $copied[] = RagRepo::serialize($copy);
        }

        return response()->json([
            'message' => count($copied) . ' RAG berhasil di-copy.',
            'rags'    => $copied,
        ]);
    }

    /**
     * GET /api/admin/rags/domains-by-user?user_id=
     * Domain unik milik user tertentu (admin only).
     */
    public function domainsByUser(Request $request)
    {
        if (! $request->user()->isAdmin()) {
            abort(403, 'Akses ditolak.');
        }

        $userId = (int) $request->query('user_id', 0);

        if ($userId <= 0) {
            return response()->json(['domains' => []]);
        }

        return response()->json([
            'domains' => RagRepo::domainsByUser($userId),
        ]);
    }
}