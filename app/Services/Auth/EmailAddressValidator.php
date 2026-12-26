<?php

namespace App\Services\Auth;

class EmailAddressValidator
{
    /**
     * Canonical major email domains that are known valid and need no DNS lookup.
     *
     * @var array<int, string>
     */
    private const KNOWN_VALID_DOMAINS = [
        'gmail.com',
        'googlemail.com',
        'yahoo.com',
        'yahoo.co.uk',
        'yahoo.co.in',
        'yahoo.ca',
        'yahoo.com.au',
        'yahoo.com.pk',
        'yahoo.fr',
        'yahoo.de',
        'ymail.com',
        'rocketmail.com',
        'hotmail.com',
        'hotmail.co.uk',
        'hotmail.fr',
        'hotmail.de',
        'outlook.com',
        'outlook.co.uk',
        'outlook.com.au',
        'live.com',
        'live.co.uk',
        'msn.com',
        'icloud.com',
        'me.com',
        'mac.com',
        'aol.com',
        'protonmail.com',
        'proton.me',
        'pm.me',
        'zoho.com',
        'gmx.com',
        'mail.com',
        'email.com',
    ];

    /**
     * Placeholder / dummy / disposable domains that users mistakenly enter or use for fake signups.
     *
     * @var array<int, string>
     */
    private const BLOCKED_PLACEHOLDER_DOMAINS = [
        'domain.com',
        'yourdomain.com',
        'mydomain.com',
        'example.com',
        'example.org',
        'example.net',
        'test.com',
        'testing.com',
        'localhost',
        'invalid',
        'mailinator.com',
        'tempmail.com',
        '10minutemail.com',
        'guerrillamail.com',
        'yopmail.com',
        'trashmail.com',
    ];

    /**
     * Common typo TLDs mapped to `.com` (or their intended TLD).
     *
     * @var array<string, string>
     */
    private const TYPO_TLDS = [
        'comi' => 'com',
        'comm' => 'com',
        'comn' => 'com',
        'como' => 'com',
        'coml' => 'com',
        'comk' => 'com',
        'comj' => 'com',
        'comu' => 'com',
        'coom' => 'com',
        'copm' => 'com',
        'con' => 'com',
        'cmo' => 'com',
        'ocm' => 'com',
        'vom' => 'com',
        'xom' => 'com',
        'cim' => 'com',
        'cpm' => 'com',
        'cm' => 'com',
        'om' => 'com',
        'neti' => 'net',
        'nett' => 'net',
        'orgi' => 'org',
        'orgg' => 'org',
        'edu.pki' => 'edu.pk',
        'com.pki' => 'com.pk',
    ];

    /**
     * Major provider stems and their canonical domain + allowed regional TLDs.
     *
     * @var array<string, array{canonical: string, allowed_tlds: array<int, string>}>
     */
    private const MAJOR_PROVIDERS = [
        'gmail' => [
            'canonical' => 'gmail.com',
            'allowed_tlds' => ['com'],
        ],
        'googlemail' => [
            'canonical' => 'googlemail.com',
            'allowed_tlds' => ['com'],
        ],
        'yahoo' => [
            'canonical' => 'yahoo.com',
            'allowed_tlds' => ['com', 'co.uk', 'co.in', 'ca', 'com.au', 'com.pk', 'fr', 'de', 'es', 'it', 'co.jp', 'com.br', 'com.sg', 'com.my'],
        ],
        'hotmail' => [
            'canonical' => 'hotmail.com',
            'allowed_tlds' => ['com', 'co.uk', 'fr', 'de', 'es', 'it', 'ca'],
        ],
        'outlook' => [
            'canonical' => 'outlook.com',
            'allowed_tlds' => ['com', 'co.uk', 'com.au', 'fr', 'de', 'es', 'it', 'ca', 'sa', 'ae'],
        ],
        'icloud' => [
            'canonical' => 'icloud.com',
            'allowed_tlds' => ['com'],
        ],
        'protonmail' => [
            'canonical' => 'protonmail.com',
            'allowed_tlds' => ['com', 'ch'],
        ],
    ];

