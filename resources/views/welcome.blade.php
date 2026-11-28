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

        <title>{{ $seo['title'] ?? 'RaabtaNow — Privacy-First Pakistani Matrimonial' }}</title>
        <meta name="description" content="{{ $seo['description'] ?? 'RaabtaNow is a privacy-first Pakistani matrimonial platform to discover compatible rishtas online with complete family respect.' }}">

        @if(isset($seo['is_indexable']) && $seo['is_indexable'])
        <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
        <link rel="canonical" href="{{ $seo['canonical'] ?? 'https://raabtanow.com' }}">
        <link rel="alternate" type="text/plain" href="https://raabtanow.com/llms.txt" title="LLM Context">

        <!-- Open Graph / Facebook -->
        <meta property="og:type" content="website">
        <meta property="og:url" content="{{ $seo['canonical'] ?? 'https://raabtanow.com' }}">
        <meta property="og:title" content="{{ $seo['title'] ?? 'RaabtaNow — Privacy-First Pakistani Matrimonial' }}">
        <meta property="og:description" content="{{ $seo['description'] ?? 'A privacy-first, culturally respectful Pakistani matrimonial discovery platform.' }}">
        <meta property="og:image" content="https://raabtanow.com/images/raabtanow/privacy-trust.jpg">
        <meta property="og:site_name" content="RaabtaNow">
        <meta property="og:locale" content="en_PK">

        <!-- Twitter / X Cards -->
        <meta name="twitter:card" content="summary_large_image">
        <meta name="twitter:url" content="{{ $seo['canonical'] ?? 'https://raabtanow.com' }}">
        <meta name="twitter:title" content="{{ $seo['title'] ?? 'RaabtaNow — Privacy-First Pakistani Matrimonial' }}">
        <meta name="twitter:description" content="{{ $seo['description'] ?? 'A privacy-first, culturally respectful Pakistani matrimonial discovery platform.' }}">
        <meta name="twitter:image" content="https://raabtanow.com/images/raabtanow/privacy-trust.jpg">

        <!-- JSON-LD Structured Data: Organization & WebSite -->
        <script type="application/ld+json">
        {
            "&#64;context": "https://schema.org",
            "&#64;graph": [
                {
                    "&#64;type": "Organization",
                    "&#64;id": "https://raabtanow.com/#organization",
                    "name": "RaabtaNow",
                    "url": "https://raabtanow.com",
                    "description": "Privacy-first Pakistani matrimonial and online rishta platform offering verified biodata, mutual proposal consent, and matchmaker agent assistance.",
                    "logo": {
                        "&#64;type": "ImageObject",
                        "url": "https://raabtanow.com/favicon-192x192.png"
                    },
                    "knowsAbout": [
                        "Pakistani Matrimonial",
                        "Online Rishta in Pakistan",
                        "Halal Matchmaking",
                        "Muslim Matrimonial Service",
                        "Nikah Proposals",
                        "Overseas Pakistani Rishta",
                        "Verified Family Matchmaking"
                    ],
                    "contactPoint": {
                        "&#64;type": "ContactPoint",
                        "telephone": "+92-323-9225450",
                        "contactType": "customer service",
                        "areaServed": ["PK", "AE", "SA", "GB", "US", "CA"],
                        "availableLanguage": ["en", "ur"]
                    },
                    "address": {
                        "&#64;type": "PostalAddress",
                        "streetAddress": "Sector 48-C, Korangi",
                        "addressLocality": "Karachi",
                        "addressRegion": "Sindh",
                        "addressCountry": "PK"
                    },
                    "sameAs": [
                        "https://www.facebook.com/p/Raabta-Now-61594211561148/",
                        "https://www.instagram.com/raabtanow/"
                    ]
                },
                {
                    "&#64;type": "WebSite",
                    "&#64;id": "https://raabtanow.com/#website",
                    "url": "https://raabtanow.com",
                    "name": "RaabtaNow",
                    "publisher": {
                        "&#64;id": "https://raabtanow.com/#organization"
                    },
                    "inLanguage": "en-PK"
                }
                @if(isset($seo['schema_type']) && $seo['schema_type'] === 'website')
                ,
                {
                    "&#64;type": "FAQPage",
                    "&#64;id": "https://raabtanow.com/#faq",
                    "mainEntity": [
                        {
                            "&#64;type": "Question",
                            "name": "What is RaabtaNow and how does online rishta work in Pakistan?",
                            "acceptedAnswer": {
                                "&#64;type": "Answer",
                                "text": "RaabtaNow is a privacy-first Pakistani matrimonial platform created to help individuals and families discover compatible marriage proposals (Nikah). Unlike dating apps, RaabtaNow requires verified email registrations, keeps all photographs and personal contact information completely hidden from the public, and only reveals contact numbers when both sides mutually accept a proposal and verify via SMS OTP."
                            }
                        },
                        {
                            "&#64;type": "Question",
                            "name": "Is it free to register, search, and send rishta requests?",
                            "acceptedAnswer": {
                                "&#64;type": "Answer",
                                "text": "Yes. It is 100% free to register an account, build your matrimonial biodata, search candidates with demographic filters, shortlist profiles, and send or receive rishta proposal requests. There are no monthly recurring subscriptions."
                            }
                        },
                        {
                            "&#64;type": "Question",
                            "name": "How does RaabtaNow protect candidate privacy?",
                            "acceptedAnswer": {
                                "&#64;type": "Answer",
                                "text": "Privacy is our founding pillar. No public profile photos are ever shown, preventing photo misuse or scraping. Phone numbers, home addresses, and email addresses remain strictly confidential. Other users only see relevant compatibility details such as age, religion, sect, education, profession, city, and personal values."
                            }
                        },
                        {
                            "&#64;type": "Question",
                            "name": "How does private photo viewing work and what is the fee?",
                            "acceptedAnswer": {
                                "&#64;type": "Answer",
                                "text": "Photographs are completely hidden from the public to protect family privacy and modesty. When both candidates mutually agree to exchange photos, the viewing party pays a nominal fee of Rs. 300 PKR only after admin quality review and approval. All approved photos are protected by an irreversible dynamic watermark with the viewer's identity and hold-to-view screenshot prevention."
                            }
                        },
                        {
                            "&#64;type": "Question",
                            "name": "When and how are contact details shared between families?",
                            "acceptedAnswer": {
                                "&#64;type": "Answer",
                                "text": "Contact information is never shared automatically. First, candidate A sends a formal proposal request. If candidate B reviews the biodata and explicitly accepts, candidate A pays a one-time fee of Rs. 2,500 PKR. Both parties then complete SMS OTP verification on their active mobile numbers. Once verified, mutual phone numbers, names, and emails are unlocked on screen."
                            }
                        },
                        {
                            "&#64;type": "Question",
                            "name": "Can I inquire directly or get matchmaker agent assistance on a candidate profile?",
                            "acceptedAnswer": {
                                "&#64;type": "Answer",
                                "text": "Yes. Users can submit direct inquiries via the 'Inquire via Agent' (ایجنٹ رابطہ) option on candidate profiles. You can share your family details, contact number, and specific questions, and our dedicated matchmaking agent coordinates directly between both parties on WhatsApp to facilitate a respectful introduction."
                            }
                        },
                        {
                            "&#64;type": "Question",
                            "name": "Is RaabtaNow available for Overseas Pakistanis?",
                            "acceptedAnswer": {
                                "&#64;type": "Answer",
                                "text": "Yes. RaabtaNow serves overseas Pakistani families living in the UAE (Dubai, Abu Dhabi), Saudi Arabia, the United Kingdom, the United States, Canada, Australia, and Europe seeking compatible halal rishtas in Pakistan or abroad."
                            }
                        },
                        {
                            "&#64;type": "Question",
                            "name": "Is RaabtaNow suitable for families and parents searching for their children?",
                            "acceptedAnswer": {
                                "&#64;type": "Answer",
                                "text": "Absolutely. RaabtaNow was specifically engineered to respect Pakistani family traditions. Profiles can be registered and managed directly by candidates, parents, elder siblings, or guardians who desire a dignified, respectful, and halal search process."
                            }
                        }
                    ]
                }
                @endif
                @if(isset($seo['schema_type']) && in_array($seo['schema_type'], ['article', 'guide']))
                ,
                {
                    "&#64;type": "Article",
                    "&#64;id": "{{ $seo['canonical'] }}#article",
                    "headline": "{{ addslashes($seo['title']) }}",
                    "description": "{{ addslashes($seo['description']) }}",
                    "mainEntityOfPage": "{{ $seo['canonical'] }}",
                    "publisher": {
                        "&#64;id": "https://raabtanow.com/#organization"
                    },
                    "inLanguage": "en-PK"
                }
                @endif
                @if(isset($seo['schema_type']) && in_array($seo['schema_type'], ['profile', 'listing']))
                ,
                {
                    "&#64;type": "ProfilePage",
                    "&#64;id": "{{ $seo['canonical'] }}#webpage",
                    "url": "{{ $seo['canonical'] }}",
                    "name": "{{ addslashes($seo['title']) }}",
                    "description": "{{ addslashes($seo['description']) }}",
                    "isPartOf": {
                        "&#64;id": "https://raabtanow.com/#website"
                    }
                }
                @endif
            ]
        }
        </script>
        @else
        <!-- Strictly protect private matrimonial and authentication pages from indexing -->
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

        <!-- Preconnect Google Fonts for Inter, Playfair and Urdu -->
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=Playfair+Display:ital,wght@0,500;0,600;0,700;0,800;1,600&family=Inter:wght@300;400;500;600;700&family=Noto+Nastaliq+Urdu:wght@400;600;700&family=Noto+Sans+Arabic:wght@400;600;700&display=swap" rel="stylesheet">

        <!-- Early Theme Initialization Script (Prevent Flash) -->
        <script>
            (function() {
                try {
                    var theme = localStorage.getItem('raabtanow_theme');
                    var systemPrefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
                    var isLight = theme === 'light' || (!theme && systemPrefersLight);
                    if (isLight) {
                        document.documentElement.classList.add('light');
                        document.documentElement.setAttribute('data-theme', 'light');
                    } else {
                        document.documentElement.classList.remove('light');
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
        <div id="app">
            <div id="rn-preloader" style="position:fixed;inset:0;background:#161B26;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:99999;font-family:system-ui,-apple-system,sans-serif;">
                <style>
                    html.light #rn-preloader {
                        background: #EAEFF5 !important;
                    }
                    html.light .rn-preloader-title {
                        color: #0F172A !important;
                    }
                    html.light .rn-progress-track {
                        background: rgba(0, 0, 0, 0.08) !important;
                    }
                    @keyframes rn-pulse {
                        0%, 100% { transform: scale(1); opacity: 1; filter: drop-shadow(0 0 16px rgba(225,29,116,0.45)); }
                        50% { transform: scale(1.08); opacity: 0.85; filter: drop-shadow(0 0 26px rgba(139,92,246,0.65)); }
                    }
                    @keyframes rn-shimmer {
                        0% { transform: translateX(-100%); }
                        100% { transform: translateX(100%); }
                    }
                    .rn-logo-glow {
                        animation: rn-pulse 1.8s ease-in-out infinite;
                    }
                    .rn-progress-track {
                        width: 140px;
                        height: 3px;
                        background: rgba(255,255,255,0.1);
                        border-radius: 9999px;
                        overflow: hidden;
                        margin-top: 20px;
                        position: relative;
                    }
                    .rn-progress-bar {
                        position: absolute;
                        top: 0;
                        left: 0;
                        right: 0;
                        bottom: 0;
                        background: linear-gradient(90deg, #E11D74, #8B5CF6);
                        border-radius: 9999px;
                        animation: rn-shimmer 1.5s ease-in-out infinite;
                    }
                </style>
                <div class="rn-logo-glow" style="width:58px;height:58px;border-radius:18px;background:linear-gradient(135deg, #E11D74, #8B5CF6);display:flex;align-items:center;justify-content:center;box-shadow:0 8px 24px rgba(225,29,116,0.3);border:1px solid rgba(255,255,255,0.25);">
                    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M19.414 14.414C21 12.828 22 11.5 22 9.5a5.5 5.5 0 0 0-9.591-3.676.6.6 0 0 1-.818.001A5.5 5.5 0 0 0 2 9.5c0 2.3 1.5 4 3 5.5l5.535 5.362a2 2 0 0 0 2.879.052 2.12 2.12 0 0 0-.004-3 2.124 2.124 0 1 0 3-3 2.124 2.124 0 0 0 3.004 0 2 2 0 0 0 0-2.828l-1.881-1.882a2.41 2.41 0 0 0-3.409 0l-1.71 1.71a2 2 0 0 1-2.828 0 2 2 0 0 1 0-2.828l2.823-2.762"/>
                    </svg>
                </div>
                <h1 class="rn-preloader-title" style="margin-top:16px;margin-bottom:0;color:#ffffff;font-size:17px;font-weight:700;letter-spacing:-0.02em;line-height:1.2;text-align:center;">
                    {{ $seo['title'] ?? 'RaabtaNow — Privacy-First Pakistani Matrimonial & Online Rishta' }}
                </h1>
                <p style="margin-top:4px;margin-bottom:0;color:#94A3B8;font-size:11px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;text-align:center;">
                    Privacy-First Halal Matchmaking
                </p>
                <div class="rn-progress-track">
                    <div class="rn-progress-bar"></div>
                </div>
            </div>
        </div>

        <!--Start of Tawk.to Script-->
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
        var s1=document.createElement("script"),s0=document.getElementsByTagName("script")[0];
        s1.id='tawk-script';
        s1.async=true;
        s1.src='https://embed.tawk.to/6ad7ca018e1f2934c918420a/1k5deq690';
        s1.charset='UTF-8';
        s1.setAttribute('crossorigin','*');
        s0.parentNode.insertBefore(s1,s0);
        })();
        </script>
        <!--End of Tawk.to Script-->
    </body>
</html>
