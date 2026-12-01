<?php

use Illuminate\Support\Facades\Route;

// Admin Controllers (halaman Inertia)
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\RagController;
use App\Http\Controllers\Admin\AutomationController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\Admin\KnowledgeBaseController;
use App\Http\Controllers\Admin\TaskHistoryController;
use App\Http\Controllers\ProfileController;

// API Controllers (JSON, session auth + CSRF)
use App\Http\Controllers\Api\RagController as ApiRagController;
use App\Http\Controllers\Api\UserController as ApiUserController;
use App\Http\Controllers\Api\Admin\AutomationController as ApiAutomationController;
use App\Http\Controllers\Api\Admin\KnowledgeBaseController as ApiKnowledgeBaseController;
use App\Http\Controllers\Api\TaskHistoryController as ApiTaskHistoryController;
use App\Http\Controllers\Api\TelegramLinkController as ApiTelegramLinkController;
use App\Http\Controllers\Api\ExtensionKeyController as ApiExtensionKeyController;
use App\Http\Controllers\Api\ProfileController as ApiProfileController;

/*
|--------------------------------------------------------------------------
| Landing page (Blade)
|--------------------------------------------------------------------------
*/
Route::get('/', function () {
    if (auth()->check()) {
        return redirect('/admin');
    }
    return view('landing');
})->name('landing');

/*
|--------------------------------------------------------------------------
| Halaman Admin (Inertia)
|--------------------------------------------------------------------------
*/
Route::middleware(['auth', 'verified'])->prefix('admin')->group(function () {
    Route::get('/', [DashboardController::class, 'index'])->name('admin.dashboard');

    // RAG
    Route::get('rags', [RagController::class, 'index'])->name('admin.rags.index');
    Route::get('rags/create', [RagController::class, 'create'])->name('admin.rags.create');
    Route::get('rags/copy', [RagController::class, 'copy'])->name('admin.rags.copy');
    Route::get('rags/{rag}/edit', [RagController::class, 'edit'])->name('admin.rags.edit');

    // Knowledge Base
    Route::get('knowledge-base', [KnowledgeBaseController::class, 'index'])
        ->name('admin.knowledge-base.index');

    // Automation
    Route::get('automation', [AutomationController::class, 'index'])->name('admin.automation.index');

    // Task History
    Route::get('tasks', [TaskHistoryController::class, 'index'])->name('admin.tasks.index');

    // Users (admin only)
    Route::middleware('role.admin')->group(function () {
        Route::get('users', [UserController::class, 'index'])->name('admin.users.index');
        Route::get('users/create', [UserController::class, 'create'])->name('admin.users.create');
        Route::get('users/{user}/edit', [UserController::class, 'edit'])->name('admin.users.edit');
    });
});

/*
|--------------------------------------------------------------------------
| Halaman Profil (Inertia)
|--------------------------------------------------------------------------
*/
Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
});

/*
|--------------------------------------------------------------------------
| API RAG — hybrid auth (session web ATAU X-API-Token extension)
|--------------------------------------------------------------------------
*/
Route::prefix('api')->middleware('hybrid.auth')->group(function () {
    Route::get('rags', [ApiRagController::class, 'index']);
    Route::get('rags/type/domains', [ApiRagController::class, 'domains']);
});

/*
|--------------------------------------------------------------------------
| API RAG & Users (session auth)
|--------------------------------------------------------------------------
*/
Route::middleware(['auth', 'verified'])->prefix('api')->group(function () {
    // RAG — spesifik dulu (jangan sampai tertangkap {rag})
    Route::post('rags/type/copy', [ApiRagController::class, 'copy']);
    Route::post('rags', [ApiRagController::class, 'store']);

    // RAG — dinamis
    Route::get('rags/{rag}', [ApiRagController::class, 'show']);
    Route::put('rags/{rag}', [ApiRagController::class, 'update']);
    Route::delete('rags/{rag}', [ApiRagController::class, 'destroy']);
    Route::post('rags/{rag}/toggle', [ApiRagController::class, 'toggle']);

    // Knowledge Base (semua user login, repo membatasi per role)
    Route::get('knowledge_bases', [ApiKnowledgeBaseController::class, 'index']);
    Route::post('knowledge_bases', [ApiKnowledgeBaseController::class, 'store']);
    Route::put('knowledge_bases/{knowledgeBase}', [ApiKnowledgeBaseController::class, 'update']);
    Route::delete('knowledge_bases/{knowledgeBase}', [ApiKnowledgeBaseController::class, 'destroy']);

    // Task History (semua user login, repo membatasi per role)
    Route::get('tasks', [ApiTaskHistoryController::class, 'index']);
    Route::get('tasks/{task}', [ApiTaskHistoryController::class, 'show']);

    // Telegram — konfigurasi link/unlink dari web
    Route::get('telegram/link', [ApiTelegramLinkController::class, 'status']);
    Route::post('telegram/link-token', [ApiTelegramLinkController::class, 'generateToken']);
    Route::delete('telegram/link', [ApiTelegramLinkController::class, 'unlink']);

    // Extension Keys — kelola API key untuk extension client
    Route::get('extension-keys', [ApiExtensionKeyController::class, 'index']);
    Route::post('extension-keys', [ApiExtensionKeyController::class, 'store']);
    Route::delete('extension-keys/{extensionKey}', [ApiExtensionKeyController::class, 'destroy']);

    // Users (admin only)
    Route::middleware('role.admin')->group(function () {
        Route::get('users', [ApiUserController::class, 'index']);
        Route::get('users/{user}', [ApiUserController::class, 'show']);
        Route::post('users', [ApiUserController::class, 'store']);
        Route::put('users/{user}', [ApiUserController::class, 'update']);
        Route::delete('users/{user}', [ApiUserController::class, 'destroy']);
        Route::post('users/{user}/toggle', [ApiUserController::class, 'toggle']);

        // Task History — hapus task (admin only)
        Route::delete('tasks/{task}', [ApiTaskHistoryController::class, 'destroy']);
    });
});

/*
|--------------------------------------------------------------------------
| API RAG — untuk form copy & automation (semua user login)
|--------------------------------------------------------------------------
| Tetap di /api/admin/rags/* karena:
| - form copy butuh RAG global (bukan milik user)
| - automation butuh owners untuk dropdown admin
|--------------------------------------------------------------------------
*/
Route::middleware(['auth', 'verified'])->prefix('api/admin')->group(function () {
    Route::get('rags/owners', [ApiRagController::class, 'owners']);
    Route::get('rags/global', [ApiRagController::class, 'globalList']);
});

/*
|--------------------------------------------------------------------------
| API Automation (semua user login)
|--------------------------------------------------------------------------
*/
Route::middleware(['auth', 'verified'])->prefix('api/admin/automation')->group(function () {
    Route::get('rag-options', [ApiAutomationController::class, 'ragOptions']);
    Route::post('run', [ApiAutomationController::class, 'run']);
    Route::get('status', [ApiAutomationController::class, 'status']);
    Route::post('cancel', [ApiAutomationController::class, 'cancel']);
});

/*
|--------------------------------------------------------------------------
| API Profil
|--------------------------------------------------------------------------
*/
Route::middleware('auth')->prefix('api')->group(function () {
    Route::patch('profile', [ApiProfileController::class, 'update']);
    Route::put('password', [ApiProfileController::class, 'updatePassword']);
    Route::delete('profile', [ApiProfileController::class, 'destroy']);
});


require __DIR__.'/auth.php';