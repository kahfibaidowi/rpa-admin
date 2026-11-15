<?php
// database/migrations/xxxx_create_hermes_tasks_table.php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('hermes_tasks', function (Blueprint $table) {
            $table->string('id', 64)->primary();
            $table->unsignedBigInteger('user_id')->nullable();
            $table->text('goal');
            $table->string('url', 500)->nullable();
            $table->string('personality', 50)->nullable();
            $table->json('selected_rag')->nullable();

            $table->enum('status', [
                'queued', 'running', 'done', 'error', 'cancelled'
            ])->default('queued');

            $table->json('progress')->nullable();
            $table->json('result')->nullable();
            $table->text('error')->nullable();

            $table->timestamp('started_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();

            $table->index('status');
            $table->index('user_id');
            $table->index('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('hermes_tasks');
    }
};