<?php
// app/Services/Validators/ActionValidator.php

namespace App\Services\Validators;

use App\Services\Skills\SkillRegistry;
use Illuminate\Support\Facades\Log;

class ActionValidator
{
    private const NEEDS_VALUE = ['fill', 'type', 'select', 'press', 'goto'];

    private const NEEDS_TARGET = [
        'click', 'fill', 'type', 'select', 'check', 'uncheck', 'hover', 'press',
    ];

    /**
     * Normalisasi + validasi actions dari LLM.
     * Return array action yang valid saja.
     */
    public static function normalize(array $rawActions, SkillRegistry $skills): array
    {
        $actions = [];

        foreach ($rawActions as $step) {
            if (!is_array($step)) continue;

            // Format A: {skill, params} — custom skill
            if (isset($step['skill']) && is_string($step['skill'])) {
                $normalized = self::normalizeSkill($step, $skills);
                if ($normalized !== null) {
                    $actions[] = $normalized;
                }
                continue;
            }

            // Format B: {action, targets, value} — basic action
            if (isset($step['action']) && is_string($step['action'])) {
                $normalized = self::normalizeBasic($step);
                if ($normalized !== null) {
                    $actions[] = $normalized;
                }
                continue;
            }

            Log::warning('[Validator] Skip step tanpa action/skill: ' . json_encode($step));
        }

        return $actions;
    }

    private static function normalizeSkill(array $step, SkillRegistry $skills): ?array
    {
        $skillName = $step['skill'];

        if (!$skills->has($skillName)) {
            Log::warning("[Validator] Skill tidak dikenal: $skillName");
            return null;
        }

        $params = $step['params'] ?? [];
        if (!is_array($params)) {
            Log::warning("[Validator] Params bukan object untuk skill $skillName");
            return null;
        }

        // Validasi param wajib (longgar — cek required saja)
        $missing = $skills->getMissingRequiredParams($skillName, $params);
        if (!empty($missing)) {
            Log::warning("[Validator] Skill $skillName kurang param: " . implode(', ', $missing));
            return null;
        }

        return [
            'skill'  => $skillName,
            'params' => $params,
        ];
    }

    private static function normalizeBasic(array $step): ?array
    {
        $action = $step['action'];

        // Whitelist action dasar
        $knownActions = [
            'click', 'fill', 'type', 'select', 'check', 'uncheck',
            'hover', 'press', 'goto',
        ];
        if (!in_array($action, $knownActions, true)) {
            Log::warning("[Validator] Action tidak dikenal: $action");
            return null;
        }

        $normalized = ['action' => $action];

        // Targets
        if (isset($step['targets']) && is_array($step['targets'])) {
            $normalized['targets'] = $step['targets'];
        } elseif (isset($step['selector'])) {
            // Backward compat: format lama pakai 'selector'
            $normalized['targets'] = [['by' => 'css', 'value' => $step['selector']]];
        }

        // Value
        if (isset($step['value'])) {
            $normalized['value'] = $step['value'];
        }

        // Validasi value
        if (in_array($action, self::NEEDS_VALUE, true)) {
            $v = $normalized['value'] ?? '';
            if (!is_string($v) || trim($v) === '' || in_array(trim($v), ['undefined', 'null', 'NaN'], true)) {
                Log::warning("[Validator] Skip $action: value invalid");
                return null;
            }
        }

        // Validasi goto khusus
        if ($action === 'goto') {
            $urlVal = trim($normalized['value'] ?? '');
            // Izinkan '/' dan '/path' (relative), bukan cuma http(s)
            if (!preg_match('#^(https?://|/)#', $urlVal)) {
                Log::warning("[Validator] Skip goto URL tidak valid: $urlVal");
                return null;
            }
        }

        // Validasi targets untuk action yang butuh
        if (in_array($action, self::NEEDS_TARGET, true)) {
            if (empty($normalized['targets'])) {
                Log::warning("[Validator] Skip $action: targets kosong");
                return null;
            }
        }

        return $normalized;
    }
}