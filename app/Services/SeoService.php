<?php

namespace App\Services;

use App\Models\AssistedListing;
use App\Models\Profile;

class SeoService
{
    public const BASE_URL = 'https://raabtanow.com';

    /** @var array<int, array<string, mixed>>|null */
    private static ?array $landingPagesCache = null;

    /** @var array<int, array<string, mixed>>|null */
    private static ?array $guidesCache = null;

    /**
     * Load all SEO landing pages from shared JSON data.
     *
     * @return array<int, array<string, mixed>>
     */
    public static function getLandingPages(): array
    {
        if (self::$landingPagesCache === null) {
            $path = resource_path('data/seo-landing-pages.json');
            if (file_exists($path)) {
                $decoded = json_decode((string) file_get_contents($path), true);
                self::$landingPagesCache = is_array($decoded) ? $decoded : [];
            } else {
                self::$landingPagesCache = [];
            }
        }

        return self::$landingPagesCache;
    }

    /**
     * Find a single SEO landing page by slug.
     *
     * @return array<string, mixed>|null
     */
    public static function findLandingPage(string $slug): ?array
    {
        foreach (self::getLandingPages() as $page) {
            if (($page['slug'] ?? '') === $slug) {
                return $page;
            }
        }

        return null;
    }

    /**
     * Load all marriage guides from shared JSON data.
     *
     * @return array<int, array<string, mixed>>
     */
    public static function getGuides(): array
    {
        if (self::$guidesCache === null) {
            $path = resource_path('data/guides.json');
            if (file_exists($path)) {
                $decoded = json_decode((string) file_get_contents($path), true);
                self::$guidesCache = is_array($decoded) ? $decoded : [];
            } else {
                self::$guidesCache = [];
            }
        }

        return self::$guidesCache;
    }

    /**
     * Find a single guide by slug.
     *
     * @return array<string, mixed>|null
     */
    public static function findGuide(string $slug): ?array
    {
        foreach (self::getGuides() as $guide) {
            if (($guide['slug'] ?? '') === $slug) {
                return $guide;
            }
        }

        return null;
    }

    /**
     * Core homepage FAQs (kept identical between Blade SSR, JSON-LD, and React HomePage).
     *
     * @return array<int, array{q: string, a: string}>
     */
    public static function getFeeLabel(): string
    {
        $cfg = \App\Models\SystemSetting::getContactUnlockFeeConfig();
        $fee = 'Rs. ' . number_format((float) $cfg['fee'], 0);
        if (!empty($cfg['has_discount']) && (float) $cfg['original_fee'] > (float) $cfg['fee']) {
            $orig = 'Rs. ' . number_format((float) $cfg['original_fee'], 0);
            return "{$fee} PKR (introductory offer, regularly {$orig})";
        }
        return "{$fee} PKR";
    }

    public static function getShortFeeLabel(): string
    {
        $cfg = \App\Models\SystemSetting::getContactUnlockFeeConfig();
        return 'Rs. ' . number_format((float) $cfg['fee'], 0);
    }

    public static function getHomepageFaqs(): array
    {
        $feeLabel = self::getFeeLabel();
        return [
            [
                'q' => 'What is RaabtaNow and how does online rishta work in Pakistan?',
                'a' => 'RaabtaNow is a privacy-first Pakistani matrimonial platform created to help individuals and families discover serious marriage proposals (Nikah). Unlike dating apps, RaabtaNow requires email-confirmed registrations, keeps photographs and personal contact details hidden from the public, and only reveals phone numbers when both sides mutually accept a proposal and confirm via SMS OTP.',
            ],
            [
                'q' => 'Is it free to register, search, and send rishta requests?',
                'a' => 'Yes. It is free to register an account, build your matrimonial biodata, search candidates with demographic filters, shortlist profiles, and send or receive rishta proposal requests. There are no recurring monthly subscriptions.',
            ],
            [
                'q' => 'How does RaabtaNow protect candidate privacy?',
                'a' => 'Privacy is our founding pillar. No public profile photos are ever shown, helping prevent photo misuse or scraping. Phone numbers, home addresses, and email addresses remain confidential. Other users only see compatibility details such as age, religion, sect, education, profession, city, and profile summary.',
            ],
            [
                'q' => 'How does private photo viewing work?',
                'a' => 'Photographs are hidden from the public to respect family privacy and modesty. When both candidates mutually agree to exchange photos, private photo viewing is free after admin moderation review. Approved private photos are protected with a dynamic viewer watermark and hold-to-view controls.',
            ],
            [
                'q' => 'When and how are contact details shared between families?',
                'a' => "Contact information is never shared automatically. First, Candidate A sends a formal proposal request. If Candidate B reviews the biodata and explicitly accepts, Candidate A pays a one-time fee of {$feeLabel}. Both parties then complete SMS OTP confirmation on their active mobile numbers before contact details are unlocked.",
            ],
            [
                'q' => 'Is RaabtaNow suitable for families and parents searching for their children?',
                'a' => 'Yes. RaabtaNow was built to respect Pakistani family traditions. Profiles can be registered and managed directly by candidates, parents, elder siblings, or guardians looking for a dignified, family-involved marriage search.',
            ],
        ];
    }

