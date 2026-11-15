<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Inertia\Inertia;

class AutomationController extends Controller
{
    public function index()
    {
        return Inertia::render('Admin/Automation/Index');
    }
}