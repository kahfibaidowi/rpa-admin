<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ isset($error) ? 'Login Gagal' : 'Login Berhasil' }}</title>
    <style>
        body {
            font-family: system-ui, -apple-system, sans-serif;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            margin: 0;
            background: #f8fafc;
            color: #0f172a;
        }
        .box {
            text-align: center;
            padding: 24px;
            max-width: 320px;
        }
        .icon {
            font-size: 40px;
            margin-bottom: 12px;
        }
        h1 {
            font-size: 16px;
            font-weight: 600;
            margin: 0 0 6px;
        }
        p {
            font-size: 13px;
            color: #64748b;
            margin: 0;
        }
        @media (prefers-color-scheme: dark) {
            body { background: #020617; color: #f1f5f9; }
            p { color: #94a3b8; }
        }
    </style>
</head>
<body>
    <div class="box">
        @if(isset($error))
            <div class="icon">⚠️</div>
            <h1>Login Gagal</h1>
            <p>{{ $error }}</p>
        @else
            <div class="icon">✅</div>
            <h1>Login Berhasil</h1>
            <p>Menutup jendela...</p>
        @endif
    </div>

    <script>
        (function () {
            var payload = {!! isset($error)
                ? json_encode(['type' => 'google-login-error', 'message' => $error])
                : json_encode(['type' => 'google-login-success']) !!};

            var origin = {!! json_encode(config('app.url')) !!};

            try {
                if (window.opener && !window.opener.closed) {
                    window.opener.postMessage(payload, origin);
                }
            } catch (e) {
                console.error(e);
            }

            // Tutup popup setelah 300ms (beri waktu postMessage terkirim)
            setTimeout(function () {
                window.close();
            }, 300);
        })();
    </script>
</body>
</html>