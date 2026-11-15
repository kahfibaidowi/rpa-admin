<?php
// app/Services/NextStepService.php

namespace App\Services;

use App\Models\Rag;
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
        $remainingWork = trim($data['remainingWork'] ?? $originalPrompt);
        $dom = substr($data['dom'] ?? '', 0, config('rpa.llm.max_dom_chars'));
        $history = $data['history'] ?? [];
        $iteration = (int)($data['iteration'] ?? 1);
        $maxIterations = (int)($data['maxIterations'] ?? 0);
        $personality = $data['personality'] ?? 'profesional';
        $url = $data['url'] ?? '';
        $taskStartTime = (int)($data['taskStartTime'] ?? time());
        $ragContext = $data['ragContext'] ?? null;

        if ($originalPrompt === '') throw new \InvalidArgumentException('Missing originalPrompt');
        if ($dom === '') throw new \InvalidArgumentException('Missing dom');

        // Guard 1: time cap
        if (time() - $taskStartTime > config('rpa.llm.time_cap_seconds')) {
            return $this->stopResponse('time_cap_exceeded', 'Task melebihi batas waktu.');
        }

        // Guard 2: no progress
        if ($this->isNoProgress(array_slice($history, -3))) {
            return $this->stopResponse('no_progress', 'Tidak ada progress, berhenti.');
        }

        // Resolve RAG
        $rags = $this->resolveRags($url, $ragContext);

        // Build prompt
        $historyJson = json_encode(array_slice($history, -config('rpa.llm.max_history')), JSON_UNESCAPED_UNICODE);
        $systemPrompt = $this->buildPrompt(
            $personality, $iteration, $maxIterations,
            $originalPrompt, $remainingWork, $historyJson, $url, $rags
        );

        $userMessage = "DOM saat ini:\n" . $dom . "\n\nTentukan aksi selanjutnya.";

        usleep(500000); // 500ms
        $raw = $this->llm->chat($systemPrompt, $userMessage, config('rpa.llm.temperature'));
        if ($raw === null) throw new \RuntimeException('LLM gagal');

        $parsed = LlmResponseParser::parseWithRetry($raw, fn($extra) =>
            $this->llm->chat($systemPrompt . "\n\n" . $extra, $userMessage, 0)
        );

        if ($parsed === null) throw new \RuntimeException('LLM tidak mengembalikan JSON valid');

        $actions = ActionValidator::normalize(
            is_array($parsed['actions'] ?? null) ? $parsed['actions'] : [],
            $this->skills
        );

        return [
            'message' => $parsed['message'] ?? 'Melanjutkan...',
            'found' => $parsed['found'] ?? [],
            'notFound' => $parsed['notFound'] ?? [],
            'actions' => $actions,
            'remainingWork' => $parsed['remainingWork'] ?? '',
            'done' => (bool)($parsed['done'] ?? false),
            'continueLoop' => (bool)($parsed['continueLoop'] ?? true),
            'recommendedRags' => $this->parseRecommendedRags($parsed['recommendedRags'] ?? []),
            'reason' => $parsed['reason'] ?? '',
        ];
    }

    private function resolveRags(string $url, $ragContext): array
    {
        $domain = $this->extractDomain($url);
        if (!$domain) return [];

        if ($ragContext === null || !is_array($ragContext)) {
            // Loop 1: semua RAG
            return Rag::where('domain', $domain)->where('is_active', true)->get()->toArray();
        }

        $names = $ragContext['recommendedNames'] ?? null;
        if (!is_array($names) || empty($names)) return [];

        $rags = Rag::where('domain', $domain)
            ->where('is_active', true)
            ->whereIn('name', $names)
            ->get()->toArray();

        $found = array_column($rags, 'name');
        $missing = array_diff($names, $found);
        if (!empty($missing)) {
            throw new \RuntimeException('Invalid recommendedRags: tidak ditemukan: ' . implode(', ', $missing));
        }

        return $rags;
    }

    private function extractDomain(string $url): string
    {
        $host = parse_url($url, PHP_URL_HOST);
        if (!$host) return '';
        return strtolower(preg_replace('#^www\.#i', '', $host));
    }

    private function parseRecommendedRags($raw): array
    {
        if (!is_array($raw)) return [];
        $result = [];
        foreach ($raw as $n) {
            if (!is_string($n)) continue;
            $n = trim($n);
            if ($n === '' || in_array($n, $result, true)) continue;
            $result[] = $n;
        }
        return $result;
    }

    private function isNoProgress(array $recent): bool
    {
        if (count($recent) < 3) return false;
        $sigs = array_map(fn($h) => json_encode([
            'action' => $h['action'] ?? $h['skill'] ?? null,
            'value' => $h['value'] ?? null,
        ]), $recent);
        if (count(array_unique($sigs)) !== 1) return false;
        foreach ($recent as $h) {
            if (strpos($h['result'] ?? '', 'error') === false) return false;
        }
        return true;
    }

    private function stopResponse(string $reason, string $message): array
    {
        return [
            'message' => $message, 'found' => [], 'notFound' => [],
            'actions' => [], 'remainingWork' => '', 'done' => false,
            'continueLoop' => false, 'recommendedRags' => [], 'reason' => $reason,
        ];
    }

    private function buildPrompt(...$args): string
    {
        // TODO: pindahkan prompt dari next-step.php ke sini
        return "TODO: prompt";
    }
}