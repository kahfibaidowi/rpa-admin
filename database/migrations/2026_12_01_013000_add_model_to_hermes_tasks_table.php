<?php
// database/migrations/xxxx_add_model_to_hermes_tasks_table.php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('hermes_tasks', function (Blueprint $table) {
            // Model LLM yang dipakai agent (khusus playwright: glm-5.3-flash dll).
            // Null = pakai default agent.
            $table->string('model', 100)->nullable()->after('agent');
        });
    }

    public function down(): void
    {
        Schema::table('hermes_tasks', function (Blueprint $table) {
            $table->dropColumn('model');
        });
    }
};