    /**
     * Resolve full SEO payload, HTTP status, JSON-LD graph, and SSR view context for any web path.
     *
     * @return array<string, mixed>
     */
    public static function resolve(string $path): array
    {
        $baseUrl = self::BASE_URL;
        $normalizedPath = trim($path, '/');

        $shortFee = self::getShortFeeLabel();
        $fullFee = self::getFeeLabel();

        // 1. Homepage
        if ($normalizedPath === '') {
            $faqs = self::getHomepageFaqs();
            $title = 'Online Rishta in Pakistan | Serious Proposals | RaabtaNow';
            $description = 'Discover serious marriage proposals across Pakistan with RaabtaNow. Free registration, zero public photos, and mutual-consent family matchmaking.';
            $canonical = $baseUrl . '/';

            $payload = [
                'title' => $title,
                'description' => $description,
                'canonical' => $canonical,
                'is_indexable' => true,
                'is_homepage' => true,
                'schema_type' => 'website',
                'http_status' => 200,
                'ssr' => [
                    'type' => 'homepage',
                    'h1' => 'Online Rishta in Pakistan. Serious Marriage Proposals. RaabtaNow.',
                    'couplet' => 'رشتہ صرف دو دلوں کے نہیں، دو خاندانوں کے ہوتے ہیں',
                    'intro' => 'Discover serious marriage proposals across Pakistan with RaabtaNow — where family tradition meets modern privacy. Zero public photos, no dating swiping culture, and contact details unlocked strictly with mutual consent.',
                    'unlock_fee_short' => $shortFee,
                    'unlock_fee_full' => $fullFee,
                    'faqs' => $faqs,
                    'landing_pages' => self::getLandingPages(),
                    'guides' => array_slice(self::getGuides(), 0, 6),
                ],
            ];
            $payload['json_ld'] = self::buildJsonLd($payload);

            return $payload;
        }

        // 2. Public static informational & discovery routes
        $publicRoutes = [
            'how-it-works' => [
                'title' => 'How Online Rishta Works | Private Matrimonial | RaabtaNow',
                'description' => 'Learn how RaabtaNow works: private matrimonial biodata, mutual consent proposals, and SMS OTP contact confirmation for Pakistani families.',
                'schema_type' => 'webpage',
                'breadcrumb' => 'How It Works',
                'h1' => 'How Online Rishta Works on RaabtaNow',
                'summary' => [
                    'Step 1 (Free): Create an account and complete your private matrimonial biodata with zero public photos or phone numbers.',
                    'Step 2 (Free): Filter serious candidates across Pakistan by city, age, sect, education, profession, and marital status.',
                    'Step 3 (Free): Send and receive formal rishta proposals with family involvement and explicit mutual consent.',
                    "Step 4 ({$shortFee} one-time): Only after mutual acceptance, complete the one-time contact unlock fee ({$fullFee}) and two-way SMS OTP confirmation to view phone numbers.",
                ],
            ],
            'pricing' => [
                'title' => 'RaabtaNow Pricing | Transparent Online Rishta Service',
                'description' => "Free registration, profile browsing, proposals, and admin-reviewed private photo viewing. One-time {$fullFee} fee only after mutual acceptance.",
                'schema_type' => 'webpage',
                'breadcrumb' => 'Pricing',
                'h1' => 'Simple, Transparent Pricing — No Monthly Subscriptions',
                'summary' => [
                    'Free forever: Account registration, matrimonial biodata setup, candidate search, shortlisting, sending and receiving rishta proposals, and mutually agreed private photo viewing after admin review.',
                    "One-time contact unlock ({$fullFee}): Charged only to the proposal sender after the recipient explicitly accepts the proposal, followed by two-way SMS OTP confirmation.",
                ],
            ],
            'about' => [
                'title' => 'About RaabtaNow | Privacy-First Pakistani Matrimonial',
                'description' => 'Discover the mission behind RaabtaNow: restoring privacy, honesty, and family dignity to Pakistani rishta matchmaking without dating culture.',
                'schema_type' => 'webpage',
                'breadcrumb' => 'About Us',
                'h1' => 'About RaabtaNow — Privacy-First Matrimonial in Pakistan',
                'summary' => [
                    'RaabtaNow was built for Pakistani individuals, parents, and guardians who want a serious, respectful marriage search without exposing photos or phone numbers publicly.',
                    'Based in Karachi and serving families nationwide and overseas, we combine family-first values with mutual-consent privacy controls.',
                ],
            ],
            'contact' => [
                'title' => 'Contact RaabtaNow | Online Rishta Support Pakistan',
                'description' => 'Contact RaabtaNow customer support in Karachi (+92 323 9225450, support@raabtanow.com) for matrimonial help and family assistance.',
                'schema_type' => 'webpage',
                'breadcrumb' => 'Contact Us',
                'h1' => 'Contact RaabtaNow Customer Support',
                'summary' => [
                    'Office: Sector 48-C, Korangi, Karachi, Sindh, Pakistan.',
                    'Helpline & WhatsApp Support: +92 323 9225450 | Email: support@raabtanow.com.',
                ],
            ],
            'privacy-policy' => [
                'title' => 'Privacy Policy | Confidential Matrimonial | RaabtaNow',
                'description' => 'Read RaabtaNow data protection practices: zero public candidate photos, hidden phone numbers, and mutual consent controls.',
                'schema_type' => 'webpage',
                'breadcrumb' => 'Privacy Policy',
                'h1' => 'RaabtaNow Privacy Policy',
            ],
            'child-safety' => [
                'title' => 'Child Safety Standards (CSAE / CSAM Policy) | RaabtaNow',
                'description' => 'Official Child Safety Standards for RaabtaNow: zero tolerance for CSAE/CSAM, mandatory 18+ policy, human moderation, and in-app reporting.',
                'schema_type' => 'webpage',
                'breadcrumb' => 'Child Safety Standards',
                'h1' => 'Child Safety Standards & Zero-Tolerance Policy',
            ],
            'terms' => [
                'title' => 'Terms & Conditions | Matrimonial Platform | RaabtaNow',
                'description' => 'Review the RaabtaNow user agreement and guidelines. Strictly dedicated to serious marriage proposals (Nikah) for adults 18+.',
                'schema_type' => 'webpage',
                'breadcrumb' => 'Terms & Conditions',
                'h1' => 'Terms & Conditions',
            ],
            'refund-policy' => [
                'title' => 'Return & Refund Policy | RaabtaNow Matrimonial',
                'description' => 'Clear terms covering our one-time contact unlock fee, duplicate transaction refunds, and support escalation timelines.',
                'schema_type' => 'webpage',
                'breadcrumb' => 'Refund Policy',
                'h1' => 'Return & Refund Policy',
            ],
            'delivery-policy' => [
                'title' => 'Service Delivery Policy | Digital Contact Unlock | RaabtaNow',
                'description' => 'Instant electronic fulfillment for contact unlock and SMS OTP confirmation upon mutual consent and payment completion.',
                'schema_type' => 'webpage',
                'breadcrumb' => 'Service Delivery Policy',
                'h1' => 'Service Delivery Policy',
            ],
            'search' => [
                'title' => 'Search Pakistani Rishta Profiles | Free Browse | RaabtaNow',
                'description' => 'Browse serious Pakistani rishta profiles online. Filter candidates by city, age, sect, education, and profession with complete privacy on RaabtaNow.',
                'schema_type' => 'collection',
                'breadcrumb' => 'Search Profiles',
                'h1' => 'Search Pakistani Rishta Profiles Online',
            ],
            'assisted-profile' => [
                'title' => 'Submit Assisted Matrimonial Profile | RaabtaNow',
                'description' => 'Submit your matrimonial biodata for personalized matchmaker assistance and guided family coordination on RaabtaNow.',
                'schema_type' => 'webpage',
                'breadcrumb' => 'Assisted Profile',
                'h1' => 'Submit an Assisted Matrimonial Profile',
            ],
            'assisted-profiles' => [
                'title' => 'Browse Assisted Matrimonial Listings | RaabtaNow',
                'description' => 'Explore assisted matrimonial listings coordinated by RaabtaNow matchmakers for families across Pakistan and abroad.',
                'schema_type' => 'collection',
                'breadcrumb' => 'Assisted Profiles',
                'h1' => 'Browse Assisted Matrimonial Listings',
            ],
            'guides' => [
                'title' => 'Pakistani Marriage Guides & Rishta Advice | RaabtaNow',
                'description' => 'Practical guides on Pakistani rishta meetings, biodata format, safety due diligence, second marriage, overseas checklists, and Sunnah Nikah advice.',
                'schema_type' => 'collection',
                'breadcrumb' => 'Marriage Guides',
                'h1' => 'Pakistani Marriage Guides & Rishta Advice',
            ],
        ];

        if (array_key_exists($normalizedPath, $publicRoutes)) {
            $routeData = $publicRoutes[$normalizedPath];
            $canonical = $baseUrl . '/' . $normalizedPath;
            $ssr = [
                'type' => 'static',
                'h1' => $routeData['h1'],
                'summary' => $routeData['summary'] ?? [],
                'landing_pages' => self::getLandingPages(),
            ];

            if ($normalizedPath === 'guides') {
                $ssr['type'] = 'guides_hub';
                $ssr['guides'] = self::getGuides();
            } elseif ($normalizedPath === 'search' || $normalizedPath === 'assisted-profiles') {
                $ssr['type'] = 'search';
                $ssr['profiles'] = self::fetchSampleProfiles([], 12);
            }

            $payload = [
                'title' => $routeData['title'],
                'description' => $routeData['description'],
                'canonical' => $canonical,
                'is_indexable' => true,
                'is_homepage' => false,
                'schema_type' => $routeData['schema_type'],
                'breadcrumb' => $routeData['breadcrumb'],
                'http_status' => 200,
                'ssr' => $ssr,
            ];
            $payload['json_ld'] = self::buildJsonLd($payload);

            return $payload;
        }

        // 3. Dedicated City / Overseas / Category SEO Landing Pages
        $landingPage = self::findLandingPage($normalizedPath);
        if ($landingPage !== null) {
            $canonical = $baseUrl . '/' . $landingPage['slug'];
            $filters = is_array($landingPage['filters'] ?? null) ? $landingPage['filters'] : [];
            $profiles = self::fetchSampleProfiles($filters, 12);
            $relatedPages = array_values(array_filter(
                self::getLandingPages(),
                fn (array $p) => in_array($p['slug'], $landingPage['relatedSlugs'] ?? [], true)
            ));
            $relatedGuides = array_values(array_filter(
                self::getGuides(),
                fn (array $g) => in_array($g['slug'], $landingPage['relatedGuideSlugs'] ?? [], true)
            ));

            $payload = [
                'title' => $landingPage['title'],
                'description' => $landingPage['description'],
                'canonical' => $canonical,
                'is_indexable' => true,
                'is_homepage' => false,
                'schema_type' => 'landing',
                'breadcrumb' => $landingPage['shortLabel'] ?? $landingPage['h1'],
                'http_status' => 200,
                'ssr' => [
                    'type' => 'landing',
                    'page' => $landingPage,
                    'profiles' => $profiles,
                    'related_pages' => $relatedPages,
                    'related_guides' => $relatedGuides,
                ],
            ];
            $payload['json_ld'] = self::buildJsonLd($payload);

            return $payload;
        }

        // 4. Marriage Guides (/guides/{slug})
        if (str_starts_with($normalizedPath, 'guides/')) {
            $guideSlug = substr($normalizedPath, strlen('guides/'));
            $guide = self::findGuide($guideSlug);

            if ($guide !== null) {
                $canonical = $baseUrl . '/guides/' . $guide['slug'];
                $title = $guide['title'] . ' | RaabtaNow';
                $description = $guide['metaDescription'] ?? $guide['excerpt'] ?? '';
                $otherGuides = array_values(array_filter(
                    self::getGuides(),
                    fn (array $g) => ($g['slug'] ?? '') !== $guide['slug']
                ));

                $payload = [
                    'title' => $title,
                    'description' => $description,
                    'canonical' => $canonical,
                    'is_indexable' => true,
                    'is_homepage' => false,
                    'schema_type' => 'article',
                    'breadcrumb' => $guide['title'],
                    'article_lastmod' => $guide['lastmod'] ?? '2026-12-16',
                    'http_status' => 200,
                    'ssr' => [
                        'type' => 'guide',
                        'guide' => $guide,
                        'related_guides' => array_slice($otherGuides, 0, 5),
                        'landing_pages' => array_slice(self::getLandingPages(), 0, 8),
                    ],
                ];
                $payload['json_ld'] = self::buildJsonLd($payload);

                return $payload;
            }

            return self::notFoundPayload($normalizedPath);
        }

        // 5. Dynamic Candidate Profiles (/profiles/{code}, /profile/{code}, /candidate/{code})
        if (preg_match('#^(profiles|profile|candidate)/([A-Za-z0-9\-_]+)$#', $normalizedPath, $matches)) {
            $segment = $matches[1];
            $profileCode = $matches[2];

            // Note: /profile/edit and /profile/preferences are authenticated private SPA pages
            if ($segment === 'profile' && in_array($profileCode, ['edit', 'preferences'], true)) {
                return self::privateSpaPayload($normalizedPath);
            }

            try {
                $profile = Profile::with(['user', 'preferences'])
                    ->where('profile_code', $profileCode)
                    ->where('profile_status', 'active')
                    ->whereHas('user', function ($q) {
                        $q->where('status', '!=', 'suspended')
                            ->whereNotNull('email_verified_at');
                    })
                    ->first();

                if ($profile) {
                    $age = $profile->age ? "{$profile->age} Yrs" : null;
                    $gender = $profile->gender ? ucfirst($profile->gender) : 'Candidate';
                    $cleanProfession = self::cleanDisplayValue($profile->profession ? ucwords(str_replace('_', ' ', $profile->profession)) : null);
                    $cleanCity = self::cleanDisplayValue(
                        $profile->isOverseas()
                            ? $profile->location_display
                            : ($profile->city ? ucwords($profile->city) : null)
                    );
                    $cleanSect = ($profile->religion === 'Islam') ? self::cleanDisplayValue($profile->sect) : null;
                    $cleanEducation = self::cleanDisplayValue($profile->education);
                    $maritalStatus = $profile->marital_status ? ucwords(str_replace('_', ' ', $profile->marital_status)) : null;
                    $managedBy = self::formatManagedBy($profile->managed_by);

                    $titleParts = array_filter([
                        $age,
                        $cleanSect,
                        $gender,
                        $cleanProfession ? "({$cleanProfession})" : null,
                        $cleanCity ? "in {$cleanCity}" : null,
                    ]);
                    $titleDesc = implode(' ', $titleParts) ?: "Matrimonial Profile";
                    $title = "{$titleDesc} | Profile {$profile->profile_code} | RaabtaNow";

                    $descParts = array_filter([
                        $age,
                        $cleanSect,
                        $gender,
                        $cleanEducation,
                        $cleanProfession,
                        $cleanCity ? "based in {$cleanCity}" : null,
                    ]);
                    $descBio = implode(', ', $descParts) ?: "Candidate #{$profile->profile_code}";
                    $approvedAboutSnippet = null;
                    if ($profile->isAboutApproved() && !empty(trim((string) $profile->about))) {
                        $cleanAbout = preg_replace('/\s+/', ' ', trim((string) $profile->about));
                        $approvedAboutSnippet = mb_strlen($cleanAbout) > 105
                            ? rtrim(mb_substr($cleanAbout, 0, 102)) . '...'
                            : $cleanAbout;
                    }
                    $description = $approvedAboutSnippet
                        ? "{$descBio}. {$approvedAboutSnippet} View private matrimonial biodata on RaabtaNow."
                        : "View matrimonial biodata for {$descBio}. Explore serious Pakistani marriage proposals privately on RaabtaNow.";
                    $canonical = $baseUrl . '/profiles/' . $profile->profile_code;

                    $citySlug = self::mapCityToLandingSlug($profile->city);
                    $professionSlug = self::mapProfessionToLandingSlug($profile->profession);
                    $sectSlug = ($profile->religion === 'Islam') ? self::mapSectToLandingSlug($profile->sect) : null;

                    $summary = self::buildFactualProfileSummary(
                        $profile->profile_code,
                        $profile->age,
                        $gender,
                        $maritalStatus,
                        $cleanSect,
                        $cleanCity,
                        $cleanEducation,
                        $cleanProfession,
                        $managedBy,
                        false
                    );

                    $prefsSummary = self::formatPreferencesSummary($profile->preferences);
                    $similarProfiles = self::fetchSimilarProfiles($profile, 4);

                    $payload = [
                        'title' => $title,
                        'description' => $description,
                        'canonical' => $canonical,
                        'is_indexable' => true,
                        'is_homepage' => false,
                        'schema_type' => 'profile',
                        'breadcrumb' => 'Profile ' . $profile->profile_code,
                        'date_modified' => $profile->updated_at ? $profile->updated_at->toIso8601String() : null,
                        'http_status' => 200,
                        'ssr' => [
                            'type' => 'profile',
                            'profile' => [
                                'code' => $profile->profile_code,
                                'age' => $profile->age,
                                'gender' => $gender,
                                'gender_raw' => $profile->gender,
                                'city' => $profile->city,
                                'clean_city' => $cleanCity,
                                'religion' => $profile->religion,
                                'sect' => $cleanSect,
                                'education' => $profile->education,
                                'clean_education' => $cleanEducation,
                                'profession' => $profile->profession,
                                'clean_profession' => $cleanProfession,
                                'marital_status' => $maritalStatus,
                                'height_formatted' => $profile->height_formatted,
                                'managed_by' => $managedBy,
                                'summary' => $summary,
                                'about' => $profile->isAboutApproved() ? $profile->about : null,
                                'family_background' => $profile->isFamilyBackgroundApproved() ? $profile->family_background : null,
                                'preferences' => $prefsSummary,
                                'similar_profiles' => $similarProfiles,
                                'city_slug' => $citySlug,
                                'profession_slug' => $professionSlug,
                                'sect_slug' => $sectSlug,
                                'is_assisted' => false,
                            ],
                        ],
                    ];
                    $payload['json_ld'] = self::buildJsonLd($payload);

                    return $payload;
                }
            } catch (\Throwable) {
                // Fall through gracefully on DB issues
            }

            return self::notFoundPayload($normalizedPath);
        }

        // 6. Dynamic Assisted Listings (/listings/{code})
        if (preg_match('#^listings/([A-Za-z0-9\-_]+)$#', $normalizedPath, $matches)) {
            $listingCode = $matches[1];
            try {
                $listing = AssistedListing::where('listing_code', $listingCode)
                    ->where('listing_status', 'published')
                    ->first();

                if ($listing) {
                    $ageInt = $listing->date_of_birth ? $listing->date_of_birth->age : null;
                    $age = $ageInt ? "{$ageInt} Yrs" : null;
                    $gender = $listing->gender ? ucfirst($listing->gender) : 'Candidate';
                    $cleanProfession = self::cleanDisplayValue($listing->profession ? ucwords(str_replace('_', ' ', $listing->profession)) : null);
                    $cleanCity = self::cleanDisplayValue($listing->city ? ucwords($listing->city) : null);
                    $cleanSect = ($listing->religion === 'Islam') ? self::cleanDisplayValue($listing->sect) : null;
                    $cleanEducation = self::cleanDisplayValue($listing->education);
                    $maritalStatus = $listing->marital_status ? ucwords(str_replace('_', ' ', $listing->marital_status)) : null;
                    $managedBy = self::formatManagedBy($listing->managed_by);

                    $titleParts = array_filter([
                        $age,
                        $cleanSect,
                        $gender,
                        $cleanProfession ? "({$cleanProfession})" : null,
                        $cleanCity ? "in {$cleanCity}" : null,
                    ]);
                    $titleDesc = implode(' ', $titleParts) ?: 'Assisted Proposal';
                    $title = "{$titleDesc} | Assisted Listing {$listing->listing_code} | RaabtaNow";

                    $descParts = array_filter([
                        $age,
                        $cleanSect,
                        $gender,
                        $cleanEducation,
                        $cleanProfession,
                        $cleanCity ? "in {$cleanCity}" : null,
                    ]);
                    $descBio = implode(', ', $descParts) ?: "Listing #{$listing->listing_code}";
                    $description = "Assisted matrimonial proposal for {$descBio}. Managed through RaabtaNow matchmaker support with family privacy.";
                    $canonical = $baseUrl . '/listings/' . $listing->listing_code;

                    $heightFormatted = null;
                    if ($listing->height) {
                        $totalInches = round($listing->height / 2.54);
                        $heightFormatted = sprintf("%d'%d\" (%d cm)", floor($totalInches / 12), $totalInches % 12, $listing->height);
                    }

                    $summary = self::buildFactualProfileSummary(
                        $listing->listing_code,
                        $ageInt,
                        $gender,
                        $maritalStatus,
                        $cleanSect,
                        $cleanCity,
                        $cleanEducation,
                        $cleanProfession,
                        $managedBy,
                        true
                    );

                    $payload = [
                        'title' => $title,
                        'description' => $description,
                        'canonical' => $canonical,
                        'is_indexable' => true,
                        'is_homepage' => false,
                        'schema_type' => 'listing',
                        'breadcrumb' => 'Listing ' . $listing->listing_code,
                        'date_modified' => $listing->updated_at ? $listing->updated_at->toIso8601String() : null,
                        'http_status' => 200,
                        'ssr' => [
                            'type' => 'profile',
                            'profile' => [
                                'code' => $listing->listing_code,
                                'age' => $ageInt,
                                'gender' => $gender,
                                'gender_raw' => $listing->gender,
                                'city' => $listing->city,
                                'clean_city' => $cleanCity,
                                'religion' => $listing->religion,
                                'sect' => $cleanSect,
                                'education' => $listing->education,
                                'clean_education' => $cleanEducation,
                                'profession' => $listing->profession,
                                'clean_profession' => $cleanProfession,
                                'marital_status' => $maritalStatus,
                                'height_formatted' => $heightFormatted,
                                'managed_by' => $managedBy,
                                'summary' => $summary,
                                'about' => $listing->public_about,
                                'preferences' => [],
                                'similar_profiles' => self::fetchSampleProfiles(
                                    array_filter(['city' => $cleanCity, 'gender' => $listing->gender]),
                                    4
                                ),
                                'city_slug' => self::mapCityToLandingSlug($listing->city),
                                'profession_slug' => self::mapProfessionToLandingSlug($listing->profession),
                                'sect_slug' => ($listing->religion === 'Islam') ? self::mapSectToLandingSlug($listing->sect) : null,
                                'is_assisted' => true,
                            ],
                        ],
                    ];
                    $payload['json_ld'] = self::buildJsonLd($payload);

                    return $payload;
                }
            } catch (\Throwable) {
                // Fall through gracefully on DB issues
            }

            return self::notFoundPayload($normalizedPath);
        }

        // 7. Known private / authenticated SPA routes (200 OK, strictly noindex)
        if (self::isKnownPrivateRoute($normalizedPath)) {
            return self::privateSpaPayload($normalizedPath);
        }

        // 8. Anything else is a true 404 Not Found (no soft 404s)
        return self::notFoundPayload($normalizedPath);
    }

