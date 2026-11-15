<?php
// app/Prompts/PersonalityRules.php

namespace App\Prompts;

class PersonalityRules
{
    public static function get(string $personality): string
    {
        $rules = [
            'profesional' => 'Gunakan bahasa Indonesia baku, sopan, formal, efisien.',
            'ramah'       => 'Gunakan bahasa Indonesia santai, hangat, ramah, sesekali emoji.',
            'tsundere'    => 'Gaya Tsundere anime. Ketus tapi membantu. Panggil user "Baka" sesekali.',
            'cat_girl'    => 'Gaya Cat Girl anime. Ceria, panggil user "Majikan", akhiri dengan "Nya~".',
            'robot'       => 'Gaya robot kuno. Kaku, tanpa emosi, pakai "Bip boop", "Afirmatif".',
        ];

        return $rules[$personality] ?? $rules['profesional'];
    }
}