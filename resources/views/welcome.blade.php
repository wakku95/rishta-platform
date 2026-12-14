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
                @if(!empty($seo['is_homepage']))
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
                    <h1 style="font-size:32px;font-weight:800;line-height:1.2;margin:0 0 12px;">
                        @if(!empty($seo['is_homepage']))
                            Online Rishta in Pakistan — Privacy-First Pakistani Matrimonial Platform
                        @else
                            {{ $seo['title'] ?? 'RaabtaNow — Privacy-First Pakistani Matrimonial' }}
                        @endif
                    </h1>
                    <p style="font-size:16px;opacity:0.88;max-width:720px;margin:0 0 24px;">
                        {{ $seo['description'] ?? 'Find compatible Pakistani rishtas online with complete privacy. Free registration, screened candidate biodata, and halal matrimonial matchmaking.' }}
                    </p>
                    <div style="display:flex;flex-wrap:wrap;gap:12px;margin-bottom:32px;">
                        <a href="/search" style="display:inline-block;padding:10px 18px;border-radius:10px;background:#E11D74;color:#ffffff;font-weight:700;text-decoration:none;">Search Rishta Profiles</a>
                        <a href="/register" style="display:inline-block;padding:10px 18px;border-radius:10px;border:1px solid rgba(148,163,184,0.4);color:inherit;font-weight:600;text-decoration:none;">Create Free Profile</a>
                    </div>
                    @if(!empty($seo['is_homepage']))
                    <section style="margin-bottom:28px;">
                        <h2 style="font-size:22px;font-weight:700;margin:0 0 10px;">How RaabtaNow Works</h2>
                        <ul style="padding-left:20px;margin:0;display:grid;gap:8px;">
                            <li><strong>1. Dignified Private Profile (Free):</strong> Register free and build your matrimonial biodata with zero public photos or public phone numbers.</li>
                            <li><strong>2. Filter &amp; Shortlist (Free):</strong> Search Pakistani and Overseas Pakistani rishta profiles by city, age, sect, education, and profession.</li>
                            <li><strong>3. Two-Way Mutual Consent (Free):</strong> Send and receive formal rishta proposals with family involvement.</li>
                            <li><strong>4. Verified SMS Unlock (Rs. 2,500 Fee):</strong> Only after mutual acceptance, the sender pays Rs. 2,500 PKR and both families complete SMS OTP verification to unlock contacts.</li>
                        </ul>
                    </section>
                    <section style="margin-bottom:28px;">
                        <h2 style="font-size:22px;font-weight:700;margin:0 0 10px;">Frequently Asked Questions</h2>
                        <div style="display:grid;gap:12px;">
                            <div>
                                <h3 style="font-size:16px;font-weight:700;margin:0 0 4px;">What is RaabtaNow and how does online rishta work in Pakistan?</h3>
                                <p style="margin:0;opacity:0.85;">RaabtaNow is a privacy-first Pakistani matrimonial platform for individuals and families seeking compatible marriage proposals (Nikah) across Karachi, Lahore, Islamabad, and overseas communities.</p>
                            </div>
                            <div>
                                <h3 style="font-size:16px;font-weight:700;margin:0 0 4px;">Is it free to register, search, and send rishta requests?</h3>
                                <p style="margin:0;opacity:0.85;">Yes. Registration, biodata creation, profile browsing, shortlisting, and sending or receiving rishta proposals are completely free with no monthly subscription.</p>
                            </div>
                            <div>
                                <h3 style="font-size:16px;font-weight:700;margin:0 0 4px;">When and how are contact details shared between families?</h3>
                                <p style="margin:0;opacity:0.85;">Contact details are never shared publicly. Only after both sides accept a proposal, the sender pays a one-time Rs. 2,500 PKR fee and both parties complete SMS OTP verification.</p>
                            </div>
                        </div>
                    </section>
                    @endif
                </main>
                <footer style="padding-top:16px;border-top:1px solid rgba(148,163,184,0.2);font-size:13px;opacity:0.8;display:flex;flex-wrap:wrap;gap:14px;">
                    <a href="/privacy-policy" style="color:inherit;">Privacy Policy</a>
                    <a href="/terms" style="color:inherit;">Terms &amp; Conditions</a>
                    <a href="/refund-policy" style="color:inherit;">Refund Policy</a>
                    <a href="/child-safety" style="color:inherit;">Child Safety</a>
                    <a href="/guides" style="color:inherit;">Rishta Guides</a>
                </footer>
            </div>
            @else
            <div style="min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,sans-serif;font-size:14px;color:#94A3B8;">
                Loading RaabtaNow...
            </div>
            @endif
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