    /**
     * Check whether a path is a legitimate non-indexable SPA route.
     */
    private static function isKnownPrivateRoute(string $normalizedPath): bool
    {
        $exactPrivate = [
            'login',
            'register',
            'forgot-password',
            'reset-password',
            'verify-email',
            'dashboard',
            'profile',
            'profile/edit',
            'profile/preferences',
            'verification',
            'shortlist',
            'requests',
            'proposals',
            'admin',
        ];

        if (in_array($normalizedPath, $exactPrivate, true)) {
            return true;
        }

        if (preg_match('#^(confirm-profile|verify-doc)/[A-Za-z0-9\-_]+$#', $normalizedPath)) {
            return true;
        }

        return false;
    }

    /**
     * Private SPA route payload (200 OK, noindex).
     *
     * @return array<string, mixed>
     */
    private static function privateSpaPayload(string $normalizedPath): array
    {
        return [
            'title' => 'RaabtaNow — Privacy-First Pakistani Matrimonial',
            'description' => 'Private and respectful matrimonial discovery in Pakistan.',
            'canonical' => self::BASE_URL . '/' . $normalizedPath,
            'is_indexable' => false,
            'is_homepage' => false,
            'schema_type' => null,
            'http_status' => 200,
            'ssr' => null,
            'json_ld' => null,
        ];
    }

