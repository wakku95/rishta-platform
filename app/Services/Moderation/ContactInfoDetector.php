<?php

namespace App\Services\Moderation;

/**
 * Smart Contact Info, Number-Split & Harassment Detector for Proposal Q&A Messages.
 *
 * Catches:
 * - Digit '0', 'zero', 'sifar' (1+ occurrence)
 * - 2+ digits in a single message (e.g. "0 1", "0 1 2", "25", "313")
 * - Cross-message split phone digits (4+ cumulative digits across sender's messages on the proposal)
 * - 2+ spelled-out English or Roman-Urdu / Urdu number words (e.g. "zero three", "sifar teen", "one two")
 * - Any "*mail" word (mail, email, gmail, hotmail, ymail, g mail, etc. — excluding name "Ismail"), domains, URLs, social handles
 * - English, Roman-Urdu, and Urdu-script sexual harassment, vulgarity, and abusive/profane language
 */
class ContactInfoDetector
{
    /**
     * Inspect a message (and optional previous messages from the same sender on this proposal).
     *
     * @param  array<int, string>  $previousSenderTexts
     * @return array{flagged: bool, reasons: array<string>, reason_summary: ?string}
     */
    public static function inspect(string $text, array $previousSenderTexts = []): array
    {
        $reasons = [];

        $normalized = self::normalizeDigits($text);
        $lower = mb_strtolower($normalized, 'UTF-8');

        // Collapse repeated letters (3+ -> 1, e.g. "haaaraaamiii" -> "harami", "zeerooo" -> "zeero" / handled)
        $collapsed = preg_replace('/(.)\1{2,}/u', '$1', $lower) ?? $lower;

        // De-obfuscated version for leetspeak / symbol-censored words (e.g. f*ck, s3x, g@ndu, g m a i l)
        $leetNormalized = strtr($collapsed, [
            '@' => 'a',
            '$' => 's',
            '!' => 'i',
        ]);

        // Compact letters-only string (strips spaces/dots/hyphens between single letters like "g m a i l" or "w h a t s a p p")
        $spacedLettersCollapsed = preg_replace_callback(
            '/\b(?:[a-z]\s+){2,}[a-z]\b/i',
            fn (array $m) => preg_replace('/\s+/', '', $m[0]),
            $lower
        ) ?? $lower;

        // =========================================================================
        // 1. STRICT DIGIT & NUMBER CHECKS (OPTION B)
        // =========================================================================
        $allDigits = preg_replace('/\D+/', '', $normalized) ?? '';
        $digitCount = strlen($allDigits);

        // 1a. Any '0' digit at all (e.g. "0", "03", "0 1 2")
        if (str_contains($allDigits, '0')) {
            $reasons[] = 'Digit 0 / phone prefix detected';
        }

        // 1b. 2 or more digits anywhere in the message (e.g. "0 1 2", "12", "313", "92")
        if ($digitCount >= 2) {
            $reasons[] = "2+ digits ({$digitCount}) detected";
        }

        // 1c. Any single 'zero' / 'sifar' / 'sifr' word (even 1 occurrence)
        if (preg_match('/(?<!\p{L})(zero|zeero|xero|sifar|sifr|syfar|cyfar|صفر)(?!\p{L})/iu', $lower)
            || preg_match('/(?<!\p{L})(zero|sifar|sifr)(?!\p{L})/iu', $collapsed)
        ) {
            $reasons[] = 'Zero / Sifar keyword detected';
        }

        // 1d. Spelled-out English number words (2+ occurrences -> flag)
        $englishNumberWords = [
            'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
            'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
            'seventeen', 'eighteen', 'nineteen', 'twenty', 'thirty', 'forty', 'fifty',
            'sixty', 'seventy', 'eighty', 'ninety', 'double', 'triple',
        ];
        preg_match_all('/\b(' . implode('|', $englishNumberWords) . ')\b/i', $lower, $enMatches);
        if (count($enMatches[0]) >= 2) {
            $reasons[] = 'Spelled-out English numbers (' . implode(' ', array_slice($enMatches[0], 0, 4)) . ')';
        }

        // 1e. Spelled-out Roman Urdu & Urdu number words (2+ occurrences -> flag)
        // Note: "do" in Roman Urdu also means the verb "give" ("bata do"), so only count "do" when accompanied by at least 1 unambiguous Urdu number word.
        $strictUrduNumberWords = [
            'sifar', 'sifr', 'syfar',
            'ek', 'aik', 'ik', 'doo', 'teen', 'tin', 'char', 'chaar',
            'panch', 'paanch', 'chay', 'chhe', 'che', 'chhay', 'saat', 'sat',
            'aath', 'ath', 'nau', 'noo',
            'das', 'gyarah', 'barah', 'terah', 'chaudah', 'pandrah', 'solah', 'satrah', 'atharah', 'unnis',
            'bees', 'tees', 'chalees', 'pachas', 'saath', 'sattar', 'assi', 'nabbay',
            'صفر', 'ایک', 'دو', 'تین', 'چار', 'پانچ', 'چھ', 'سات', 'آٹھ', 'نو', 'دس',
        ];
        preg_match_all('/(?<!\p{L})(' . implode('|', $strictUrduNumberWords) . ')(?!\p{L})/iu', $lower, $urStrictMatches);
        preg_match_all('/(?<!\p{L})(do)(?!\p{L})/iu', $lower, $doVerbMatches);

        $strictUrduCount = count($urStrictMatches[0]);
        $totalUrduNumberCount = $strictUrduCount + ($strictUrduCount >= 1 ? count($doVerbMatches[0]) : 0);

        if ($totalUrduNumberCount >= 2) {
            $sample = array_merge($urStrictMatches[0], $strictUrduCount >= 1 ? $doVerbMatches[0] : []);
            $reasons[] = 'Spelled-out Urdu/Roman numbers (' . implode(' ', array_slice($sample, 0, 4)) . ')';
        }

        // 1f. Cross-message cumulative split-number detection across sender's thread history
        if (!empty($previousSenderTexts)) {
            $prevDigits = '';
            $prevWordCount = 0;
            foreach ($previousSenderTexts as $prevText) {
                $prevNorm = self::normalizeDigits((string) $prevText);
                $prevLower = mb_strtolower($prevNorm, 'UTF-8');
                $prevDigits .= (preg_replace('/\D+/', '', $prevNorm) ?? '');
                preg_match_all('/\b(' . implode('|', $englishNumberWords) . ')\b/i', $prevLower, $pEn);
                preg_match_all('/(?<!\p{L})(' . implode('|', $strictUrduNumberWords) . ')(?!\p{L})/iu', $prevLower, $pUr);
                $prevWordCount += count($pEn[0]) + count($pUr[0]);
            }

            $currentWordCount = count($enMatches[0]) + $strictUrduCount;
            if ($digitCount >= 1 && (strlen($prevDigits) + $digitCount) >= 4) {
                $reasons[] = 'Cumulative digits across messages (' . (strlen($prevDigits) + $digitCount) . ' total — split number check)';
            }
            if ($currentWordCount >= 1 && ($prevWordCount + $currentWordCount) >= 3) {
                $reasons[] = 'Cumulative spelled numbers across messages (split number check)';
            }
        }

        // =========================================================================
        // 2. STRICT "MAIL", EMAIL, DOMAIN & SOCIAL HANDLE DETECTION
        // =========================================================================
        foreach ([$lower, $spacedLettersCollapsed] as $candidateStr) {
            // Any word ending in or equal to "mail" / "mails" (mail, email, gmail, hotmail, ymail, protonmail, webmail, etc.)
            // Excludes proper Muslim name "ismail" so "My father is Ismail" isn't falsely accused of being an email.
            if (preg_match('/\b(?!ismail\b)[a-z0-9._-]*mails?\b/iu', $candidateStr)
                || preg_match('/\b(g\s*[-._]*\s*mail|hot\s*[-._]*\s*mail|y\s*[-._]*\s*mail|e\s*[-._]*\s*mail|out\s*look|i\s*cloud|yahoo|proton)\b/iu', $candidateStr)
            ) {
                $reasons[] = 'Mail / email keyword detected';
            }

            if (preg_match('/@|\b(at\s+the\s+rate|dot\s*com|dot\s*pk|dot\s*net|www\.|https?:\/\/)\b|\.(com|pk|net|org|io|me)\b/iu', $candidateStr)) {
                $reasons[] = 'Email symbol or web domain detected';
            }

            if (preg_match('/\b(whatsapp|watsapp|whtsapp|whatsap|whats\s*app|wa\.me|insta|instagram|instagrm|facebook|fb\.com|fb\s+id|fb\s+par|on\s+fb|snapchat|snap\s*id|snap\s+par|tiktok|tik\s*tok|telegram|tele\s*gram|imo|viber|messenger|linkedin|twitter|discord|skype)\b/iu', $candidateStr)) {
                $reasons[] = 'Social app / handle keyword detected';
            }
        }

        if (preg_match('/\b(call\s+me|text\s+me|dm\s+me|inbox\s+me|msg\s+me\s+on|contact\s+me|mera\s+number|apna\s+number|phone\s+number|mobile\s+number|cell\s+number|rabta\s+number|contact\s+number|num\s+le|number\s+de|number\s+do|number\s+bhej|no\s+send|id\s+bata|id\s+de)\b/iu', $lower)) {
            $reasons[] = 'Direct contact solicitation phrase detected';
        }

        // =========================================================================
        // 3. SEXUAL HARASSMENT, PROFANITY & ABUSIVE LANGUAGE (EN + ROMAN URDU + URDU)
        // =========================================================================
        if (self::containsHarassmentOrAbuse($lower, $collapsed, $leetNormalized, $spacedLettersCollapsed)) {
            $reasons[] = '🚨 Harassment / abusive / inappropriate language detected';
        }

        $reasons = array_values(array_unique($reasons));

        return [
            'flagged' => count($reasons) > 0,
            'reasons' => $reasons,
            'reason_summary' => count($reasons) > 0 ? implode('; ', $reasons) : null,
        ];
    }

