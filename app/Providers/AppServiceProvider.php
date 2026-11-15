<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Process;
use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\Event;
use App\Models\User;
use App\Policies\UserPolicy;
use App\Models\Rag;
use App\Policies\RagPolicy;
use App\Events\HermesTaskCompleted;
use App\Listeners\NotifyTelegramOnTaskCompleted;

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

        // Notifikasi Telegram saat task Hermes selesai (dijalankan via queue)
        Event::listen(HermesTaskCompleted::class, NotifyTelegramOnTaskCompleted::class);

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