    /**
     * True 404 payload for nonexistent pages / profiles / guides.
     *
     * @return array<string, mixed>
     */
    private static function notFoundPayload(string $normalizedPath): array
    {
        return [
            'title' => 'Page Not Found | RaabtaNow',
            'description' => 'The page or matrimonial profile you requested could not be found on RaabtaNow.',
            'canonical' => self::BASE_URL . '/' . $normalizedPath,
            'is_indexable' => false,
            'is_homepage' => false,
            'schema_type' => null,
            'http_status' => 404,
            'ssr' => null,
            'json_ld' => null,
        ];
    }

    /**
     * Fetch sanitized active profiles for server-rendered HTML snapshots on search & landing pages.
     *
     * @param array<string, string> $filters
     * @return array<int, array<string, mixed>>
     */
    private static function fetchSampleProfiles(array $filters, int $limit = 12): array
    {
        try {
            $query = Profile::query()
                ->where('profile_status', 'active')
                ->whereHas('user', function ($q) {
                    $q->where('status', '!=', 'suspended')
                        ->whereNotNull('email_verified_at');
                });

            if (!empty($filters['city'])) {
                $query->where('city', $filters['city']);
            }
            if (!empty($filters['profession'])) {
                $query->where('profession', $filters['profession']);
            }
            if (!empty($filters['sect'])) {
                $query->where('sect', $filters['sect']);
            }
            if (!empty($filters['marital_status'])) {
                $query->where('marital_status', $filters['marital_status']);
            }
            if (!empty($filters['gender'])) {
                $query->where('gender', $filters['gender']);
            }

            $rows = $query->latest('updated_at')->limit($limit)->get();

            $result = [];
            foreach ($rows as $p) {
                $result[] = [
                    'code' => $p->profile_code,
                    'age' => $p->age,
                    'gender' => $p->gender ? ucfirst($p->gender) : 'Candidate',
                    'city' => $p->city,
                    'education' => $p->education,
                    'profession' => $p->profession,
                    'sect' => ($p->religion === 'Islam' && $p->sect) ? $p->sect : null,
                    'marital_status' => $p->marital_status ? ucwords(str_replace('_', ' ', $p->marital_status)) : null,
                ];
            }

            return $result;
        } catch (\Throwable) {
            return [];
        }
    }

