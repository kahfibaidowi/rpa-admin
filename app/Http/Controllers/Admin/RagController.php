<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Rag;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;

class RagController extends Controller
{
    public function index()
    {
        Gate::authorize('viewAny', Rag::class);

        return Inertia::render('Admin/Rags/Index');
    }

    public function create()
    {
        Gate::authorize('create', Rag::class);

        return Inertia::render('Admin/Rags/Form', [
            'ragId' => null,
        ]);
    }

    public function edit(Rag $rag)
    {
        Gate::authorize('update', $rag);

        return Inertia::render('Admin/Rags/Form', [
            'ragId' => $rag->id,
        ]);
    }

    public function copy()
    {
        Gate::authorize('create', Rag::class);

        return Inertia::render('Admin/Rags/Copy');
    }
}