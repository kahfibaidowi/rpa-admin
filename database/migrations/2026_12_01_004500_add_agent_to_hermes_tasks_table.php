<?php
// database/migrations/xxxx_add_agent_to_hermes_tasks_table.php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('hermes_tasks', function (Blueprint $table) {
            // Agent yang menjalankan task:
            // - hermes    : agent Hermes (saat ini, via Sumopod)
            // - playwright: agent Playwright (workspace terpisah, lihat PLAYWRIGHT-AGENT.md)
            $table->enum('agent', ['hermes', 'playwright'])
                ->default('hermes')
                ->after('personality');
        });
    }

    public function down(): void
    {
        Schema::table('hermes_tasks', function (Blueprint $table) {
            $table->dropColumn('agent');
        });
    }
};
