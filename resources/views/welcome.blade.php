<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <!-- Google Tag Manager -->
        <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
        new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
        j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
        'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
        })(window,document,'script','dataLayer','GTM-5SW4B2Q7');</script>
        <!-- End Google Tag Manager -->
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5">
        <meta name="csrf-token" content="{{ csrf_token() }}">
        <meta name="google-site-verification" content="miUxYxjTRQVdZLAJfYZnXM3qhkgMEBf2O4iOa1EczYs" />

        <title>{{ $seo['title'] ?? 'Online Rishta in Pakistan | Serious Proposals | RaabtaNow' }}</title>
        <meta name="description" content="{{ $seo['description'] ?? 'Discover serious marriage proposals across Pakistan with RaabtaNow. Free registration, zero public photos, and mutual-consent family matchmaking.' }}">

        @if(isset($seo['is_indexable']) && $seo['is_indexable'])
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
        <link rel="canonical" href="{{ $seo['canonical'] ?? 'https://raabtanow.com/' }}">
        <link rel="alternate" type="text/plain" href="https://raabtanow.com/llms.txt" title="LLM Context">

        <!-- Open Graph / Facebook -->
        <meta property="og:type" content="{{ ($seo['schema_type'] ?? '') === 'article' ? 'article' : 'website' }}">
        <meta property="og:url" content="{{ $seo['canonical'] ?? 'https://raabtanow.com/' }}">
        <meta property="og:title" content="{{ $seo['title'] ?? 'Online Rishta in Pakistan | Serious Proposals | RaabtaNow' }}">
        <meta property="og:description" content="{{ $seo['description'] ?? 'Discover serious marriage proposals across Pakistan with RaabtaNow.' }}">
        <meta property="og:image" content="https://raabtanow.com/images/raabtanow/privacy-trust.jpg">
        <meta property="og:site_name" content="RaabtaNow">
        <meta property="og:locale" content="en_PK">

        <!-- Twitter / X Cards -->
        <meta name="twitter:card" content="summary_large_image">
        <meta name="twitter:url" content="{{ $seo['canonical'] ?? 'https://raabtanow.com/' }}">
        <meta name="twitter:title" content="{{ $seo['title'] ?? 'Online Rishta in Pakistan | Serious Proposals | RaabtaNow' }}">
        <meta name="twitter:description" content="{{ $seo['description'] ?? 'Discover serious marriage proposals across Pakistan with RaabtaNow.' }}">
        <meta name="twitter:image" content="https://raabtanow.com/images/raabtanow/privacy-trust.jpg">

        @if(!empty($seo['json_ld']))
        <!-- JSON-LD Structured Data (Valid JSON, properly encoded) -->
        <script type="application/ld+json">{!! json_encode($seo['json_ld'], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) !!}</script>
        @endif
        @else
        <!-- Strictly protect private matrimonial, authentication, and 404 pages from indexing -->
        <meta name="robots" content="noindex, nofollow, noarchive, nosnippet">
        @endif

        <!-- Favicon (Google Search & Multi-device compliant) -->
        <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png">
        <link rel="icon" type="image/png" sizes="96x96" href="/favicon-96x96.png">
        <link rel="icon" type="image/png" sizes="192x192" href="/favicon-192x192.png">
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
        <link rel="icon" type="image/svg+xml" href="/favicon.svg">
        <link rel="alternate icon" href="/favicon.ico">
        <meta name="theme-color" content="#161B26">

        <!-- Preconnect Google Fonts (Slimmed primary fonts + non-blocking Urdu font) -->
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
        <link href="https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;600;700&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
        <noscript><link href="https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;600;700&display=swap" rel="stylesheet"></noscript>

        <!-- Early Theme Initialization Script (Default Dark, Prevent Flash) -->
        <script>
            (function() {
                try {
                    var theme = localStorage.getItem('raabtanow_theme');
                    if (theme === 'light') {
                        document.documentElement.classList.add('light');
                        document.documentElement.classList.remove('dark');
                        document.documentElement.setAttribute('data-theme', 'light');
                    } else {
                        document.documentElement.classList.remove('light');
                        document.documentElement.classList.add('dark');
                        document.documentElement.setAttribute('data-theme', 'dark');
                    }
                } catch (e) {}
            })();
        </script>

        <!-- Vite Scripts & Styles -->
        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/main.jsx'])

        <!-- Meta Pixel Code -->
        <script>
        !function(f,b,e,v,n,t,s)
        {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
        n.callMethod.apply(n,arguments):n.queue.push(arguments)};
        if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
        n.queue=[];t=b.createElement(e);t.async=!0;
        t.src=v;s=b.getElementsByTagName(e)[0];
        s.parentNode.insertBefore(t,s)}(window, document,'script',
        'https://connect.facebook.net/en_US/fbevents.js');
        fbq('init', '1637396261320505');
        fbq('track', 'PageView');
        </script>
        <noscript><img height="1" width="1" style="display:none"
        src="https://www.facebook.com/tr?id=1637396261320505&ev=PageView&noscript=1"
        /></noscript>
        <!-- End Meta Pixel Code -->
    </head>
    <body class="bg-navy-900 text-slate-100 min-h-screen antialiased">
        <!-- Google Tag Manager (noscript) -->
        <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-5SW4B2Q7"
        height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
        <!-- End Google Tag Manager (noscript) -->

        @php
            $ssr = $seo['ssr'] ?? null;
            $ssrType = $ssr['type'] ?? null;
        @endphp

        <div id="app">
            @if(isset($seo['is_indexable']) && $seo['is_indexable'])
            <div style="max-width:1120px;margin:0 auto;padding:24px 16px;font-family:Inter,system-ui,-apple-system,sans-serif;line-height:1.6;">
                <header style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding-bottom:16px;border-bottom:1px solid rgba(148,163,184,0.2);">
                    <a href="/" style="font-size:20px;font-weight:800;color:#E11D74;text-decoration:none;">RaabtaNow</a>
                    <nav aria-label="Primary" style="display:flex;flex-wrap:wrap;gap:16px;font-size:14px;">
                        <a href="/search" style="color:inherit;text-decoration:none;">Browse Profiles</a>
                        <a href="/how-it-works" style="color:inherit;text-decoration:none;">How It Works</a>
                        <a href="/pricing" style="color:inherit;text-decoration:none;">Pricing</a>
                        <a href="/guides" style="color:inherit;text-decoration:none;">Marriage Guides</a>
                        <a href="/about" style="color:inherit;text-decoration:none;">About</a>
                        <a href="/contact" style="color:inherit;text-decoration:none;">Contact</a>
                        <a href="/register" style="color:#E11D74;font-weight:600;text-decoration:none;">Register Free</a>
                    </nav>
                </header>

                <main style="padding:32px 0;">
                    @if($ssrType === 'homepage')
                        <h1 style="font-size:32px;font-weight:800;line-height:1.2;margin:0 0 10px;">
                            {{ $ssr['h1'] }}
                        </h1>
                        @if(!empty($ssr['couplet']))
                        <p dir="rtl" style="font-size:15px;opacity:0.9;margin:0 0 12px;">"{{ $ssr['couplet'] }}"</p>
                        @endif
                        <p style="font-size:16px;opacity:0.88;max-width:740px;margin:0 0 24px;">
                            {{ $ssr['intro'] }}
                        </p>
                        <div style="display:flex;flex-wrap:wrap;gap:12px;margin-bottom:32px;">
                            <a href="/search" style="display:inline-block;padding:10px 18px;border-radius:10px;background:#E11D74;color:#ffffff;font-weight:700;text-decoration:none;">Search Rishta Profiles</a>
                            <a href="/register" style="display:inline-block;padding:10px 18px;border-radius:10px;border:1px solid rgba(148,163,184,0.4);color:inherit;font-weight:600;text-decoration:none;">Create Free Profile</a>
                        </div>

                        <section style="margin-bottom:28px;">
                            <h2 style="font-size:22px;font-weight:700;margin:0 0 10px;">How RaabtaNow Works</h2>
                            <ul style="padding-left:20px;margin:0;display:grid;gap:8px;">
                                <li><strong>1. Dignified Private Profile (Free):</strong> Register free and create your matrimonial biodata without exposing public photos or public phone numbers.</li>
                                <li><strong>2. Filter &amp; Shortlist (Free):</strong> Search Pakistani and Overseas Pakistani rishta profiles by city, age, sect, education, and profession.</li>
                                <li><strong>3. Two-Way Mutual Consent (Free):</strong> Send and receive formal rishta proposals with family involvement.</li>
                                <li><strong>4. SMS OTP Contact Unlock ({{ $ssr['unlock_fee_short'] ?? 'Rs. 1,000' }} Fee):</strong> Only after mutual acceptance, the sender pays {{ $ssr['unlock_fee_full'] ?? 'Rs. 1,000 PKR (introductory offer, regularly Rs. 2,500)' }} and both parties complete SMS OTP confirmation to unlock phone numbers.</li>
                            </ul>
                        </section>

                        @if(!empty($ssr['landing_pages']))
                        <section style="margin-bottom:28px;">
                            <h2 style="font-size:22px;font-weight:700;margin:0 0 12px;">Explore Online Rishta by City, Overseas Community &amp; Category</h2>
                            <div style="display:flex;flex-wrap:wrap;gap:10px;">
                                @foreach($ssr['landing_pages'] as $lp)
                                    <a href="/{{ $lp['slug'] }}" style="padding:6px 12px;border:1px solid rgba(148,163,184,0.3);border-radius:8px;color:inherit;text-decoration:none;font-size:14px;">{{ $lp['shortLabel'] }}</a>
                                @endforeach
                            </div>
                        </section>
                        @endif

                        @if(!empty($ssr['guides']))
                        <section style="margin-bottom:28px;">
                            <h2 style="font-size:22px;font-weight:700;margin:0 0 12px;">Pakistani Marriage Guides &amp; Rishta Advice</h2>
                            <ul style="padding-left:20px;margin:0;display:grid;gap:6px;">
                                @foreach($ssr['guides'] as $g)
                                    <li><a href="/guides/{{ $g['slug'] }}" style="color:inherit;">{{ $g['title'] }}</a></li>
                                @endforeach
                            </ul>
                        </section>
                        @endif

                        @if(!empty($ssr['faqs']))
                        <section style="margin-bottom:28px;">
                            <h2 style="font-size:22px;font-weight:700;margin:0 0 10px;">Frequently Asked Questions</h2>
                            <div style="display:grid;gap:12px;">
                                @foreach($ssr['faqs'] as $faq)
                                <div>
                                    <h3 style="font-size:16px;font-weight:700;margin:0 0 4px;">{{ $faq['q'] }}</h3>
                                    <p style="margin:0;opacity:0.85;">{{ $faq['a'] }}</p>
                                </div>
                                @endforeach
                            </div>
                        </section>
                        @endif

                    @elseif($ssrType === 'landing' && !empty($ssr['page']))
                        @php $lp = $ssr['page']; @endphp
                        <nav aria-label="Breadcrumb" style="font-size:13px;opacity:0.8;margin-bottom:12px;">
                            <a href="/" style="color:inherit;">Home</a> &rsaquo;
                            <a href="/search" style="color:inherit;">Browse Profiles</a> &rsaquo;
                            <span>{{ $lp['shortLabel'] }}</span>
                        </nav>
                        <h1 style="font-size:32px;font-weight:800;line-height:1.2;margin:0 0 10px;">{{ $lp['h1'] }}</h1>
                        @if(!empty($lp['urduSubtitle']))
                        <p dir="rtl" style="font-size:15px;opacity:0.9;margin:0 0 14px;">{{ $lp['urduSubtitle'] }}</p>
                        @endif
                        @foreach($lp['intro'] ?? [] as $para)
                        <p style="font-size:16px;opacity:0.88;max-width:780px;margin:0 0 14px;">{{ $para }}</p>
                        @endforeach

                        @if(!empty($lp['highlights']))
                        <section style="margin:24px 0;">
                            <h2 style="font-size:20px;font-weight:700;margin:0 0 8px;">Key Highlights</h2>
                            <ul style="padding-left:20px;margin:0;display:grid;gap:6px;">
                                @foreach($lp['highlights'] as $item)
                                <li>{{ $item }}</li>
                                @endforeach
                            </ul>
                        </section>
                        @endif

                        @if(!empty($ssr['profiles']))
                        <section style="margin:24px 0;">
                            <h2 style="font-size:20px;font-weight:700;margin:0 0 12px;">Active Matrimonial Profiles — {{ $lp['shortLabel'] }}</h2>
                            <ul style="padding-left:20px;margin:0;display:grid;gap:8px;">
                                @foreach($ssr['profiles'] as $p)
                                <li>
                                    <a href="/profiles/{{ $p['code'] }}" style="color:inherit;font-weight:600;">
                                        Candidate #{{ $p['code'] }} — {{ $p['age'] ? $p['age'].' yrs, ' : '' }}{{ $p['gender'] }}{{ $p['profession'] ? ', '.$p['profession'] : '' }}{{ $p['city'] ? ' in '.$p['city'] : '' }}
                                    </a>
                                    @if(!empty($p['education']) || !empty($p['sect']))
                                    <span> ({{ implode(' • ', array_filter([$p['education'] ?? null, $p['sect'] ?? null, $p['marital_status'] ?? null])) }})</span>
                                    @endif
                                </li>
                                @endforeach
                            </ul>
                        </section>
                        @endif

                        @if(!empty($lp['faqs']))
                        <section style="margin:24px 0;">
                            <h2 style="font-size:20px;font-weight:700;margin:0 0 10px;">Frequently Asked Questions — {{ $lp['shortLabel'] }}</h2>
                            @foreach($lp['faqs'] as $faq)
                            <div style="margin-bottom:12px;">
                                <h3 style="font-size:16px;font-weight:700;margin:0 0 4px;">{{ $faq['q'] }}</h3>
                                <p style="margin:0;opacity:0.85;">{{ $faq['a'] }}</p>
                            </div>
                            @endforeach
                        </section>
                        @endif

                        @if(!empty($ssr['related_pages']))
                        <section style="margin:24px 0;">
                            <h2 style="font-size:18px;font-weight:700;margin:0 0 10px;">Related Cities &amp; Categories</h2>
                            <div style="display:flex;flex-wrap:wrap;gap:10px;">
                                @foreach($ssr['related_pages'] as $rel)
                                    <a href="/{{ $rel['slug'] }}" style="padding:6px 12px;border:1px solid rgba(148,163,184,0.3);border-radius:8px;color:inherit;text-decoration:none;font-size:14px;">{{ $rel['shortLabel'] }}</a>
                                @endforeach
                            </div>
                        </section>
                        @endif

                        @if(!empty($ssr['related_guides']))
                        <section style="margin:24px 0;">
                            <h2 style="font-size:18px;font-weight:700;margin:0 0 10px;">Helpful Rishta Guides</h2>
                            <ul style="padding-left:20px;margin:0;display:grid;gap:6px;">
                                @foreach($ssr['related_guides'] as $rg)
                                    <li><a href="/guides/{{ $rg['slug'] }}" style="color:inherit;">{{ $rg['title'] }}</a></li>
                                @endforeach
                            </ul>
                        </section>
                        @endif

                    @elseif($ssrType === 'guide' && !empty($ssr['guide']))
                        @php $guide = $ssr['guide']; @endphp
                        <nav aria-label="Breadcrumb" style="font-size:13px;opacity:0.8;margin-bottom:12px;">
                            <a href="/" style="color:inherit;">Home</a> &rsaquo;
                            <a href="/guides" style="color:inherit;">Marriage Guides</a> &rsaquo;
                            <span>{{ $guide['title'] }}</span>
                        </nav>
                        <article>
                            <h1 style="font-size:30px;font-weight:800;line-height:1.25;margin:0 0 10px;">{{ $guide['title'] }}</h1>
                            @if(!empty($guide['urduTitle']))
                            <p dir="rtl" style="font-size:16px;opacity:0.9;margin:0 0 14px;">{{ $guide['urduTitle'] }}</p>
                            @endif
                            <p style="font-size:15px;opacity:0.88;margin:0 0 22px;">{{ $guide['excerpt'] }}</p>

                            @foreach($guide['sections'] ?? [] as $sec)
                            <section style="margin-bottom:22px;">
                                @if(!empty($sec['heading']))
                                <h2 style="font-size:21px;font-weight:700;margin:0 0 8px;">{{ $sec['heading'] }}</h2>
                                @endif
                                @if(!empty($sec['content']))
                                <p style="margin:0 0 10px;white-space:pre-line;opacity:0.9;">{!! \App\Services\SeoService::renderGuideRichHtml($sec['content']) !!}</p>
                                @endif
                                @if(!empty($sec['bullets']))
                                <ul style="padding-left:20px;margin:0 0 10px;display:grid;gap:6px;">
                                    @foreach($sec['bullets'] as $b)
                                    <li>{!! \App\Services\SeoService::renderGuideRichHtml($b) !!}</li>
                                    @endforeach
                                </ul>
                                @endif
                                @if(!empty($sec['numbered']))
                                <ol style="padding-left:20px;margin:0 0 10px;display:grid;gap:6px;">
                                    @foreach($sec['numbered'] as $n)
                                    <li>{!! \App\Services\SeoService::renderGuideRichHtml($n) !!}</li>
                                    @endforeach
                                </ol>
                                @endif
                                @if(!empty($sec['subsections']))
                                    @foreach($sec['subsections'] as $sub)
                                    <div style="margin:12px 0;">
                                        @if(!empty($sub['heading']))
                                        <h3 style="font-size:17px;font-weight:700;margin:0 0 6px;">{{ $sub['heading'] }}</h3>
                                        @endif
                                        @if(!empty($sub['content']))
                                        <p style="margin:0 0 8px;opacity:0.9;">{!! \App\Services\SeoService::renderGuideRichHtml($sub['content']) !!}</p>
                                        @endif
                                        @if(!empty($sub['bullets']))
                                        <ul style="padding-left:20px;margin:0 0 8px;display:grid;gap:4px;">
                                            @foreach($sub['bullets'] as $sb)
                                            <li>{!! \App\Services\SeoService::renderGuideRichHtml($sb) !!}</li>
                                            @endforeach
                                        </ul>
                                        @endif
                                        @if(!empty($sub['numbered']))
                                        <ol style="padding-left:20px;margin:0 0 8px;display:grid;gap:4px;">
                                            @foreach($sub['numbered'] as $sn)
                                            <li>{!! \App\Services\SeoService::renderGuideRichHtml($sn) !!}</li>
                                            @endforeach
                                        </ol>
                                        @endif
                                    </div>
                                    @endforeach
                                @endif
                                @if(!empty($sec['afterContent']))
                                <p style="margin:8px 0 0;opacity:0.9;">{!! \App\Services\SeoService::renderGuideRichHtml($sec['afterContent']) !!}</p>
                                @endif
                                @if(!empty($sec['tip']))
                                <p style="margin:8px 0 0;opacity:0.9;font-style:italic;">{!! \App\Services\SeoService::renderGuideRichHtml($sec['tip']) !!}</p>
                                @endif
                            </section>
                            @endforeach

                            @if(!empty($guide['quickLinks']))
                            <section style="margin:24px 0;padding:16px;border:1px solid rgba(225,29,116,0.3);border-radius:12px;">
                                <h2 style="font-size:18px;font-weight:700;margin:0 0 10px;">Explore Relevant Rishta Pages on RaabtaNow</h2>
                                <ul style="padding-left:20px;margin:0;display:grid;gap:6px;">
                                    @foreach($guide['quickLinks'] as $ql)
                                    <li><a href="{{ $ql['href'] }}" style="color:#E11D74;font-weight:600;">{{ $ql['label'] }}</a></li>
                                    @endforeach
                                </ul>
                            </section>
                            @endif
                        </article>

                        @if(!empty($ssr['related_guides']))
                        <section style="margin-top:28px;padding-top:16px;border-top:1px solid rgba(148,163,184,0.2);">
                            <h2 style="font-size:18px;font-weight:700;margin:0 0 8px;">More Pakistani Rishta Guides</h2>
                            <ul style="padding-left:20px;margin:0;display:grid;gap:6px;">
                                @foreach($ssr['related_guides'] as $rg)
                                <li><a href="/guides/{{ $rg['slug'] }}" style="color:inherit;">{{ $rg['title'] }}</a></li>
                                @endforeach
                            </ul>
                        </section>
                        @endif

                        @if(!empty($ssr['landing_pages']))
                        <section style="margin-top:20px;padding-top:16px;border-top:1px solid rgba(148,163,184,0.2);">
                            <h2 style="font-size:18px;font-weight:700;margin:0 0 10px;">Explore Online Rishta by City, Overseas &amp; Category</h2>
                            <div style="display:flex;flex-wrap:wrap;gap:10px;">
                                @foreach($ssr['landing_pages'] as $lp)
                                <a href="/{{ $lp['slug'] }}" style="padding:6px 12px;border:1px solid rgba(148,163,184,0.3);border-radius:8px;color:inherit;text-decoration:none;font-size:14px;">{{ $lp['shortLabel'] }}</a>
                                @endforeach
                            </div>
                        </section>
                        @endif

                    @elseif($ssrType === 'guides_hub')
                        <h1 style="font-size:32px;font-weight:800;line-height:1.2;margin:0 0 12px;">{{ $ssr['h1'] }}</h1>
                        <p style="font-size:16px;opacity:0.88;margin:0 0 24px;">{{ $seo['description'] }}</p>
                        <ul style="padding-left:20px;margin:0;display:grid;gap:14px;">
                            @foreach($ssr['guides'] ?? [] as $g)
                            <li>
                                <a href="/guides/{{ $g['slug'] }}" style="color:inherit;font-weight:700;font-size:17px;">{{ $g['title'] }}</a>
                                <p style="margin:4px 0 0;opacity:0.85;font-size:14px;">{{ $g['excerpt'] }}</p>
                            </li>
                            @endforeach
                        </ul>

                    @elseif($ssrType === 'profile' && !empty($ssr['profile']))
                        @php $p = $ssr['profile']; @endphp
                        <nav aria-label="Breadcrumb" style="font-size:13px;opacity:0.8;margin-bottom:12px;">
                            <a href="/" style="color:inherit;">Home</a> &rsaquo;
                            <a href="/search" style="color:inherit;">Search Profiles</a> &rsaquo;
                            <span>Candidate #{{ $p['code'] }}</span>
                        </nav>
                        <article>
                            <h1 style="font-size:28px;font-weight:800;margin:0 0 10px;">
                                Candidate #{{ $p['code'] }} — {{ $p['age'] ? $p['age'].' Yrs ' : '' }}{{ !empty($p['sect']) ? $p['sect'].' ' : '' }}{{ $p['gender'] }}{{ !empty($p['clean_city']) ? ' in '.$p['clean_city'] : '' }}
                            </h1>
                            @if(!empty($p['summary']))
                            <p style="font-size:15px;opacity:0.9;max-width:760px;margin:0 0 20px;">{{ $p['summary'] }}</p>
                            @endif

                            <section style="margin-bottom:22px;">
                                <h2 style="font-size:19px;font-weight:700;margin:0 0 10px;">Matrimonial Biodata Overview</h2>
                                <dl style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin:0;">
                                    @if(!empty($p['age']))<div><dt style="font-size:12px;opacity:0.7;">Age</dt><dd style="margin:0;font-weight:600;">{{ $p['age'] }} years</dd></div>@endif
                                    @if(!empty($p['gender']))<div><dt style="font-size:12px;opacity:0.7;">Gender</dt><dd style="margin:0;font-weight:600;">{{ $p['gender'] }}</dd></div>@endif
                                    @if(!empty($p['marital_status']))<div><dt style="font-size:12px;opacity:0.7;">Marital Status</dt><dd style="margin:0;font-weight:600;">{{ $p['marital_status'] }}</dd></div>@endif
                                    @if(!empty($p['height_formatted']))<div><dt style="font-size:12px;opacity:0.7;">Height</dt><dd style="margin:0;font-weight:600;">{{ $p['height_formatted'] }}</dd></div>@endif
                                    @if(!empty($p['clean_city']))<div><dt style="font-size:12px;opacity:0.7;">City</dt><dd style="margin:0;font-weight:600;">{{ $p['clean_city'] }}, Pakistan</dd></div>@endif
                                    @if(!empty($p['religion']))<div><dt style="font-size:12px;opacity:0.7;">Religion</dt><dd style="margin:0;font-weight:600;">{{ $p['religion'] }}{{ !empty($p['sect']) ? ' ('.$p['sect'].')' : '' }}</dd></div>@endif
                                    @if(!empty($p['clean_education']))<div><dt style="font-size:12px;opacity:0.7;">Education</dt><dd style="margin:0;font-weight:600;">{{ $p['clean_education'] }}</dd></div>@endif
                                    @if(!empty($p['clean_profession']))<div><dt style="font-size:12px;opacity:0.7;">Profession</dt><dd style="margin:0;font-weight:600;">{{ $p['clean_profession'] }}</dd></div>@endif
                                    @if(!empty($p['managed_by']))<div><dt style="font-size:12px;opacity:0.7;">Managed By</dt><dd style="margin:0;font-weight:600;">{{ $p['managed_by'] }}</dd></div>@endif
                                </dl>
                            </section>

                            @if(!empty($p['about']))
                            <section style="margin-bottom:22px;">
                                <h2 style="font-size:19px;font-weight:700;margin:0 0 8px;">About Candidate #{{ $p['code'] }}</h2>
                                <p style="margin:0;opacity:0.9;white-space:pre-line;">{{ $p['about'] }}</p>
                            </section>
                            @endif

                            @if(!empty($p['family_background']))
                            <section style="margin-bottom:22px;">
                                <h2 style="font-size:19px;font-weight:700;margin:0 0 8px;">Family Background</h2>
                                <p style="margin:0;opacity:0.9;white-space:pre-line;">{{ $p['family_background'] }}</p>
                            </section>
                            @endif

                            @if(!empty($p['preferences']))
                            <section style="margin-bottom:22px;">
                                <h2 style="font-size:19px;font-weight:700;margin:0 0 10px;">Partner Preferences</h2>
                                <dl style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin:0;">
                                    @foreach($p['preferences'] as $label => $val)
                                    <div><dt style="font-size:12px;opacity:0.7;">{{ $label }}</dt><dd style="margin:0;font-weight:600;">{{ $val }}</dd></div>
                                    @endforeach
                                </dl>
                            </section>
                            @endif

                            @if(!empty($p['similar_profiles']))
                            <section style="margin-bottom:22px;">
                                <h2 style="font-size:18px;font-weight:700;margin:0 0 8px;">Similar Active Profiles on RaabtaNow</h2>
                                <ul style="padding-left:20px;margin:0;display:grid;gap:6px;">
                                    @foreach($p['similar_profiles'] as $sp)
                                    <li>
                                        <a href="/profiles/{{ $sp['code'] }}" style="color:inherit;font-weight:600;">
                                            Candidate #{{ $sp['code'] }} — {{ $sp['age'] ? $sp['age'].' yrs, ' : '' }}{{ $sp['gender'] }}{{ !empty($sp['profession']) ? ', '.$sp['profession'] : '' }}{{ !empty($sp['city']) ? ' in '.$sp['city'] : '' }}
                                        </a>
                                    </li>
                                    @endforeach
                                </ul>
                            </section>
                            @endif

                            <p style="font-size:14px;opacity:0.85;">
                                Explore more proposals:
                                @if(!empty($p['city_slug']))
                                <a href="/{{ $p['city_slug'] }}" style="color:#E11D74;margin-right:12px;">Online Rishta in {{ $p['clean_city'] }}</a>
                                @endif
                                @if(!empty($p['profession_slug']))
                                <a href="/{{ $p['profession_slug'] }}" style="color:#E11D74;margin-right:12px;">{{ $p['clean_profession'] }} Rishta Pakistan</a>
                                @endif
                                @if(!empty($p['sect_slug']))
                                <a href="/{{ $p['sect_slug'] }}" style="color:#E11D74;margin-right:12px;">{{ $p['sect'] }} Rishta Pakistan</a>
                                @endif
                                <a href="/search" style="color:#E11D74;">All Pakistani Rishta Profiles</a>
                            </p>
                        </article>

                    @else
                        <h1 style="font-size:32px;font-weight:800;line-height:1.2;margin:0 0 12px;">
                            {{ $ssr['h1'] ?? ($seo['title'] ?? 'RaabtaNow') }}
                        </h1>
                        <p style="font-size:16px;opacity:0.88;max-width:740px;margin:0 0 24px;">
                            {{ $seo['description'] ?? '' }}
                        </p>
                        @if(!empty($ssr['summary']))
                        <ul style="padding-left:20px;margin:0 0 24px;display:grid;gap:8px;">
                            @foreach($ssr['summary'] as $line)
                            <li>{{ $line }}</li>
                            @endforeach
                        </ul>
                        @endif
                        @if(!empty($ssr['profiles']))
                        <section style="margin:20px 0;">
                            <h2 style="font-size:20px;font-weight:700;margin:0 0 10px;">Recent Active Matrimonial Profiles</h2>
                            <ul style="padding-left:20px;margin:0;display:grid;gap:8px;">
                                @foreach($ssr['profiles'] as $p)
                                <li>
                                    <a href="/profiles/{{ $p['code'] }}" style="color:inherit;font-weight:600;">
                                        Candidate #{{ $p['code'] }} — {{ $p['age'] ? $p['age'].' yrs, ' : '' }}{{ $p['gender'] }}{{ $p['profession'] ? ', '.$p['profession'] : '' }}{{ $p['city'] ? ' in '.$p['city'] : '' }}
                                    </a>
                                </li>
                                @endforeach
                            </ul>
                        </section>
                        @endif
                        @if(!empty($ssr['landing_pages']))
                        <section style="margin:20px 0;">
                            <h2 style="font-size:18px;font-weight:700;margin:0 0 10px;">Browse by City &amp; Category</h2>
                            <div style="display:flex;flex-wrap:wrap;gap:10px;">
                                @foreach($ssr['landing_pages'] as $lp)
                                    <a href="/{{ $lp['slug'] }}" style="padding:6px 12px;border:1px solid rgba(148,163,184,0.3);border-radius:8px;color:inherit;text-decoration:none;font-size:14px;">{{ $lp['shortLabel'] }}</a>
                                @endforeach
                            </div>
                        </section>
                        @endif
                    @endif
                </main>

                <footer style="padding-top:16px;border-top:1px solid rgba(148,163,184,0.2);font-size:13px;opacity:0.85;display:flex;flex-wrap:wrap;gap:14px;">
                    <a href="/rishta-in-karachi" style="color:inherit;">Karachi Rishta</a>
                    <a href="/rishta-in-lahore" style="color:inherit;">Lahore Rishta</a>
                    <a href="/rishta-in-islamabad" style="color:inherit;">Islamabad Rishta</a>
                    <a href="/overseas-pakistani-rishta" style="color:inherit;">Overseas Rishta</a>
                    <a href="/doctor-rishta-pakistan" style="color:inherit;">Doctor Rishta</a>
                    <a href="/second-marriage-rishta-pakistan" style="color:inherit;">Second Marriage</a>
                    <a href="/free-rishta-website-pakistan" style="color:inherit;">Free Rishta</a>
                    <a href="/guides" style="color:inherit;">Marriage Guides</a>
                    <a href="/privacy-policy" style="color:inherit;">Privacy Policy</a>
                    <a href="/terms" style="color:inherit;">Terms</a>
                    <a href="/refund-policy" style="color:inherit;">Refund Policy</a>
                    <a href="/child-safety" style="color:inherit;">Child Safety</a>
                </footer>
            </div>
            @else
            <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,sans-serif;font-size:14px;color:#94A3B8;">
                Loading RaabtaNow...
            </div>
            @endif
        </div>

        <!-- Deferred Tawk.to Live Chat Script (Loads on user interaction or after 5s so LCP is never blocked) -->
        <script type="text/javascript">
        var Tawk_API=Tawk_API||{}, Tawk_LoadStart=new Date();
        Tawk_API.onLoad = function(){
            if (typeof Tawk_API.hideWidget === 'function') {
                Tawk_API.hideWidget();
            }
        };
        Tawk_API.onChatMinimized = function(){
            if (typeof Tawk_API.hideWidget === 'function') {
                Tawk_API.hideWidget();
            }
        };
        (function(){
            var loaded = false;
            function loadTawk() {
                if (loaded || document.getElementById('tawk-script')) return;
                loaded = true;
                var s1 = document.createElement('script'), s0 = document.getElementsByTagName('script')[0];
                s1.id = 'tawk-script';
                s1.async = true;
                s1.src = 'https://embed.tawk.to/6ad7ca018e1f2934c918420a/1k5deq690';
                s1.charset = 'UTF-8';
                s1.setAttribute('crossorigin', '*');
                if (s0 && s0.parentNode) {
                    s0.parentNode.insertBefore(s1, s0);
                } else {
                    document.head.appendChild(s1);
                }
            }
            window.__loadRaabtaTawk = loadTawk;
            ['scroll', 'mousemove', 'touchstart', 'click', 'keydown'].forEach(function(evt){
                window.addEventListener(evt, loadTawk, { once: true, passive: true });
            });
            setTimeout(loadTawk, 5000);
        })();
        </script>
        <!-- End Deferred Tawk.to Script -->
    </body>
</html>
