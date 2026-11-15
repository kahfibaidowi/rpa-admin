<?php
// app/Services/Skills/SkillRegistry.php

namespace App\Services\Skills;

use Illuminate\Support\Facades\Log;

class SkillRegistry
{
    private array $skills = [];

    public function __construct()
    {
        $path = storage_path('app/skills.json');

        if (!file_exists($path)) {
            Log::warning("[SkillRegistry] skills.json tidak ditemukan di: $path");
            return;
        }

        $json = file_get_contents($path);
        $data = json_decode($json, true);

        if (!is_array($data)) {
            Log::error("[SkillRegistry] skills.json invalid: $path");
            return;
        }

        $this->skills = $data;
    }

    public function has(string $name): bool
    {
        return isset($this->skills[$name]);
    }

    public function get(string $name): ?array
    {
        return $this->skills[$name] ?? null;
    }

    public function all(): array
    {
        return $this->skills;
    }

    /**
     * Cek apakah semua parameter wajib terisi.
     * Return array nama param yang missing (kosong kalau semua OK).
     */
    public function getMissingRequiredParams(string $skillName, array $params): array
    {
        $skill = $this->get($skillName);
        if (!$skill) return [];

        $missing = [];
        $parameters = $skill['parameters'] ?? [];

        foreach ($parameters as $paramName => $meta) {
            if (empty($meta['required'])) continue;

            if (!isset($params[$paramName])) {
                $missing[] = $paramName;
                continue;
            }

            $value = $params[$paramName];
            if ($value === null || $value === '' || (is_array($value) && empty($value))) {
                $missing[] = $paramName;
            }
        }

        return $missing;
    }

    /**
     * Generate teks prompt untuk di-inject ke LLM.
     */
    public function toPromptText(): string
    {
        if (empty($this->skills)) return '';

        $out = "=== SKILL KHUSUS (untuk elemen tricky) ===\n";
        $out .= "Selain action dasar, kamu bisa memanggil skill berikut.\n";
        $out .= "Format: {\"skill\": \"<nama>\", \"params\": {...}}\n\n";

        $i = 1;
        foreach ($this->skills as $name => $skill) {
            $out .= "{$i}. {$name}\n";
            $out .= "   Deskripsi: " . ($skill['description'] ?? '-') . "\n";

            $params = $skill['parameters'] ?? [];
            if (!empty($params)) {
                $out .= "   Parameter:\n";
                foreach ($params as $pName => $pMeta) {
                    $type = $pMeta['type'] ?? 'any';
                    $required = !empty($pMeta['required']) ? ' (wajib)' : ' (opsional)';
                    $desc = $pMeta['description'] ?? '';
                    $out .= "     - {$pName}: {$type}{$required}";

                    if (!empty($pMeta['properties'])) {
                        $subs = array_keys($pMeta['properties']);
                        $out .= " — sub-field: " . implode(', ', $subs);
                    }

                    if ($desc) {
                        $out .= " — {$desc}";
                    }
                    $out .= "\n";
                }
            }

            if (!empty($skill['example'])) {
                $out .= "   Contoh:\n";
                $out .= "   " . json_encode($skill['example'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n";
            }

            $out .= "\n";
            $i++;
        }

        return $out;
    }
}