    /**
     * Validate an email address for syntax, domain/TLD typos, placeholder domains, and real DNS mail records.
     * Returns null when valid, or a user-friendly error message string when invalid.
     */
    public static function validate(string $rawEmail, bool $checkDns = true): ?string
    {
        $email = strtolower(trim($rawEmail));

        if ($email === '' || substr_count($email, '@') !== 1) {
            return 'Please enter a valid email address (e.g. yourname@gmail.com).';
        }

        [$local, $domain] = explode('@', $email, 2);

        // 1. Strict local & domain structural checks
        if (
            $local === '' ||
            strlen($local) > 64 ||
            str_starts_with($local, '.') ||
            str_ends_with($local, '.') ||
            str_contains($local, '..') ||
            !preg_match('/^[a-z0-9.!#$%&\'*+\/=?^_`{|}~-]+$/', $local)
        ) {
            return 'Please enter a valid email address without spaces or invalid symbols.';
        }

        if (
            $domain === '' ||
            strlen($domain) > 253 ||
            !str_contains($domain, '.') ||
            str_starts_with($domain, '.') ||
            str_ends_with($domain, '.') ||
            str_contains($domain, '..')
        ) {
            return 'Please enter a complete email domain (e.g. @gmail.com).';
        }

        $labels = explode('.', $domain);
        foreach ($labels as $label) {
            if ($label === '' || strlen($label) > 63 || !preg_match('/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/', $label)) {
                return 'Please check your email domain spelling (e.g. @gmail.com).';
            }
        }

        $lastTld = end($labels);
        if (!is_string($lastTld) || !preg_match('/^[a-z]{2,24}$/', $lastTld)) {
            return 'Email address ending (.' . $lastTld . ') is invalid. Please check your email address.';
        }

        // 2. Block fake / placeholder / disposable test domains (e.g. name@domain.com)
        if (in_array($domain, self::BLOCKED_PLACEHOLDER_DOMAINS, true)) {
            return "Please enter your real personal email address (@{$domain} cannot be used for registration).";
        }

        // 3. Fast pass for canonical known-good major domains
        if (in_array($domain, self::KNOWN_VALID_DOMAINS, true)) {
            return null;
        }

        // 4. Smart provider & TLD typo detection (catches gmaiill.com, gmail.comi, gmal.con, hotmal.co, etc.)
        $suggestedDomain = self::detectSuggestedDomain($domain);
        if ($suggestedDomain !== null && $suggestedDomain !== $domain) {
            return "Did you mean {$local}@{$suggestedDomain}? Please check your email spelling.";
        }

        // 5. Live DNS MX / A record verification (when online) to block any non-existent domain or invalid TLD
        if ($checkDns && function_exists('checkdnsrr') && !app()->runningUnitTests()) {
            $hasMailRecord = @checkdnsrr($domain . '.', 'MX') || @checkdnsrr($domain . '.', 'A');
            if (!$hasMailRecord) {
                // Confirm server actually has working DNS (so offline local dev sandboxes never false-fail)
                $serverDnsOnline = @checkdnsrr('gmail.com.', 'MX');
                if ($serverDnsOnline) {
                    return "The email domain '@{$domain}' does not exist or cannot receive emails. Please check your email spelling.";
                }
            }
        }

        return null;
    }