    /**
     * Map canonical city value to its SEO landing slug if one exists.
     */
    public static function mapCityToLandingSlug(?string $city): ?string
    {
        if (!$city) {
            return null;
        }

        $map = [
            'Karachi' => 'rishta-in-karachi',
            'Lahore' => 'rishta-in-lahore',
            'Islamabad' => 'rishta-in-islamabad',
            'Rawalpindi' => 'rishta-in-rawalpindi',
            'Faisalabad' => 'rishta-in-faisalabad',
            'Multan' => 'rishta-in-multan',
            'Peshawar' => 'rishta-in-peshawar',
            'Hyderabad' => 'rishta-in-hyderabad',
        ];

        return $map[$city] ?? null;
    }

    /**
     * Map canonical profession value to its SEO landing slug if one exists.
     */
    public static function mapProfessionToLandingSlug(?string $profession): ?string
    {
        if (!$profession) {
            return null;
        }

        $map = [
            'Medical / Healthcare' => 'doctor-rishta-pakistan',
            'Engineering' => 'engineer-rishta-pakistan',
        ];

        return $map[$profession] ?? null;
    }

    /**
     * Map canonical sect value to its SEO landing slug if one exists.
     */
    public static function mapSectToLandingSlug(?string $sect): ?string
    {
        if (!$sect) {
            return null;
        }

        $map = [
            'Sunni' => 'sunni-rishta-pakistan',
            'Shia' => 'shia-rishta-pakistan',
        ];

        return $map[$sect] ?? null;
    }

    /**
     * Filter out generic placeholder options ("Other", "Prefer not to say") from SEO titles & summaries.
     */
    private static function cleanDisplayValue(?string $value): ?string
    {
        if ($value === null) {
            return null;
        }
        $trimmed = trim($value);
        if ($trimmed === '') {
            return null;
        }
        $ignored = ['other', 'prefer not to say', 'n/a', 'none', 'no religion'];
        if (in_array(strtolower($trimmed), $ignored, true)) {
            return null;
        }

        return $trimmed;
    }

