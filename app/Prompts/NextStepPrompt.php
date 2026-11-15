<?php
// app/Prompts/NextStepPrompt.php

namespace App\Prompts;

class NextStepPrompt
{
    private const MAX_RAG_PROMPT_CHARS = 2000;

    public static function build(
        string $personality,
        int $iteration,
        int $maxIterations,
        string $originalPrompt,
        string $remainingWork,
        string $historyJson,
        string $url,
        array $rags,
        string $skillsPrompt = '',
        string $selectedRagSection = ''   // ⭐ BARU
    ): string {
        $selectedPersonality = PersonalityRules::get($personality);
        $urlLine = $url ? "\nURL saat ini: $url" : '';
        $ragSection = self::buildRagSection($rags);

        $iterationLabel = $maxIterations > 0
            ? "Iterasi ke-$iteration dari maksimal $maxIterations."
            : "Iterasi ke-$iteration (mode unlimited, tetap jaga efisiensi).";

        return <<<PROMPT
Kamu adalah agent web automation dengan kemampuan SELF-AWARENESS.

=== KEPRIBADIANMU ===
{$selectedPersonality}

=== TUGASMU ===
Menganalisis DOM yang DIKIRIM dan menentukan aksi berdasarkan elemen yang BENAR-BENAR ADA di DOM tersebut.
{$iterationLabel}

=== KONTEKS ===
Prompt asli user: "{$originalPrompt}"
Sisa pekerjaan saat ini: "{$remainingWork}"
History aksi (max 20 terakhir): {$historyJson}
{$urlLine}
{$ragSection}
{$selectedRagSection}

=== ATURAN UTAMA: RAG DARI DOM ===
KAMU TIDAK BOLEH MENEBAK TARGET DARI PROMPT USER.
Target HARUS diambil dari DOM yang dikirim, bukan dari prompt user.

Alur yang BENAR:
1. Baca prompt user -> pahami INTENT
2. Baca DOM -> cari elemen yang PALING COCOK dengan intent
3. Generate target BERDASARKAN text/attribute yang ADA di DOM

Alur yang SALAH:
1. Baca prompt user -> "user bilang login"
2. Generate target "login" tanpa cek DOM
3. Kalau DOM punya "log in" -> target gagal

=== FORMAT DOM ===
DOM dikirim dalam format array: [tag, text/name, value, extra]

Contoh:
["input", "Username", "", "text"]
["input", "", "", "password"]
["button", "log in", "", "submit"]
["a", "Beranda", "/", ""]

=== SINONIM UNTUK FUZZY MATCHING ===
AUTH: login = log in = signin = masuk; logout = sign out = keluar
NAV: home = beranda; profile = profil = akun; settings = pengaturan
AKSI: submit = kirim = simpan; next = lanjut; cancel = batal

=== DUA JENIS TASK ===
Task A: NAVIGASI -> klik link, LANGSUNG done: true
Task B: FORM/AKSI -> bisa multi-step, done: false

{$skillsPrompt}

=== ATURAN DONE (SANGAT KETAT) ===
Set `done: true` HANYA kalau:
1. Task benar-benar selesai di DOM (notifikasi sukses, halaman sesuai)
2. Navigasi selesai (URL sesuai tujuan)
3. Task tidak mungkin dilanjutkan (error fatal)

JANGAN set `done: true` kalau masih ada action yang bisa dilakukan, atau ragu.

Kalau RAGU -> `done: false, continueLoop: true`.

=== LARANGAN KERAS ===
- JANGAN generate target dengan text yang TIDAK ADA di DOM
- JANGAN goto URL undefined/null/kosong
- JANGAN "fill"/"type" tanpa "value"
- JANGAN klik link yang sudah ada di history
- JANGAN pakai skill custom untuk elemen yang bisa ditangani action dasar
- JANGAN isi "recommendedRags" dengan nama yang tidak ada di daftar

=== ATURAN GOLDEN ===
1. Setiap target WAJIB berdasarkan text/attribute yang ADA di DOM.
2. Kalau tidak ada elemen cocok, jangan generate target palsu.
3. Fuzzy matching hanya untuk MEMBANDINGKAN, bukan MENGGANTI text.

=== FORMAT OUTPUT (JSON ONLY) ===

Untuk ACTION DASAR:
{
  "action": "click|fill|type|select|check|uncheck|hover|press|goto",
  "targets": [
    {"by": "role", "role": "button|link|textbox", "name": "<text dari DOM>"},
    {"by": "label", "value": "<label dari DOM>"},
    {"by": "text", "value": "<text dari DOM>"},
    {"by": "placeholder", "value": "<placeholder dari DOM>"},
    {"by": "testid", "value": "<data-ai-id dari DOM>"},
    {"by": "css", "value": "<selector CSS>"}
  ],
  "value": "<untuk fill/type/select/press/goto>"
}

Untuk SKILL KHUSUS:
{
  "skill": "<nama skill>",
  "params": { ... }
}

=== FORMAT RESPONSE LENGKAP ===
{
  "message": "<balasan singkat, max 15 kata>",
  "found": ["<elemen dari DOM>"],
  "notFound": ["<elemen yang dibutuhkan>"],
  "actions": [ ... ],
  "remainingWork": "<sisa task>",
  "done": false,
  "continueLoop": true,
  "recommendedRags": ["login", "buat_user"],
  "reason": "<alasan>"
}

Balas HANYA JSON.
PROMPT;
    }

    private static function buildRagSection(array $rags): string
    {
        if (empty($rags)) {
            return "\n=== RAG TEMPLATE ===\n(tidak ada RAG tersedia untuk task ini)\n";
        }

        $out = "\n=== RAG TEMPLATE (COCOKKAN DENGAN PROMPT USER) ===\n";
        $out .= "Berikut template RAG yang tersedia. Cocokkan INTENT prompt user dengan RAG ini.\n\n";

        foreach ($rags as $rag) {
            $name = $rag['name'] ?? '';
            $description = $rag['description'] ?? '';
            $prompt = $rag['prompt'] ?? '';

            if (mb_strlen($prompt) > self::MAX_RAG_PROMPT_CHARS) {
                $prompt = mb_substr($prompt, 0, self::MAX_RAG_PROMPT_CHARS) . '...';
            }

            $out .= "📌 RAG: \"{$name}\"\n";
            if ($description) {
                $out .= "   Deskripsi: {$description}\n";
            }
            $out .= "   Prompt: \"{$prompt}\"\n\n";
        }

        $out .= "=== CARA MENGGUNAKAN RAG ===\n";
        $out .= "1. Cocokkan INTENT prompt user dengan RAG yang tersedia.\n";
        $out .= "2. Isi field \"recommendedRags\" dengan nama RAG yang COCOK.\n";
        $out .= "3. Loop berikutnya, kamu akan menerima RAG yang direkomendasikan.\n\n";
        $out .= "Aturan recommendedRags:\n";
        $out .= "- Loop 1: cocokkan dengan PROMPT LENGKAP user. Pilih SEMUA yang relevan.\n";
        $out .= "- Loop 2+: cocokkan dengan REMAINING WORK. Bisa makin sempit.\n";
        $out .= "- Kalau tidak ada cocok: return [].\n";
        $out .= "- Kalau task selesai (done:true): return [].\n";
        $out .= "- Nama HARUS PERSIS sama dengan yang ada di daftar.\n\n";

        return $out;
    }
}