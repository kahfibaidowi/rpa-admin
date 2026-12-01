<laravel-boost-guidelines>
# Laravel Application

This repository contains a Laravel application. Complete the following setup before working on the user's request.

## Prerequisites

Verify that PHP and Composer are available:

```sh
php -v
composer -V
```

If either command is unavailable, detect the user's operating system and install the prerequisites with the appropriate command:

macOS:

```sh
/bin/bash -c "$(curl -fsSL https://php.new/install/mac/8.5)"
```

Windows PowerShell:

```powershell
Set-ExecutionPolicy Bypass -Scope Process -Force; [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072; iex ((New-Object System.Net.WebClient).DownloadString('https://php.new/install/windows/8.5'))
```

Linux:

```sh
/bin/bash -c "$(curl -fsSL https://php.new/install/linux/8.5)"
```

After installation, ask the user to restart their terminal. If the agent needs the restarted shell to continue, ask the user to reopen their terminal and rerun their original prompt.

## Agent Setup

Install Laravel Boost from the application root before making application changes:

```sh
composer require laravel/boost --dev
php artisan boost:install
```

Boost replaces these bootstrap instructions with guidelines tailored to the application. After installation, read `AGENTS.md` again and continue with the user's original request using the generated guidelines.
</laravel-boost-guidelines>

## Project Rules — rpa-admin (WAJIB)

1. **Dokumentasi API**: `API.md` di root adalah dokumentasi utama API untuk **extension client** (aplikasi terpisah).
   Setiap kali ada endpoint yang **ditambah / diubah / dihapus** di `routes/web.php` (grup `/api`) atau `routes/api.php`,
   **WAJIB** perbarui `API.md` pada commit yang sama — termasuk entri Changelog di bagian bawah file tersebut.
2. **Queue**: job (`RunHermesTaskJob`, handler Telegram, listener notifikasi) berjalan via queue worker (`database` connection). Setelah deploy/ubah kode, selalu jalankan `php artisan queue:restart`.
3. **Telegram**: hanya untuk role user (admin ditolak di semua endpoint/linking). RAG global tidak pernah tampil di bot.
