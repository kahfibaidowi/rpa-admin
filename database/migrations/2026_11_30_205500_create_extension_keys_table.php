<?php
// database/migrations/xxxx_create_extension_keys_table.php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('extension_keys', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')
                ->constrained('users')
                ->cascadeOnDelete();
            $table->string('name', 100);            // nama key, mis. "Browser Kantor"
            $table->string('key_prefix', 16);       // 8 char pertama untuk preview di tabel
            $table->string('api_key_hash', 64)->unique(); // SHA-256 hex dari key
            $table->timestamp('last_used_at')->nullable();
            $table->timestamps();

            $table->index('user_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('extension_keys');
    }
};