    /**
     * Format managed_by slug into human-readable label.
     */
    private static function formatManagedBy(?string $managedBy): ?string
    {
        if (!$managedBy) {
            return null;
        }

        return match (strtolower($managedBy)) {
            'myself' => 'Candidate (Self)',
            'parent' => 'Parents',
            'sibling' => 'Brother / Sister',
            'guardian' => 'Guardian',
            'family' => 'Family Member',
            default => ucwords(str_replace('_', ' ', $managedBy)),
        };
    }

    /**
     * Build a concise, factual 2-sentence summary using only real, non-placeholder fields.
     */
    private static function buildFactualProfileSummary(
        string $code,
        ?int $age,
        string $gender,
        ?string $maritalStatus,
        ?string $cleanSect,
        ?string $cleanCity,
        ?string $cleanEducation,
        ?string $cleanProfession,
        ?string $managedBy,
        bool $isAssisted
    ): string {
        $descriptor = implode(' ', array_filter([
            $age ? "{$age}-year-old" : null,
            $maritalStatus ? strtolower($maritalStatus) : null,
            $cleanSect,
            strtolower($gender),
        ]));

        $sentence1 = ($isAssisted ? "Assisted listing #{$code}" : "Candidate #{$code}") . ' is ' . ($descriptor ? "a {$descriptor}" : 'an active matrimonial candidate');
        if ($cleanCity) {
            $sentence1 .= " based in {$cleanCity}, Pakistan";
        }
        if ($cleanEducation && $cleanProfession) {
            $sentence1 .= " with {$cleanEducation} education working in {$cleanProfession}";
        } elseif ($cleanEducation) {
            $sentence1 .= " with {$cleanEducation} education";
        } elseif ($cleanProfession) {
            $sentence1 .= " working in {$cleanProfession}";
        }
        $sentence1 .= '.';

        $sentence2 = $managedBy
            ? "This profile is managed by {$managedBy} for serious marriage proposals on RaabtaNow with zero public photos and mutual-consent contact unlock."
            : 'This profile is open to serious marriage proposals on RaabtaNow with zero public photos and mutual-consent contact unlock.';

        return $sentence1 . ' ' . $sentence2;
    }

    /**
     * Extract non-sensitive public partner preference rows for structured HTML display.
     *
     * @param \App\Models\ProfilePreference|null $prefs
     * @return array<string, string>
     */
    private static function formatPreferencesSummary($prefs): array
    {
        if (!$prefs) {
            return [];
        }

        $items = [];
        if (!empty($prefs->min_age) && !empty($prefs->max_age)) {
            $items['Preferred Age'] = "{$prefs->min_age} – {$prefs->max_age} years";
        }
        if (!empty($prefs->preferred_cities) && is_array($prefs->preferred_cities)) {
            $cities = array_values(array_filter(array_map([self::class, 'cleanDisplayValue'], $prefs->preferred_cities)));
            if (!empty($cities)) {
                $items['Preferred Cities'] = implode(', ', $cities);
            }
        }
        $prefReligion = self::cleanDisplayValue($prefs->preferred_religion);
        $prefSect = ($prefReligion === 'Islam') ? self::cleanDisplayValue($prefs->preferred_sect) : null;
        if ($prefReligion) {
            $items['Preferred Faith'] = $prefSect ? "{$prefReligion} ({$prefSect})" : $prefReligion;
        }
        $prefEdu = self::cleanDisplayValue($prefs->preferred_education);
        if ($prefEdu) {
            $items['Minimum Education'] = $prefEdu;
        }
        if (!empty($prefs->preferred_marital_status) && is_array($prefs->preferred_marital_status)) {
            $statuses = array_map(
                fn (string $s) => ucwords(str_replace('_', ' ', $s)),
                $prefs->preferred_marital_status
            );
            if (!empty($statuses)) {
                $items['Marital Status'] = implode(', ', $statuses);
            }
        }

        return $items;
    }

    /**
     * Fetch 4 similar active profiles for internal linking on candidate detail pages.
     *
     * @return array<int, array<string, mixed>>
     */
    private static function fetchSimilarProfiles(Profile $current, int $limit = 4): array
    {
        try {
            $baseQuery = fn () => Profile::query()
                ->where('id', '!=', $current->id)
                ->where('profile_status', 'active')
                ->where('gender', $current->gender)
                ->whereHas('user', function ($q) {
                    $q->where('status', '!=', 'suspended')
                        ->whereNotNull('email_verified_at');
                });

            $cleanCity = self::cleanDisplayValue($current->city);
            $rows = collect();

            if ($cleanCity) {
                $rows = $baseQuery()->where('city', $cleanCity)->latest('updated_at')->limit($limit)->get();
            }

            if ($rows->count() < $limit) {
                $excludeIds = $rows->pluck('id')->push($current->id)->all();
                $more = Profile::query()
                    ->whereNotIn('id', $excludeIds)
                    ->where('profile_status', 'active')
                    ->where('gender', $current->gender)
                    ->whereHas('user', function ($q) {
                        $q->where('status', '!=', 'suspended')
                            ->whereNotNull('email_verified_at');
                    })
                    ->latest('updated_at')
                    ->limit($limit - $rows->count())
                    ->get();
                $rows = $rows->concat($more);
            }

            $result = [];
            foreach ($rows as $p) {
                $result[] = [
                    'code' => $p->profile_code,
                    'age' => $p->age,
                    'gender' => $p->gender ? ucfirst($p->gender) : 'Candidate',
                    'city' => self::cleanDisplayValue($p->city),
                    'profession' => self::cleanDisplayValue($p->profession),
                    'education' => self::cleanDisplayValue($p->education),
                ];
            }

            return $result;
        } catch (\Throwable) {
            return [];
        }
    }

