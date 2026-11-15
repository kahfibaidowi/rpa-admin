<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('knowledge_base', function (Blueprint $table) {
            // Hapus unique lama (domain, goal)
            $table->dropUnique(['domain', 'goal']);
        });

        Schema::table('knowledge_base', function (Blueprint $table) {
            $table->foreignId('user_id')
                ->nullable()
                ->after('id')
                ->constrained('users')
                ->cascadeOnDelete();

            $table->index('user_id');

            // Unique baru: (user_id, domain, goal)
            // NULL user_id (system) tidak di-enforce unique oleh MySQL,
            // validasi duplikat di aplikasi.
            $table->unique(['user_id', 'domain', 'goal']);
        });
    }

    public function down(): void
    {
        Schema::table('knowledge_base', function (Blueprint $table) {
            $table->dropUnique(['user_id', 'domain', 'goal']);
            $table->dropForeign(['user_id']);
            $table->dropIndex(['user_id']);
            $table->dropColumn('user_id');
        });

        Schema::table('knowledge_base', function (Blueprint $table) {
            $table->unique(['domain', 'goal']);
        });
    }
};