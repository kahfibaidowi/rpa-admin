<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\KnowledgeBase;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class KnowledgeBaseController extends Controller
{
    /**
     * POST /api/save_kb
     * Dipanggil extension setelah task selesai.
     * Saat ini extension system mode → user_id = null (system KB).
     * Nanti saat extension multi-user (Sanctum), ganti ke auth()->id().
     */
    public function store(Request $request)
    {
        try {
            $goal  = trim((string) $request->input('goal', ''));
            $url   = trim((string) $request->input('url', ''));
            $steps = $request->input('steps');

            if ($goal === '') {
                return response()->json(['error' => 'Missing goal'], 400);
            }
            if ($url === '') {
                return response()->json(['error' => 'Missing url'], 400);
            }
            if (!is_array($steps)) {
                return response()->json(['error' => 'Missing or invalid steps'], 400);
            }

            $domain = $this->extractDomain($url);
            if ($domain === '') {
                return response()->json(['error' => 'Invalid url (no domain)'], 400);
            }

            $normalizedGoal = $this->normalizeGoal($goal);
            if ($normalizedGoal === '') {
                return response()->json(['error' => 'Empty goal after normalization'], 400);
            }

            // Extension system mode → user_id = null
            $userId = null;

            if ($userId === null) {
                // System KB: validasi manual duplikat (karena NULL tidak di-enforce unique)
                $existing = KnowledgeBase::whereNull('user_id')
                    ->where('domain', $domain)
                    ->where('goal', $normalizedGoal)
                    ->first();

                if ($existing) {
                    $existing->update(['steps' => $steps]);
                    $kb = $existing;
                } else {
                    $kb = KnowledgeBase::create([
                        'user_id' => null,
                        'domain'  => $domain,
                        'goal'    => $normalizedGoal,
                        'steps'   => $steps,
                    ]);
                }
            } else {
                // User KB: unique enforced
                $kb = KnowledgeBase::updateOrCreate(
                    [
                        'user_id' => $userId,
                        'domain'  => $domain,
                        'goal'    => $normalizedGoal,
                    ],
                    [
                        'steps' => $steps,
                    ]
                );
            }

            Log::info("[KB] Saved. user_id={$userId} domain={$domain} goal={$normalizedGoal} steps=" . count($steps));

            return response()->json([
                'status'  => 'success',
                'message' => 'Saved to KB',
                'data'    => [
                    'id'      => $kb->id,
                    'user_id' => $kb->user_id,
                    'domain'  => $kb->domain,
                    'goal'    => $kb->goal,
                ],
            ]);
        } catch (\Throwable $e) {
            Log::error('[KB] Save error: ' . $e->getMessage(), [
                'file' => $e->getFile(),
                'line' => $e->getLine(),
            ]);
            return response()->json(['error' => 'Failed to save KB'], 500);
        }
    }

    /**
     * Extract domain dari URL.
     * "https://www.example.com/path" → "example.com"
     */
    private function extractDomain(string $url): string
    {
        $host = parse_url($url, PHP_URL_HOST);
        if (!$host) return '';

        $host = preg_replace('#^www\.#i', '', $host);

        return strtolower(trim($host));
    }

    /**
     * Normalisasi goal supaya konsisten.
     * "Login dengan Admin!" → "login dengan admin"
     *
     * Note: kolom DB `goal` = varchar(255), jadi truncate ke 255.
     */
    private function normalizeGoal(string $goal): string
    {
        $goal = mb_strtolower(trim($goal), 'UTF-8');
        $goal = preg_replace('/\s+/', ' ', $goal);
        $goal = preg_replace('/[^\p{L}\p{N}\s\-_]/u', '', $goal);
        return mb_substr($goal, 0, 255, 'UTF-8');
    }
}