<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('knowledge_base', function (Blueprint $table) {
            // Relasi ke RAG asal (domain filter KB diambil dari RAG via rag_id).
            // nullOnDelete: KB tetap ada (riwayat), rag_id jadi NULL saat RAG dihapus.
            $table->foreignId('rag_id')
                ->nullable()
                ->after('user_id')
                ->constrained('rags')
                ->nullOnDelete();

            $table->index('rag_id');
        });
    }

    public function down(): void
    {
        Schema::table('knowledge_base', function (Blueprint $table) {
            $table->dropForeign(['rag_id']);
            $table->dropIndex(['rag_id']);
            $table->dropColumn('rag_id');
        });
    }
};
