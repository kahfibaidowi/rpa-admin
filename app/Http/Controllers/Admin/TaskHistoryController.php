<?php
// app/Http/Controllers/Admin/TaskHistoryController.php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Inertia\Inertia;

class TaskHistoryController extends Controller
{
    public function index()
    {
        return Inertia::render('Admin/TaskHistory/Index');
    }
}
