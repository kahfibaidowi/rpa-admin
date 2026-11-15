<?php
// app/Services/NextStepService.php

namespace App\Services;

use App\Models\Rag;
use App\Prompts\NextStepPrompt;
use App\Services\Llm\SumopodClient;
use App\Services\Llm\LlmResponseParser;
use App\Services\Skills\SkillRegistry;
use App\Services\Validators\ActionValidator;
use Illuminate\Support\Facades\Log;

class NextStepService
{
    public function __construct(
        private SkillRegistry $skills,
        private SumopodClient $llm
    ) {}

    public function handle(array $data): array
    {
        $originalPrompt = trim($data['originalPrompt'] ?? '');
        $remainingWork  = trim($data['remainingWork'] ?? $originalPrompt);
        $dom            = substr($data['dom'] ?? '', 0, config('rpa.llm.max_dom_chars'));
        $history        = $data['history'] ?? [];
        $iteration      = (int)($data['iteration'] ?? 1);
        $maxIterations  = (int)($data['maxIterations'] ?? 0);
        $personality    = $data['personality'] ?? 'profesional';
        $url            = $data['url'] ?? '';
        $taskStartTime  = (int)($data['taskStartTime'] ?? time());
        $ragContext     = $data['ragContext'] ?? null;
        $selectedRag    = $data['selectedRag'] ?? null;   // ⭐ BARU

        if ($originalPrompt === '') {
            throw new \InvalidArgumentException('Missing originalPrompt');
        }
        if ($dom === '') {
            throw new \InvalidArgumentException('Missing dom');
        }

        // Guard 1: Time cap
        $elapsed = time() - $taskStartTime;
        if ($elapsed > config('rpa.llm.time_cap_seconds')) {
            return $this->stopResponse(
                'time_cap_exceeded',
                'Task melebihi batas waktu ' . config('rpa.llm.time_cap_seconds') . ' detik.'
            );
        }

        // Guard 2: No-progress
        $recentHistory = array_slice($history, -3);
        if ($this->isNoProgress($recentHistory)) {
            return $this->stopResponse('no_progress', 'Tidak ada progress terdeteksi, saya berhenti.');
        }

        // Resolve RAG
        $rags = $this->resolveRags($url, $ragContext);

        // ⭐ Build RAG section untuk selectedRag (user pilih manual)
        $selectedRagSection = $this->buildSelectedRagSection($selectedRag);

        // Build prompt
        $trimmedHistory = array_slice($history, -config('rpa.llm.max_history'));
        $historyJson = json_encode($trimmedHistory, JSON_UNESCAPED_UNICODE);

        $systemPrompt = NextStepPrompt::build(
            $personality,
            $iteration,
            $maxIterations,
            $originalPrompt,
            $remainingWork,
            $historyJson,
            $url,
            $rags,
            $this->skills->toPromptText(),
            $selectedRagSection   // ⭐ BARU
        );

        $userMessage = "DOM saat ini (format: [tag, text/name, value, extra]):\n"
                     . $dom
                     . "\n\nAnalisis DOM di atas dan tentukan aksi selanjutnya.";

        // Call LLM
        $raw = $this->llm->chat($systemPrompt, $userMessage, config('rpa.llm.temperature'));

        if ($raw === null) {
            throw new \RuntimeException('Sumopod API gagal');
        }

        // Parse dengan retry
        $parsed = LlmResponseParser::parseWithRetry($raw, function (string $extra) use ($systemPrompt, $userMessage) {
            return $this->llm->chat($systemPrompt . "\n\n" . $extra, $userMessage, 0);
        });

        if ($parsed === null) {
            throw new \RuntimeException('LLM tidak mengembalikan JSON valid');
        }

        // Normalisasi actions
        $rawActions = is_array($parsed['actions'] ?? null) ? $parsed['actions'] : [];
        $actions = ActionValidator::normalize($rawActions, $this->skills);

        // Parse recommendedRags
        $recommendedRags = $this->parseRecommendedRags($parsed['recommendedRags'] ?? []);

        return [
            'message'         => $parsed['message'] ?? 'Melanjutkan...',
            'found'           => $parsed['found'] ?? [],
            'notFound'        => $parsed['notFound'] ?? [],
            'actions'         => $actions,
            'remainingWork'   => $parsed['remainingWork'] ?? '',
            'done'            => (bool)($parsed['done'] ?? false),
            'continueLoop'    => (bool)($parsed['continueLoop'] ?? true),
            'recommendedRags' => $recommendedRags,
            'reason'          => $parsed['reason'] ?? '',
        ];
    }

