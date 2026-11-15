<?php
// database/migrations/xxxx_xx_xx_xxxxxx_create_knowledge_base_table.php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('knowledge_base', function (Blueprint $table) {
            $table->id();
            $table->string('domain', 255);
            $table->string('goal', 255);
            $table->json('steps');
            $table->timestamps();

            $table->unique(['domain', 'goal']);
            $table->index('domain');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('knowledge_base');
    }
};