    /**
     * Build a valid JSON-LD @graph array (encoded cleanly via json_encode—no HTML entities!).
     *
     * @param array<string, mixed> $seo
     * @return array<string, mixed>
     */
    private static function buildJsonLd(array $seo): array
    {
        $baseUrl = self::BASE_URL;
        $graph = [
            [
                '@type' => 'Organization',
                '@id' => $baseUrl . '/#organization',
                'name' => 'RaabtaNow',
                'url' => $baseUrl . '/',
                'description' => 'Privacy-first Pakistani matrimonial and online rishta platform for serious marriage proposals, mutual proposal consent, and optional matchmaker assistance.',
                'logo' => [
                    '@type' => 'ImageObject',
                    'url' => $baseUrl . '/favicon-192x192.png',
                    'width' => 192,
                    'height' => 192,
                ],
                'knowsAbout' => [
                    'Online Rishta in Pakistan',
                    'Pakistani Matrimonial Service',
                    'Serious Marriage Proposals',
                    'Halal Matchmaking',
                    'Nikah Proposals',
                    'Overseas Pakistani Rishta',
                    'Private Family Matchmaking',
                ],
                'contactPoint' => [
                    '@type' => 'ContactPoint',
                    'telephone' => '+92-323-9225450',
                    'contactType' => 'customer service',
                    'areaServed' => ['PK', 'AE', 'SA', 'GB', 'US', 'CA'],
                    'availableLanguage' => ['en', 'ur'],
                ],
                'address' => [
                    '@type' => 'PostalAddress',
                    'streetAddress' => 'Sector 48-C, Korangi',
                    'addressLocality' => 'Karachi',
                    'addressRegion' => 'Sindh',
                    'addressCountry' => 'PK',
                ],
                'sameAs' => [
                    'https://www.facebook.com/p/Raabta-Now-61594211561148/',
                    'https://www.instagram.com/raabtanow/',
                    'https://play.google.com/store/apps/details?id=com.raabtanow.app',
                ],
            ],
            [
                '@type' => 'WebSite',
                '@id' => $baseUrl . '/#website',
                'url' => $baseUrl . '/',
                'name' => 'RaabtaNow',
                'publisher' => [
                    '@id' => $baseUrl . '/#organization',
                ],
                'inLanguage' => 'en-PK',
                'potentialAction' => [
                    '@type' => 'SearchAction',
                    'target' => $baseUrl . '/search?city={search_term_string}',
                    'query-input' => 'required name=search_term_string',
                ],
            ],
        ];

        // Homepage: MobileApplication + FAQPage
        if (!empty($seo['is_homepage'])) {
            $graph[] = [
                '@type' => 'MobileApplication',
                '@id' => $baseUrl . '/#android-app',
                'name' => 'RaabtaNow — Online Rishta Pakistan',
                'operatingSystem' => 'Android',
                'applicationCategory' => 'LifestyleApplication',
                'installUrl' => 'https://play.google.com/store/apps/details?id=com.raabtanow.app',
                'offers' => [
                    '@type' => 'Offer',
                    'price' => '0',
                    'priceCurrency' => 'PKR',
                ],
                'publisher' => [
                    '@id' => $baseUrl . '/#organization',
                ],
            ];

            $faqs = $seo['ssr']['faqs'] ?? self::getHomepageFaqs();
            $graph[] = self::buildFaqSchema($baseUrl . '/#faq', $faqs);
        }

        // SEO Landing Pages: CollectionPage + BreadcrumbList + FAQPage
        if (($seo['schema_type'] ?? '') === 'landing' && !empty($seo['ssr']['page'])) {
            $page = $seo['ssr']['page'];
            $graph[] = [
                '@type' => 'CollectionPage',
                '@id' => $seo['canonical'] . '#webpage',
                'url' => $seo['canonical'],
                'name' => $seo['title'],
                'description' => $seo['description'],
                'isPartOf' => ['@id' => $baseUrl . '/#website'],
                'inLanguage' => 'en-PK',
            ];

            $graph[] = self::buildBreadcrumbSchema([
                ['name' => 'Home', 'url' => $baseUrl . '/'],
                ['name' => 'Browse Profiles', 'url' => $baseUrl . '/search'],
                ['name' => $page['shortLabel'] ?? $page['h1'], 'url' => $seo['canonical']],
            ]);

            if (!empty($page['faqs']) && is_array($page['faqs'])) {
                $graph[] = self::buildFaqSchema($seo['canonical'] . '#faq', $page['faqs']);
            }
        }

        // Marriage Guide Articles: Article + BreadcrumbList
        if (($seo['schema_type'] ?? '') === 'article' && !empty($seo['ssr']['guide'])) {
            $guide = $seo['ssr']['guide'];
            $lastmod = $seo['article_lastmod'] ?? '2026-12-16';
            $graph[] = [
                '@type' => 'Article',
                '@id' => $seo['canonical'] . '#article',
                'headline' => $guide['title'],
                'description' => $seo['description'],
                'image' => $baseUrl . '/images/raabtanow/privacy-trust.jpg',
                'datePublished' => $lastmod,
                'dateModified' => $lastmod,
                'author' => [
                    '@type' => 'Organization',
                    'name' => $guide['author'] ?? 'RaabtaNow Editorial Team',
                    'url' => $baseUrl . '/',
                ],
                'publisher' => ['@id' => $baseUrl . '/#organization'],
                'mainEntityOfPage' => [
                    '@type' => 'WebPage',
                    '@id' => $seo['canonical'],
                ],
                'inLanguage' => 'en-PK',
            ];

            $graph[] = self::buildBreadcrumbSchema([
                ['name' => 'Home', 'url' => $baseUrl . '/'],
                ['name' => 'Marriage Guides', 'url' => $baseUrl . '/guides'],
                ['name' => $guide['title'], 'url' => $seo['canonical']],
            ]);
        }

        // Dynamic Profiles & Assisted Listings: ProfilePage (with required mainEntity Person) + BreadcrumbList
        if (in_array($seo['schema_type'] ?? '', ['profile', 'listing'], true)) {
            $profileInfo = $seo['ssr']['profile'] ?? [];
            $code = $profileInfo['code'] ?? '';

            $mainEntity = [
                '@type' => 'Person',
                '@id' => $seo['canonical'] . '#person',
                'name' => $code ? "Candidate #{$code}" : ($seo['breadcrumb'] ?? 'Matrimonial Candidate'),
                'description' => $seo['description'],
            ];
            if ($code !== '') {
                $mainEntity['identifier'] = $code;
            }
            if (!empty($profileInfo['gender_raw'])) {
                $mainEntity['gender'] = ucfirst((string) $profileInfo['gender_raw']);
            }
            if (!empty($profileInfo['clean_profession'])) {
                $mainEntity['jobTitle'] = $profileInfo['clean_profession'];
            }
            if (!empty($profileInfo['clean_city'])) {
                $mainEntity['homeLocation'] = [
                    '@type' => 'Place',
                    'name' => $profileInfo['clean_city'] . ', Pakistan',
                ];
            }

            $profileNode = [
                '@type' => 'ProfilePage',
                '@id' => $seo['canonical'] . '#webpage',
                'url' => $seo['canonical'],
                'name' => $seo['title'],
                'description' => $seo['description'],
                'mainEntity' => $mainEntity,
                'isPartOf' => ['@id' => $baseUrl . '/#website'],
                'inLanguage' => 'en-PK',
            ];
            if (!empty($seo['date_modified'])) {
                $profileNode['dateModified'] = $seo['date_modified'];
            }

            $graph[] = $profileNode;

            $graph[] = self::buildBreadcrumbSchema([
                ['name' => 'Home', 'url' => $baseUrl . '/'],
                ['name' => 'Search Profiles', 'url' => $baseUrl . '/search'],
                ['name' => $seo['breadcrumb'] ?? 'Profile', 'url' => $seo['canonical']],
            ]);
        }

        // Standard public pages: WebPage / CollectionPage + BreadcrumbList
        if (in_array($seo['schema_type'] ?? '', ['webpage', 'collection'], true)) {
            $graph[] = [
                '@type' => $seo['schema_type'] === 'collection' ? 'CollectionPage' : 'WebPage',
                '@id' => $seo['canonical'] . '#webpage',
                'url' => $seo['canonical'],
                'name' => $seo['title'],
                'description' => $seo['description'],
                'isPartOf' => ['@id' => $baseUrl . '/#website'],
                'inLanguage' => 'en-PK',
            ];

            if (!empty($seo['breadcrumb'])) {
                $graph[] = self::buildBreadcrumbSchema([
                    ['name' => 'Home', 'url' => $baseUrl . '/'],
                    ['name' => $seo['breadcrumb'], 'url' => $seo['canonical']],
                ]);
            }
        }

        return [
            '@context' => 'https://schema.org',
            '@graph' => $graph,
        ];
    }

