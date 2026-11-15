<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@example.com'],
            [
                'name'      => 'Admin',
                'password'  => Hash::make('password'),
                'role'      => 'admin',
                'is_active' => true,
            ]
        );

        User::updateOrCreate(
            ['email' => 'user@example.com'],
            [
                'name'      => 'User Test',
                'password'  => Hash::make('password'),
                'role'      => 'user',
                'is_active' => true,
            ]
        );

        $this->command->info('✅ User seeder selesai:');
        $this->command->info('   Admin: admin@example.com / password');
        $this->command->info('   User : user@example.com / password');
    }
}