    /**
     * Detect likely domain or TLD typos and return the suggested corrected domain, or null if none matched.
     */
    public static function detectSuggestedDomain(string $domain): ?string
    {
        $firstDot = strpos($domain, '.');
        if ($firstDot === false) {
            return null;
        }

        $sld = substr($domain, 0, $firstDot);
        $tld = substr($domain, $firstDot + 1);

        // A. Direct exact typo table for ultra-common mistakes (including missing dot like gmailcom)
        $exactMap = [
            'gmail.co' => 'gmail.com',
            'yahoo.co' => 'yahoo.com',
            'hotmail.co' => 'hotmail.com',
            'outlook.co' => 'outlook.com',
            'icloud.co' => 'icloud.com',
            'live.co' => 'live.com',
            'ymail.co' => 'ymail.com',
        ];
        if (isset($exactMap[$domain])) {
            return $exactMap[$domain];
        }

        // B. Check if SLD matches or closely resembles a major provider (gmail, yahoo, hotmail, outlook, icloud, protonmail)
        $matchedProvider = self::matchFuzzyProvider($sld);
        if ($matchedProvider !== null) {
            $providerInfo = self::MAJOR_PROVIDERS[$matchedProvider];
            // If SLD itself had a typo (e.g. gmaiill, gmal, gmial, hotmial, outlok), or TLD isn't in provider's valid TLDs (e.g. gmail.comi, gmail.pk, gmail.net)
            if ($sld !== $matchedProvider || !in_array($tld, $providerInfo['allowed_tlds'], true)) {
                // Preserve valid regional TLD if only SLD had a typo (e.g. yaho.co.uk -> yahoo.co.uk)
                if (in_array($tld, $providerInfo['allowed_tlds'], true)) {
                    return $matchedProvider . '.' . $tld;
                }
                return $providerInfo['canonical'];
            }
        }

        // C. Check general TLD typos on custom/corporate domains (e.g. company.comi -> company.com, school.edu.pki -> school.edu.pk)
        if (isset(self::TYPO_TLDS[$tld])) {
            return $sld . '.' . self::TYPO_TLDS[$tld];
        }

        $labels = explode('.', $domain);
        $lastLabel = end($labels);
        if (is_string($lastLabel) && isset(self::TYPO_TLDS[$lastLabel])) {
            $labels[count($labels) - 1] = self::TYPO_TLDS[$lastLabel];
            return implode('.', $labels);
        }

        return null;
    }

    /**
     * Match an SLD against major providers using collapsed repeated letters + bounded Levenshtein distance.
     */
    private static function matchFuzzyProvider(string $sld): ?string
    {
        if (isset(self::MAJOR_PROVIDERS[$sld])) {
            return $sld;
        }

        // Do not fuzzy-flag short legitimate mail words that are already in KNOWN_VALID_DOMAINS (ymail, mail, email, gmx, live, msn, aol, zoho)
        $protectedStems = ['ymail', 'mail', 'email', 'gmx', 'live', 'msn', 'aol', 'zoho', 'me', 'mac', 'pm', 'proton', 'rocketmail'];
        if (in_array($sld, $protectedStems, true)) {
            return null;
        }

        $collapsedSld = preg_replace('/(.)\1+/', '$1', $sld) ?? $sld;

        foreach (self::MAJOR_PROVIDERS as $provider => $meta) {
            $collapsedProvider = preg_replace('/(.)\1+/', '$1', $provider) ?? $provider;

            // 1. Repeated-letter typos (e.g. gmaiill, gmaiiilll -> gmail; yahoooo -> yaho; outloook -> outlok)
            if ($collapsedSld === $collapsedProvider) {
                return $provider;
            }

            // 2. Edit distance <= 2 when sharing first letter or transposed opening letters (e.g. mgail, gmal, gmial, gamil, gnail, hotmial, outlok, iclod)
            $sameStart = ($sld[0] ?? '') === $provider[0];
            $transposedStart = strlen($sld) >= 2 && strlen($provider) >= 2
                && $sld[0] === $provider[1]
                && $sld[1] === $provider[0];

            if ($sameStart || $transposedStart) {
                $maxDist = strlen($provider) >= 6 ? 2 : 1;
                // Allow distance 2 on 5-char providers (gmail/yahoo) when collapsed distance is <= 1 or transposition like gmial/gamil
                if (strlen($provider) === 5) {
                    $dist = levenshtein($sld, $provider);
                    $collapsedDist = levenshtein($collapsedSld, $collapsedProvider);
                    if ($dist <= 1 || $collapsedDist <= 1 || ($dist === 2 && similar_text($sld, $provider) >= 4)) {
                        return $provider;
                    }
                } else {
                    if (levenshtein($sld, $provider) <= $maxDist || levenshtein($collapsedSld, $collapsedProvider) <= 1) {
                        return $provider;
                    }
                }
            }
        }

        return null;
    }
}