    /**
     * @param array<int, array{q: string, a: string}> $faqs
     * @return array<string, mixed>
     */
    private static function buildFaqSchema(string $id, array $faqs): array
    {
        $entities = [];
        foreach ($faqs as $faq) {
            if (empty($faq['q']) || empty($faq['a'])) {
                continue;
            }
            $entities[] = [
                '@type' => 'Question',
                'name' => $faq['q'],
                'acceptedAnswer' => [
                    '@type' => 'Answer',
                    'text' => $faq['a'],
                ],
            ];
        }

        return [
            '@type' => 'FAQPage',
            '@id' => $id,
            'mainEntity' => $entities,
        ];
    }

    /**
     * @param array<int, array{name: string, url: string}> $items
     * @return array<string, mixed>
     */
    private static function buildBreadcrumbSchema(array $items): array
    {
        $list = [];
        foreach ($items as $idx => $item) {
            $list[] = [
                '@type' => 'ListItem',
                'position' => $idx + 1,
                'name' => $item['name'],
                'item' => $item['url'],
            ];
        }

        return [
            '@type' => 'BreadcrumbList',
            'itemListElement' => $list,
        ];
    }

    /**
     * Build complete XML sitemap covering static pages, SEO landing pages, guides, profiles & listings.
     */
    public static function buildSitemapXml(): string
    {
        $baseUrl = self::BASE_URL;
        $today = '2026-12-16';

        $pages = [
            ['loc' => $baseUrl . '/', 'priority' => '1.0', 'changefreq' => 'daily', 'lastmod' => $today],
            ['loc' => $baseUrl . '/search', 'priority' => '0.9', 'changefreq' => 'daily', 'lastmod' => $today],
            ['loc' => $baseUrl . '/assisted-profiles', 'priority' => '0.85', 'changefreq' => 'daily', 'lastmod' => $today],
            ['loc' => $baseUrl . '/assisted-profile', 'priority' => '0.75', 'changefreq' => 'monthly', 'lastmod' => $today],
            ['loc' => $baseUrl . '/how-it-works', 'priority' => '0.9', 'changefreq' => 'monthly', 'lastmod' => $today],
            ['loc' => $baseUrl . '/pricing', 'priority' => '0.8', 'changefreq' => 'monthly', 'lastmod' => $today],
            ['loc' => $baseUrl . '/about', 'priority' => '0.8', 'changefreq' => 'monthly', 'lastmod' => $today],
            ['loc' => $baseUrl . '/contact', 'priority' => '0.7', 'changefreq' => 'monthly', 'lastmod' => $today],
            ['loc' => $baseUrl . '/guides', 'priority' => '0.85', 'changefreq' => 'weekly', 'lastmod' => $today],
            ['loc' => $baseUrl . '/privacy-policy', 'priority' => '0.4', 'changefreq' => 'yearly', 'lastmod' => $today],
            ['loc' => $baseUrl . '/child-safety', 'priority' => '0.4', 'changefreq' => 'yearly', 'lastmod' => $today],
            ['loc' => $baseUrl . '/terms', 'priority' => '0.4', 'changefreq' => 'yearly', 'lastmod' => $today],
            ['loc' => $baseUrl . '/refund-policy', 'priority' => '0.3', 'changefreq' => 'yearly', 'lastmod' => $today],
            ['loc' => $baseUrl . '/delivery-policy', 'priority' => '0.3', 'changefreq' => 'yearly', 'lastmod' => $today],
        ];

        // 20 Dedicated City, Overseas & Category SEO Landing Pages
        foreach (self::getLandingPages() as $landing) {
            $pages[] = [
                'loc' => $baseUrl . '/' . $landing['slug'],
                'priority' => $landing['group'] === 'city' ? '0.9' : '0.85',
                'changefreq' => 'weekly',
                'lastmod' => $today,
            ];
        }

        // All Marriage Guides
        foreach (self::getGuides() as $guide) {
            $pages[] = [
                'loc' => $baseUrl . '/guides/' . $guide['slug'],
                'priority' => '0.8',
                'changefreq' => 'monthly',
                'lastmod' => $guide['lastmod'] ?? $today,
            ];
        }

        // Active candidate profiles & published assisted listings
        try {
            $activeProfiles = Profile::where('profile_status', 'active')
                ->whereHas('user', function ($q) {
                    $q->where('status', '!=', 'suspended')
                        ->whereNotNull('email_verified_at');
                })
                ->select(['profile_code', 'updated_at'])
                ->get();

            foreach ($activeProfiles as $p) {
                $pages[] = [
                    'loc' => $baseUrl . '/profiles/' . $p->profile_code,
                    'priority' => '0.75',
                    'changefreq' => 'weekly',
                    'lastmod' => $p->updated_at ? $p->updated_at->format('Y-m-d') : $today,
                ];
            }

            $assistedListings = AssistedListing::where('listing_status', 'published')
                ->select(['listing_code', 'updated_at'])
                ->get();

            foreach ($assistedListings as $l) {
                $pages[] = [
                    'loc' => $baseUrl . '/listings/' . $l->listing_code,
                    'priority' => '0.75',
                    'changefreq' => 'weekly',
                    'lastmod' => $l->updated_at ? $l->updated_at->format('Y-m-d') : $today,
                ];
            }
        } catch (\Throwable) {
            // Gracefully serve static + landing + guide URLs if DB unavailable
        }

        $xml = '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
        $xml .= '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";

        foreach ($pages as $page) {
            $loc = htmlspecialchars($page['loc'], ENT_XML1 | ENT_QUOTES, 'UTF-8');
            $xml .= "  <url>\n";
            $xml .= "    <loc>{$loc}</loc>\n";
            $xml .= "    <lastmod>{$page['lastmod']}</lastmod>\n";
            $xml .= "    <changefreq>{$page['changefreq']}</changefreq>\n";
            $xml .= "    <priority>{$page['priority']}</priority>\n";
            $xml .= "  </url>\n";
        }
        $xml .= '</urlset>';

        return $xml;
    }
}
