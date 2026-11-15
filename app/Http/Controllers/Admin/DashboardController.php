<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\KnowledgeBase;
use App\Models\Rag;
use App\Models\User;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index()
    {
        $user = auth()->user();

        $props = [];

        // Summary khusus admin
        if ($user?->isAdmin()) {
            $props['stats'] = [
                'total_users' => User::count(),
                'total_rags'  => Rag::count(),
                'total_kb'    => KnowledgeBase::count(),
            ];
        }

        return Inertia::render('Admin/Dashboard', $props);
    }
}