    /**
     * ⭐ BARU: Build section dari selectedRag (user pilih manual).
     */
    private function buildSelectedRagSection($selectedRag): string
    {
        if (!is_array($selectedRag)) return '';

        $name = trim($selectedRag['name'] ?? '');
        $prompt = trim($selectedRag['prompt'] ?? '');

        if ($name === '' || $prompt === '') return '';

        $maxChars = config('rpa.llm.max_rag_prompt_chars', 2000);
        if (mb_strlen($prompt) > $maxChars) {
            $prompt = mb_substr($prompt, 0, $maxChars) . '...';
        }

        $out = "\n=== RAG YANG DIPILIH USER (WAJIB DIIKUTI) ===\n";
        $out .= "User secara eksplisit memilih template RAG \"{$name}\" untuk task ini.\n\n";
        $out .= "Template:\n\"{$prompt}\"\n\n";
        $out .= "ATURAN:\n";
        $out .= "- Ikuti ALUR dari template ini langkah demi langkah.\n";
        $out .= "- Target tetap harus dari DOM (bukan dari template).\n";
        $out .= "- Kalau DOM tidak sesuai dengan template, sesuaikan langkah "
              . "berdasarkan DOM yang sebenarnya ada.\n";
        $out .= "- Kalau template bilang \"buka URL X\" dan DOM belum di X, "
              . "coba goto URL X dulu.\n";
        $out .= "- Prioritaskan template ini di atas RAG lain yang tersedia.\n";

        return $out;
    }

    /**
     * Resolve RAG per loop.
     */
    private function resolveRags(string $url, $ragContext): array
    {
        $domain = $this->extractDomain($url);

        if ($domain === '') {
            return [];
        }

        if ($ragContext === null || !is_array($ragContext)) {
            $rags = Rag::where('domain', $domain)
                ->where('is_active', 1)
                ->orderBy('name')
                ->get()
                ->toArray();

            Log::info("[RAG] Loop 1: semua RAG ({$domain}) → " . count($rags) . " RAG");
            return $rags;
        }

        $names = $ragContext['recommendedNames'] ?? null;

        if (!is_array($names)) {
            Log::warning('[RAG] ragContext format invalid, skip RAG');
            return [];
        }

        if (empty($names)) {
            Log::info('[RAG] recommendedNames kosong → skip RAG');
            return [];
        }

        $rags = Rag::where('domain', $domain)
            ->where('is_active', 1)
            ->whereIn('name', $names)
            ->orderBy('name')
            ->get()
            ->toArray();

        $foundNames = array_column($rags, 'name');
        $missing = array_diff($names, $foundNames);

        if (!empty($missing)) {
            $missingStr = implode(', ', $missing);
            Log::error("[RAG] Nama tidak ditemukan (domain=$domain): $missingStr");
            throw new \RuntimeException(
                "Invalid recommendedRags: nama tidak ditemukan di DB: $missingStr"
            );
        }

        Log::info('[RAG] Loop 2+: ' . count($rags) . ' RAG dari recommendedNames');
        return $rags;
    }

    private function extractDomain(string $url): string
    {
        if ($url === '') return '';
        $host = parse_url($url, PHP_URL_HOST);
        if (!$host) return '';
        $host = preg_replace('#^www\.#i', '', $host);
        return strtolower($host);
    }

    private function parseRecommendedRags($raw): array
    {
        if (!is_array($raw)) return [];
        $result = [];
        foreach ($raw as $name) {
            if (!is_string($name)) continue;
            $name = trim($name);
            if ($name === '') continue;
            if (!in_array($name, $result, true)) {
                $result[] = $name;
            }
        }
        return $result;
    }

    private function isNoProgress(array $recent): bool
    {
        if (count($recent) < 3) return false;

        $sigs = array_map(function ($h) {
            return json_encode([
                'action' => $h['action'] ?? $h['skill'] ?? null,
                'value'  => $h['value'] ?? null,
            ]);
        }, $recent);

        if (count(array_unique($sigs)) !== 1) return false;

        foreach ($recent as $h) {
            $r = $h['result'] ?? '';
            if (strpos($r, 'error') === false) return false;
        }

        return true;
    }

    private function stopResponse(string $reason, string $message): array
    {
        return [
            'message'         => $message,
            'found'           => [],
            'notFound'        => [],
            'actions'         => [],
            'remainingWork'   => '',
            'done'            => false,
            'continueLoop'    => false,
            'recommendedRags' => [],
            'reason'          => $reason,
        ];
    }
}