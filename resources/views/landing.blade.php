<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>AI Automator — Otomasi Web dengan AI</title>
    <meta name="description" content="Otomasi tugas web berulang dengan AI. Buat template, jalankan, dan pantau hasilnya.">
    <link rel="preconnect" href="https://fonts.bunny.net">
    <link href="https://fonts.bunny.net/css?family=figtree:400,500,600,700&display=swap" rel="stylesheet">
    <style>
        *, *::before, *::after { box-sizing: border-box; }
        html { -webkit-text-size-adjust: 100%; }
        body {
            margin: 0;
            font-family: 'Figtree', system-ui, -apple-system, sans-serif;
            background: #f8fafc;
            color: #0f172a;
            line-height: 1.6;
            -webkit-font-smoothing: antialiased;
        }
        @media (prefers-color-scheme: dark) {
            body { background: #020617; color: #e2e8f0; }
            .card { background: #0f172a !important; border-color: #1e293b !important; }
            .muted { color: #94a3b8 !important; }
            .border-line { border-color: #1e293b !important; }
            .btn-secondary { background: #0f172a !important; border-color: #1e293b !important; color: #e2e8f0 !important; }
            .btn-secondary:hover { background: #1e293b !important; }
            .step-num { background: #312e81; color: #c7d2fe; }
            .hero-visual { background: #0f172a; border-color: #1e293b; }
        }

        .container { max-width: 1080px; margin: 0 auto; padding: 0 24px; }

        /* Header */
        .header {
            border-bottom: 1px solid #e2e8f0;
            padding: 16px 0;
            position: sticky;
            top: 0;
            background: inherit;
            z-index: 10;
        }
        .header-inner {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 16px;
        }
        .brand {
            display: flex;
            align-items: center;
            gap: 10px;
            font-weight: 700;
            font-size: 16px;
            text-decoration: none;
            color: inherit;
        }
        .brand-icon {
            width: 32px; height: 32px;
            border-radius: 8px;
            background: #4f46e5;
            display: flex; align-items: center; justify-content: center;
            color: #fff;
            font-size: 16px;
            font-weight: 700;
        }
        .nav { display: flex; align-items: center; gap: 8px; }

        /* Buttons */
        .btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            padding: 8px 16px;
            border-radius: 6px;
            font-size: 14px;
            font-weight: 600;
            text-decoration: none;
            border: 1px solid transparent;
            cursor: pointer;
            transition: background 0.15s, border-color 0.15s;
        }
        .btn-primary {
            background: #4f46e5;
            color: #fff;
        }
        .btn-primary:hover { background: #4338ca; }
        .btn-secondary {
            background: #fff;
            color: #0f172a;
            border-color: #e2e8f0;
        }
        .btn-secondary:hover { background: #f1f5f9; }
        .btn-lg { padding: 10px 20px; font-size: 15px; }

        /* Hero — 2 kolom, tanpa border */
        .hero { padding: 72px 0 56px; }
        .hero-grid {
            display: grid;
            grid-template-columns: 1.1fr 1fr;
            gap: 48px;
            align-items: center;
        }
        .hero-title {
            font-size: 40px;
            font-weight: 700;
            line-height: 1.15;
            margin: 0 0 16px;
            letter-spacing: -0.02em;
        }
        .hero-subtitle {
            font-size: 17px;
            margin: 0 0 28px;
            max-width: 520px;
        }
        .hero-actions {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
        }
        .hero-visual {
            background: #fff;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 16px;
            aspect-ratio: 4 / 3;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .hero-visual svg { width: 100%; height: 100%; }

        /* Section — tanpa border, title center */
        .section { padding: 56px 0; }
        .section-head {
            text-align: center;
            max-width: 560px;
            margin: 0 auto 36px;
        }
        .section-title {
            font-size: 24px;
            font-weight: 700;
            margin: 0 0 8px;
            letter-spacing: -0.01em;
        }
        .section-subtitle {
            font-size: 15px;
            margin: 0;
        }

        /* Features grid */
        .features {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
            gap: 16px;
        }
        .card {
            background: #fff;
            border: 1px solid #e2e8f0;
            border-radius: 10px;
            padding: 20px;
        }
        .card-icon {
            width: 36px; height: 36px;
            border-radius: 8px;
            background: #eef2ff;
            color: #4f46e5;
            display: flex; align-items: center; justify-content: center;
            margin-bottom: 12px;
        }
        @media (prefers-color-scheme: dark) {
            .card-icon { background: #1e1b4b; color: #a5b4fc; }
        }
        .card h3 {
            font-size: 15px;
            font-weight: 600;
            margin: 0 0 6px;
        }
        .card p {
            font-size: 14px;
            margin: 0;
        }

        /* Steps */
        .steps {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
            gap: 24px;
            max-width: 900px;
            margin: 0 auto;
        }
        .step {
            display: flex;
            gap: 12px;
        }
        .step-num {
            flex-shrink: 0;
            width: 28px; height: 28px;
            border-radius: 50%;
            background: #e0e7ff;
            color: #4338ca;
            display: flex; align-items: center; justify-content: center;
            font-size: 13px;
            font-weight: 700;
        }
        .step h3 { font-size: 14px; font-weight: 600; margin: 2px 0 4px; }
        .step p { font-size: 13px; margin: 0; }

        /* Footer — border sama dengan header */
        .footer {
            border-top: 1px solid #e2e8f0;
            padding: 24px 0;
            font-size: 13px;
            text-align: center;
        }

        .muted { color: #64748b; }

        @media (max-width: 768px) {
            .hero-grid { grid-template-columns: 1fr; gap: 32px; }
            .hero-visual { order: -1; aspect-ratio: 16 / 9; }
        }
        @media (max-width: 640px) {
            .hero { padding: 48px 0 32px; }
            .hero-title { font-size: 30px; }
            .section { padding: 40px 0; }
        }
    </style>
</head>
<body>
    {{-- Header --}}
    <header class="header border-line">
        <div class="container header-inner">
            <a href="/" class="brand">
                <span class="brand-icon">A</span>
                AI Automator
            </a>
            <nav class="nav">
                @auth
                    <a href="/admin" class="btn btn-primary">Dashboard</a>
                @else
                    <a href="/login" class="btn btn-secondary">Masuk</a>
                @endauth
            </nav>
        </div>
    </header>

    <main>
        {{-- Hero --}}
        <section class="hero">
            <div class="container hero-grid">
                <div>
                    <h1 class="hero-title">
                        Otomasi tugas web<br>
                        dengan bantuan AI.
                    </h1>
                    <p class="hero-subtitle muted">
                        Buat template langkah, jalankan otomatis di browser,
                        dan pantau hasilnya. Cocok untuk tugas berulang
                        seperti login, isi form, dan navigasi.
                    </p>
                    <div class="hero-actions">
                        @auth
                            <a href="/admin" class="btn btn-primary btn-lg">Buka Dashboard</a>
                        @else
                            <a href="/login" class="btn btn-primary btn-lg">Mulai Sekarang</a>
                            <a href="#fitur" class="btn btn-secondary btn-lg">Pelajari</a>
                        @endauth
                    </div>
                </div>

                {{-- Ilustrasi --}}
                <div class="hero-visual">
                    <svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" fill="none">
                        {{-- Browser window --}}
                        <rect x="30" y="40" width="340" height="220" rx="10" fill="#f1f5f9" stroke="#cbd5e1"/>
                        <rect x="30" y="40" width="340" height="32" rx="10" fill="#e2e8f0"/>
                        <circle cx="50" cy="56" r="5" fill="#ef4444"/>
                        <circle cx="66" cy="56" r="5" fill="#f59e0b"/>
                        <circle cx="82" cy="56" r="5" fill="#22c55e"/>

                        {{-- Form fields --}}
                        <rect x="60" y="100" width="120" height="10" rx="5" fill="#cbd5e1"/>
                        <rect x="60" y="124" width="280" height="24" rx="6" fill="#fff" stroke="#cbd5e1"/>
                        <rect x="60" y="160" width="120" height="10" rx="5" fill="#cbd5e1"/>
                        <rect x="60" y="184" width="280" height="24" rx="6" fill="#fff" stroke="#cbd5e1"/>

                        {{-- Button --}}
                        <rect x="60" y="222" width="100" height="26" rx="6" fill="#4f46e5"/>
                        <rect x="80" y="231" width="60" height="8" rx="4" fill="#fff"/>

                        {{-- Cursor --}}
                        <path d="M280 200 L280 230 L288 222 L294 234 L300 231 L294 219 L304 219 Z" fill="#0f172a" stroke="#fff" stroke-width="2"/>

                        {{-- Sparkle / AI --}}
                        <circle cx="330" cy="80" r="16" fill="#eef2ff"/>
                        <path d="M330 72 L332 78 L338 80 L332 82 L330 88 L328 82 L322 80 L328 78 Z" fill="#4f46e5"/>
                    </svg>
                </div>
            </div>
        </section>

        {{-- Fitur --}}
        <section class="section" id="fitur">
            <div class="container">
                <div class="section-head">
                    <h2 class="section-title">Yang bisa dilakukan</h2>
                    <p class="section-subtitle muted">
                        Alat sederhana untuk mengotomasi pekerjaan web berulang.
                    </p>
                </div>

                <div class="features">
                    <div class="card">
                        <div class="card-icon">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M4 7V4h16v3"/>
                                <path d="M9 20h6"/>
                                <path d="M12 4v16"/>
                            </svg>
                        </div>
                        <h3>Template RAG</h3>
                        <p class="muted">Simpan langkah sebagai template per domain. Pakai ulang kapan saja.</p>
                    </div>
                    <div class="card">
                        <div class="card-icon">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <rect x="2" y="3" width="20" height="14" rx="2"/>
                                <path d="M8 21h8"/>
                                <path d="M12 17v4"/>
                            </svg>
                        </div>
                        <h3>Otomasi Browser</h3>
                        <p class="muted">Jalankan langkah otomatis di browser: klik, isi form, navigasi.</p>
                    </div>
                    <div class="card">
                        <div class="card-icon">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M3 3v18h18"/>
                                <path d="M7 14l4-4 4 4 5-5"/>
                            </svg>
                        </div>
                        <h3>Riwayat & Knowledge Base</h3>
                        <p class="muted">Setiap langkah tersimpan. Lihat kembali apa yang sudah dijalankan.</p>
                    </div>
                    <div class="card">
                        <div class="card-icon">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                                <circle cx="9" cy="7" r="4"/>
                                <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
                                <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                            </svg>
                        </div>
                        <h3>Multi-User</h3>
                        <p class="muted">Admin kelola akun & template global. User punya template sendiri.</p>
                    </div>
                </div>
            </div>
        </section>

        {{-- Cara kerja --}}
        <section class="section">
            <div class="container">
                <div class="section-head">
                    <h2 class="section-title">Cara kerja</h2>
                    <p class="section-subtitle muted">Tiga langkah sederhana.</p>
                </div>

                <div class="steps">
                    <div class="step">
                        <div class="step-num">1</div>
                        <div>
                            <h3>Buat template</h3>
                            <p class="muted">Tulis langkah atau copy dari template global.</p>
                        </div>
                    </div>
                    <div class="step">
                        <div class="step-num">2</div>
                        <div>
                            <h3>Jalankan</h3>
                            <p class="muted">Pilih template, klik jalankan. AI mengeksekusi di browser.</p>
                        </div>
                    </div>
                    <div class="step">
                        <div class="step-num">3</div>
                        <div>
                            <h3>Pantau hasil</h3>
                            <p class="muted">Lihat status, hasil, dan riwayat langkah.</p>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    </main>

    {{-- Footer — border sama dengan header --}}
    <footer class="footer border-line">
        <div class="container">
            <p class="muted" style="margin:0;">
                &copy; {{ date('Y') }} UNS Madiun. Semua hak dilindungi.
            </p>
        </div>
    </footer>
</body>
</html>