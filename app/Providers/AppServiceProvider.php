<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Process;
use Illuminate\Support\Facades\App;
use App\Models\User;
use App\Policies\UserPolicy;
use App\Models\Rag;
use App\Policies\RagPolicy;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        Gate::policy(User::class, UserPolicy::class);
        Gate::policy(Rag::class, RagPolicy::class);

        // Listener NotifyTelegramOnTaskCompleted otomatis ter-discovery
        // dari app/Listeners (jangan daftar ulang eksplisit → notifikasi dobel).

        if (App::isLocal()) {
            $this->registerDevCommand();
        }
    }

    /**
     * Membuat custom command artisan dev secara programatis
     */
    protected function registerDevCommand(): void
    {
        \Illuminate\Foundation\Console\AboutCommand::add('Development Server', fn () => ['Status' => 'Ready']);

        \Illuminate\Support\Facades\Artisan::command('dev', function () {
            $this->info('Memulai: serve + vite + queue worker (tanpa timeout)...');

            Process::concurrently(function ($pool) {
                $pool->path(base_path())
                    ->forever()
                    ->command('php artisan serve');

                $pool->path(base_path())
                    ->forever()
                    ->command('pnpm dev');

                // ⭐ Queue worker untuk RunHermesTaskJob
                $pool->path(base_path())
                    ->forever()
                    ->command('php artisan queue:work --tries=1 --timeout=600');
            });
        })->purpose('Menjalankan serve + vite + queue worker secara bersamaan tanpa timeout');
    }
}