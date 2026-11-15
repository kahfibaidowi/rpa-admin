<?php
// database/migrations/xxxx_add_source_to_hermes_tasks_table.php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('hermes_tasks', function (Blueprint $table) {
            $table->enum('source', ['web', 'api', 'telegram'])
                ->default('web')
                ->after('status');

            $table->string('telegram_chat_id')->nullable()->after('source');

            $table->index('source');
        });
    }

    public function down(): void
    {
        Schema::table('hermes_tasks', function (Blueprint $table) {
            $table->dropIndex(['source']);
            $table->dropColumn(['source', 'telegram_chat_id']);
        });
    }
};