    private static function normalizeDigits(string $text): string
    {
        return strtr($text, [
            '۰' => '0', '۱' => '1', '۲' => '2', '۳' => '3', '۴' => '4',
            '۵' => '5', '۶' => '6', '۷' => '7', '۸' => '8', '۹' => '9',
            '٠' => '0', '١' => '1', '٢' => '2', '٣' => '3', '٤' => '4',
            '٥' => '5', '٦' => '6', '٧' => '7', '٨' => '8', '٩' => '9',
        ]);
    }

    private static function containsHarassmentOrAbuse(
        string $lower,
        string $collapsed,
        string $leet,
        string $unspaced
    ): bool {
        // Censored / symbol-masked profanity patterns (e.g. f*ck, s*x, s3x, b!tch, ch*tiya, g@ndu, r@ndi, h@rami)
        $maskedPatterns = [
            '/\bf[\W_0-9]*u?[\W_0-9]*c[\W_0-9]*k/iu',
            '/\bs[\W_0-9]*(?:e|3|\*)[\W_0-9]*x/iu',
            '/\bb[\W_0-9]*(?:i|1|!|\*)[\W_0-9]*t[\W_0-9]*c[\W_0-9]*h/iu',
            '/\bch[\W_0-9]*(?:u|oo|\*)[\W_0-9]*t[\W_0-9]*i?[\W_0-9]*y?[\W_0-9]*a/iu',
            '/\bm[\W_0-9]*a?[\W_0-9]*d[\W_0-9]*a?[\W_0-9]*r[\W_0-9]*c[\W_0-9]*h/iu',
            '/\bb[\W_0-9]*e?[\W_0-9]*h[\W_0-9]*a?[\W_0-9]*n[\W_0-9]*c[\W_0-9]*h/iu',
            '/\br[\W_0-9]*(?:a|@|\*)[\W_0-9]*n[\W_0-9]*d[\W_0-9]*i\b/iu',
            '/\bh[\W_0-9]*(?:a|@|\*)[\W_0-9]*r[\W_0-9]*(?:a|@|\*)[\W_0-9]*m[\W_0-9]*i\b/iu',
        ];

        foreach ($maskedPatterns as $pattern) {
            if (preg_match($pattern, $lower) || preg_match($pattern, $unspaced)) {
                return true;
            }
        }

        // Strict whole-word English + Roman-Urdu + Urdu-script harassment, sexual & abusive terms
        $badWords = [
            // English sexual / harassment
            'sex', 'sexy', 'sexual', 'nude', 'nudes', 'naked', 'porn', 'porno', 'xxx',
            'boob', 'boobs', 'breasts', 'dick', 'penis', 'vagina', 'pussy', 'horny',
            'hookup', 'blowjob', 'handjob', 'masturbate', 'masturbation', 'orgasm',
            'bikini', 'panties', 'lingerie', 'boyfriend', 'girlfriend', 'timepass',
            // English profanity / slurs
            'fuck', 'fucker', 'fucking', 'fck', 'fuk', 'shit', 'bullshit', 'bitch',
            'bastard', 'asshole', 'whore', 'slut', 'prostitute', 'dumbass', 'wtf', 'stfu',
            // Roman Urdu abusive / profanity (gaaliyan)
            'chutiya', 'chutya', 'chutia', 'choot', 'chut', 'lund', 'lora', 'laura',
            'phuddi', 'fuddi', 'gaand', 'gand', 'gando', 'gandu',
            'harami', 'haramzada', 'haramzadi', 'haramzaday', 'haramkhor',
            'kameena', 'kameeni', 'kameenay', 'kamina', 'kamini',
            'kanjar', 'kanjri', 'randi', 'raandi', 'gashti',
            'kutta', 'kutti', 'kuttay', 'kutiya', 'suar', 'khinzeer',
            'behanchod', 'behenchod', 'bhenchod', 'madarchod', 'maderchod', 'betichod',
            'bhosdike', 'bhosdi', 'bsdk', 'bkl', 'mc', 'bc',
            'bayghairat', 'beghairat', 'ghatiya', 'zaleel', 'lanati', 'bakwas',
            // Roman Urdu creepy / inappropriate solicitation
            'jaanu', 'janu', 'jaaneman', 'sweetheart', 'darling', 'jism', 'bistar',
            // Urdu script profanity & harassment
            'حرامی', 'حرامزادہ', 'حرامزادی', 'کمینہ', 'کمینی', 'کنجر', 'کنجری',
            'رنڈی', 'گشتی', 'کتا', 'کتی', 'کتیا', 'خنزیر', 'بےغیرت', 'ذلیل',
            'گھٹیا', 'بکواس', 'چوتیا', 'لعنتی', 'بستر', 'جانو', 'سیکس', 'سیکسی',
        ];

        $wordRegex = '/(?<!\p{L})(' . implode('|', array_map(fn ($w) => preg_quote($w, '/'), $badWords)) . ')(?!\p{L})/iu';

        $badPhrasesRegex = '/\b(kiss\s+me|hug\s+me|sleep\s+with\s+me|in\s+bed|one\s+night|night\s+chat|dirty\s+talk|hot\s+pic|send\s+pic|akele\s+mil|akelay\s+mil|raat\s+ko\s+baat|raat\s+ko\s+call|gandi\s+baat|ullu\s+ka\s+patha)\b/iu';

        foreach ([$lower, $collapsed, $leet, $unspaced] as $haystack) {
            if (preg_match($wordRegex, $haystack) || preg_match($badPhrasesRegex, $haystack)) {
                return true;
            }
        }

        return false;
    }
}
