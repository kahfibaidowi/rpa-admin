<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Rag;
use App\Repositories\RagRepo;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class RagController extends Controller
{
    /**
     * GET /api/rags
     * Query: user, domain, is_active, q, per_page, page
     */
    public function index(Request $request)
    {
        Gate::authorize('viewAny', Rag::class);

        return response()->json(RagRepo::gets([
            'user'      => $request->query('user', ''),
            'domain'    => $request->query('domain', ''),
            'is_active' => $request->query('is_active', ''),
            'q'         => $request->query('q', ''),
            'per_page'  => $request->query('per_page', ''),
            'page'      => $request->query('page', 1),
        ], $request->user()));
    }

    /**
     * GET /api/rags/type/domains
     * Query: user, q
     */
    public function domains(Request $request)
    {
        Gate::authorize('viewAny', Rag::class);

        return response()->json([
            'domains' => RagRepo::domains([
                'user' => $request->query('user', ''),
                'q'    => $request->query('q', ''),
            ], $request->user()),
        ]);
    }

    /**
     * GET /api/rags/{rag}
     * Detail (untuk form edit).
     */
    public function show(Rag $rag)
    {
        Gate::authorize('view', $rag);

        return response()->json([
            'rag' => RagRepo::get($rag->id),
        ]);
    }

    /**
     * POST /api/rags
     * Admin: template global (user_id = null).
     * User : private (user_id = auth).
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
            // Admin: template global. User: private.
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
     * POST /api/rags/type/copy
     * Hanya user (admin tidak bisa copy).
     * Body: { ragIds: [1,2,3] }
     */
    public function copy(Request $request)
    {
        // ⭐ Admin tidak bisa copy dari template
        if ($request->user()->isAdmin()) {
            abort(403, 'Admin tidak bisa copy dari template.');
        }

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
     * PUT /api/rags/{rag}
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
     * DELETE /api/rags/{rag}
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
     * POST /api/rags/{rag}/toggle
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
     * GET /api/admin/rags/owners
     */
    public function owners(Request $request)
    {
        Gate::authorize('viewAny', Rag::class);

        return response()->json([
            'owners' => RagRepo::ragOwners(),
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
}