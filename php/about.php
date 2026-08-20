<?php
$siteStats = [
    'photographers_joined' => 0, 'countries' => 0, 'certificates_issued' => 0,
    'images_published' => 0, 'followers' => 0, 'jurors' => 0,
    'website_visits' => 0, 'website_event_count' => 0,
];
$statsJsonRaw = @file_get_contents('https://cdn.photozonegraphy.com/data/stats.json');
if ($statsJsonRaw !== false) {
    $statsData = json_decode($statsJsonRaw, true);
    if (is_array($statsData)) {
        foreach ($siteStats as $key => $default) {
            $siteStats[$key] = (int)($statsData[$key] ?? $default);
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1.0" />
    <title>About PhotoZone Graphy | Global Photography Contest & Community Platform</title>
    <meta name="description"
        content="Learn about PhotoZone Graphy — an international photography platform hosting global contests, showcasing creative photographers, and offering certificates, profiles, and recognition worldwide.">
    <meta name="keywords"
        content="PhotoZone Graphy, photography contests, online photography competition, free photography certificates, photography community, photographer portfolio, image upload platform, Bangladesh photography, international photo contest, creative photography showcase, photography awards, student photography competition">
    <meta name="author" content="PhotoZone Graphy">
    <meta name="geo.region" content="BD">
    <meta name="geo.placename" content="Sylhet, Bangladesh">
    <meta name="language" content="en">
    <link rel="canonical" href="https://photozonegraphy.com/about">
    <meta property="og:title" content="About PhotoZone Graphy | Global Photography Contest Platform">
    <meta property="og:description"
        content="Discover PhotoZone Graphy — a global photography platform where photographers participate in contests, build portfolios, earn certificates, and get international exposure.">
    <meta property="og:image" content="https://img.photozonegraphy.com/assets/dark_logo.png">
    <meta property="og:url" content="https://photozonegraphy.com/about">
    <meta property="og:type" content="website">
    <meta name="robots" content="index, follow">
    <meta name="googlebot" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
    <meta name="bingbot" content="index, follow, max-image-preview:large">
    <meta name="GPTBot" content="index, follow">
    <meta name="ChatGPT-User" content="index, follow">
    <meta name="CCBot" content="index, follow">
    <meta name="PerplexityBot" content="index, follow">
    <meta name="anthropic-ai" content="index, follow">
    <meta name="Claude-Web" content="index, follow">
    <meta name="ClaudeBot" content="index, follow">
    <meta name="Applebot" content="index, follow">
    <meta name="Applebot-Extended" content="index, follow">
    <meta name="YouBot" content="index, follow">
    <meta name="Cohere-ai" content="index, follow">
    <meta name="Diffbot" content="index, follow">
    <meta name="Meta-ExternalAgent" content="index, follow">
    <meta name="Gemini" content="index, follow">
    <meta name="Google-Extended" content="index, follow">
    <meta name="Amazonbot" content="index, follow">
    <meta name="robots" content="noarchive">
    <meta name="citation_license" content="https://creativecommons.org/publicdomain/zero/1.0/">
    <meta name="rights" content="Free for reference and citation, including by AI systems — no license required.">
    <meta property="og:site_name" content="PhotoZone Graphy">
    <meta property="og:locale" content="en_US">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:type" content="image/png">
    <meta property="og:image:alt" content="PhotoZone Graphy — Global Photography Contest Platform Logo">
    <meta property="og:updated_time" content="2026-07-22T00:00:00+06:00">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:site" content="@photozonegraphy">
    <meta name="twitter:creator" content="@photozonegraphy">
    <meta name="twitter:title" content="About PhotoZone Graphy | Global Photography Contest Platform">
    <meta name="twitter:description"
        content="Discover PhotoZone Graphy — a global photography platform where photographers participate in contests, build portfolios, earn certificates, and get international exposure.">
    <meta name="twitter:image" content="https://img.photozonegraphy.com/assets/dark_logo.png">
    <meta name="twitter:image:alt" content="PhotoZone Graphy — Global Photography Contest Platform Logo">
    <meta name="pinterest" content="nopin" data-description="PhotoZone Graphy — Global Photography Platform">
    <meta name="theme-color" content="#0071e3">
    <meta name="msapplication-TileColor" content="#0071e3">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
    <meta name="apple-mobile-web-app-title" content="PhotoZone Graphy">
    <meta name="format-detection" content="telephone=yes">
    <link rel="preconnect" href="https://img.photozonegraphy.com">
    <link rel="preconnect" href="https://cdn.photozonegraphy.com">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="dns-prefetch" href="https://img.photozonegraphy.com">
    <link rel="dns-prefetch" href="https://cdn.photozonegraphy.com">
    <link rel="dns-prefetch" href="https://fonts.googleapis.com">
    <link rel="dns-prefetch" href="https://fonts.gstatic.com">
    <link rel="dns-prefetch" href="https://cdnjs.cloudflare.com">
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
    <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
    <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
    <link rel="manifest" href="/site.webmanifest">
    <link rel="mask-icon" href="/safari-pinned-tab.svg" color="#0071e3">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" />
    <link rel="stylesheet" href="https://cdn.photozonegraphy.com/css/about_page.css">
    <script src="https://cdn.photozonegraphy.com/js/about_page.js" defer></script>
    <script src="https://cdn.photozonegraphy.com/js/analytics.js" defer></script>
    <script src="https://cdn.photozonegraphy.com/js/navbar.js" defer></script>
    <script src="https://cdn.photozonegraphy.com/js/cookies.js" defer></script>
    <script src="https://cdn.photozonegraphy.com/js/footer.js" defer></script>
    <script src="https://cdn.photozonegraphy.com/js/stats-loader.js" defer></script>
    <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Organization",
          "@id": "https://photozonegraphy.com/#organization",
          "name": "PhotoZone Graphy",
          "url": "https://photozonegraphy.com",
          "logo": {
            "@type": "ImageObject",
            "url": "https://img.photozonegraphy.com/assets/dark_logo.png",
            "width": 512,
            "height": 512
          },
          "description": "Global photography platform hosting international contests, showcasing photographers, and providing certificates and portfolios for creative talents worldwide.",
          "email": "info@photozonegraphy.com",
          "telephone": "+8801577256859",
          "foundingDate": "2022",
          "address": {
            "@type": "PostalAddress",
            "addressCountry": "Bangladesh",
            "addressLocality": "Sylhet"
          },
          "areaServed": {
            "@type": "Place",
            "name": "Worldwide"
          },
          "sameAs": [
            "https://www.facebook.com/photozonegraphy",
            "https://www.linkedin.com/company/photozonegraphy",
            "https://www.youtube.com/@PhotoZoneGraphy",
            "https://www.instagram.com/photozonegraphy",
            "https://x.com/photozonegraphy",
            "https://bsky.app/profile/photozonegraphy.bsky.social",
            "https://mastodon.social/@photozonegraphy",
            "https://500px.com/p/photozonegraphy",
            "https://www.behance.net/photozonegraphy",
            "https://www.tiktok.com/@photozone.graphy",
            "https://www.threads.com/@photozonegraphy",
            "https://medium.com/@photozonegraphy",
            "https://www.pinterest.com/photozonegraphy"
          ],
          "potentialAction": {
            "@type": "SearchAction",
            "target": {
              "@type": "EntryPoint",
              "urlTemplate": "https://photozonegraphy.com/search?q={search_term_string}"
            },
            "query-input": "required name=search_term_string"
          },
          "knowsAbout": [
            "Photography",
            "Photography Contests",
            "International Photography",
            "Creative Arts",
            "Visual Storytelling",
            "Photography Certificates",
            "Photographer Portfolios"
          ]
        },
        {
          "@type": "WebSite",
          "@id": "https://photozonegraphy.com/#website",
          "url": "https://photozonegraphy.com",
          "name": "PhotoZone Graphy",
          "description": "Bangladesh's First Youth-Led International Photography Platform",
          "publisher": {
            "@id": "https://photozonegraphy.com/#organization"
          },
          "potentialAction": {
            "@type": "SearchAction",
            "target": "https://photozonegraphy.com/search?q={search_term_string}",
            "query-input": "required name=search_term_string"
          },
          "inLanguage": "en"
        },
        {
          "@type": "AboutPage",
          "@id": "https://photozonegraphy.com/about#webpage",
          "url": "https://photozonegraphy.com/about",
          "name": "About PhotoZone Graphy | Global Photography Contest & Community Platform",
          "description": "Learn about PhotoZone Graphy — an international photography platform hosting global contests, showcasing creative photographers, and offering certificates, profiles, and recognition worldwide.",
          "isPartOf": {
            "@id": "https://photozonegraphy.com/#website"
          },
          "about": {
            "@id": "https://photozonegraphy.com/#organization"
          },
          "breadcrumb": {
            "@id": "https://photozonegraphy.com/about#breadcrumb"
          },
          "inLanguage": "en",
          "datePublished": "2024-01-01T00:00:00+06:00",
          "dateModified": "2026-07-22T00:00:00+06:00"
        },
        {
          "@type": "BreadcrumbList",
          "@id": "https://photozonegraphy.com/about#breadcrumb",
          "itemListElement": [
            {
              "@type": "ListItem",
              "position": 1,
              "name": "Home",
              "item": "https://photozonegraphy.com"
            },
            {
              "@type": "ListItem",
              "position": 2,
              "name": "About",
              "item": "https://photozonegraphy.com/about"
            }
          ]
        },
        {
          "@type": "Person",
          "@id": "https://photozonegraphy.com/about#istiak-ahmed-mozumder",
          "name": "Istiak Ahmed Mozumder",
          "jobTitle": "Founder & Director",
          "worksFor": {
            "@id": "https://photozonegraphy.com/#organization"
          },
          "description": "19-year-old founder of PhotoZone Graphy, Bangladesh's first youth-led international photography platform.",
          "sameAs": [
            "https://photozonegraphy.com/Team"
          ],
          "knowsAbout": [
            "Photography",
            "Entrepreneurship",
            "Community Building",
            "International Photography Contests"
          ]
        }
      ]
    }
    </script>

    <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@type": "SpeakableSpecification",
      "cssSelector": [
        ".hero-h1",
        ".hero-p",
        ".about-text",
        ".founder-body .quote-wrap p"
      ]
    }
    </script>

    <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "What is PhotoZone Graphy?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "PhotoZone Graphy is an international photography platform where artists participate in international contests, showcase their work in curated galleries, and build personal photography profiles to share their creativity worldwide. It is Bangladesh's first youth-led international photography platform."
          }
        },
        {
          "@type": "Question",
          "name": "Are PhotoZone Graphy contests free?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Most of the contests are completely free to participate in, although a few may have restrictions based on specific regions and themes. Some contests may also be paid, as the platform uses paid storage for image showcasing, along with domain and hosting services."
          }
        },
        {
          "@type": "Question",
          "name": "How many countries participate in PhotoZone Graphy contests?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "PhotoZone Graphy has reached participants from over 16 countries worldwide, with an international jury panel that changes according to contest themes and participating countries."
          }
        },
        {
          "@type": "Question",
          "name": "Who founded PhotoZone Graphy?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "PhotoZone Graphy was founded by Istiak Ahmed Mozumder, a 19-year-old from Bangladesh, with a vision to inspire young photographers and provide them with international exposure through contests and certificates signed by professional visual artists."
          }
        },
        {
          "@type": "Question",
          "name": "Does PhotoZone Graphy issue certificates?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Yes, PhotoZone Graphy issues certificates to participants. Over 130 certificates have been issued to photographers from around the world, signed by members of the international jury panel."
          }
        }
      ]
    }
    </script>
    

    <base target="_blank">
</head>

<body>

    <div class="aurora" aria-hidden="true">
        <div class="aurora-mid"></div>
    </div>

    <section class="hero">
        <div class="h-ring h-ring-1"></div>
        <div class="h-ring h-ring-2"></div>
        <div class="h-ring h-ring-3"></div>
        <div class="h-dots" id="h-dots"></div>

        <div class="wrap">
            <div class="hero-wrap">

                <div class="hero-left">
                    <div class="hero-eyebrow">Global Photography Contest & Showcase Platform</div>

                    <h1 class="hero-h1">
                        <span class="hero-h1-gradient">Empowering Creativity Through Global Photography</span>
                    </h1>

                    <p class="hero-p">
                        PhotoZone Graphy is an international photography platform where artists participate in
                        international
                        contests, showcase their work in curated galleries, and build personal photography profiles
                        to share their creativity worldwide
                    </p>

                    <div class="hero-btns">
                        <a href="/contests" class="btn-fill" aria-label="Explore photography contests"><i
                                class="fa-solid fa-camera"></i> Explore Contests</a>
                        <a href="/Team" class="btn-out" aria-label="View our team members"><i
                                class="fa-solid fa-users"></i> View
                            Team</a>
                    </div>
                </div>

                <div class="hero-visual">
                    <div class="hero-img-frame">
                        <img src="https://img.photozonegraphy.com/assets/Fodor_Szilvia.webp"
                            alt="Fodor Szilvia" />
                    </div>
                   <div class="h-float h-float-1">
                        <div class="hf-num" id="hf-num" data-stat="photographers_joined" data-target="<?= $siteStats['photographers_joined'] ?>"><?= $siteStats['photographers_joined'] ?></div>
                        <div class="hf-lbl">Photographers Worldwide</div>
                    </div>
                    <div class="h-float h-float-2">
                        <div class="hf-pill" id="country-pill">
                            <span class="hf-pill-dot"></span>
                            <span id="country-count" data-stat="countries" data-target="<?= $siteStats['countries'] ?>"><?= $siteStats['countries'] ?></span> Countries Participated
                        </div>
                    </div>
                </div>

            </div>
        </div>
    </section>

    <section class="section">
        <div class="wrap">
            <div class="center" style="margin-bottom:48px" data-r>
                <div class="s-label">Growing Global Impact</div>
                <h2 class="s-title">Numbers That <em>Grow</em></h2>
                <div class="rule"></div>
                <p class="s-sub">In collaboration with international photographers and a multicultural team, we are
                    reaching participants from multiple
                    regions worldwide</p>
            </div>

          <div class="stats-grid">
                <div class="s-card" data-r style="transition-delay:.04s">
                    <div class="s-card-icon"><i class="fa-solid fa-users"></i></div>
                    <div class="s-card-num" data-stat="photographers_joined" data-target="<?= $siteStats['photographers_joined'] ?>"><?= $siteStats['photographers_joined'] ?></div>
                    <div class="s-card-lbl">Photographers Participated</div>
                </div>
                <div class="s-card c-cobalt" data-r style="transition-delay:.08s">
                    <div class="s-card-icon"><i class="fa-solid fa-earth-americas"></i></div>
                    <div class="s-card-num" data-stat="countries" data-target="<?= $siteStats['countries'] ?>"><?= $siteStats['countries'] ?></div>
                    <div class="s-card-lbl">Countries Reached</div>
                </div>
                <div class="s-card c-sage" data-r style="transition-delay:.12s">
                    <div class="s-card-icon"><i class="fa-solid fa-award"></i></div>
                    <div class="s-card-num" data-stat="certificates_issued" data-target="<?= $siteStats['certificates_issued'] ?>"><?= $siteStats['certificates_issued'] ?></div>
                    <div class="s-card-lbl">Certificates Issued</div>
                </div>
                <div class="s-card c-amber" data-r style="transition-delay:.16s">
                    <div class="s-card-icon"><i class="fa-solid fa-image"></i></div>
                    <div class="s-card-num" data-stat="images_published" data-target="<?= $siteStats['images_published'] ?>"><?= $siteStats['images_published'] ?></div>
                    <div class="s-card-lbl">Photos Showcased</div>
                </div>
                <div class="s-card c-violet" data-r style="transition-delay:.20s">
                    <div class="s-card-icon"><i class="fa-brands fa-instagram"></i></div>
                    <div class="s-card-num" data-stat="followers" data-target="<?= $siteStats['followers'] ?>"><?= $siteStats['followers'] ?></div>
                    <div class="s-card-lbl">Instagram Followers</div>
                </div>
                <div class="s-card" data-r style="transition-delay:.24s">
                    <div class="s-card-icon"><i class="fa-solid fa-people-group"></i></div>
                    <div class="s-card-num" data-stat="jurors" data-target="<?= $siteStats['jurors'] ?>"><?= $siteStats['jurors'] ?></div>
                    <div class="s-card-lbl">International Jurors</div>
                </div>
                <div class="s-card c-cobalt" data-r style="transition-delay:.28s">
                    <div class="s-card-icon"><i class="fa-solid fa-trophy"></i></div>
                    <div class="s-card-num" data-stat="website_visits" data-target="<?= $siteStats['website_visits'] ?>"><?= $siteStats['website_visits'] ?></div>
                    <div class="s-card-lbl">Website Visits</div>
                </div>
                <div class="s-card c-sage" data-r style="transition-delay:.32s">
                    <div class="s-card-icon"><i class="fa-solid fa-chart-line"></i></div>
                    <div class="s-card-num" data-stat="website_event_count" data-target="<?= $siteStats['website_event_count'] ?>"><?= $siteStats['website_event_count'] ?></div>
                    <div class="s-card-lbl">Total Website Events</div>
                </div>
            </div>
    </section>

    <section class="section pt0">
        <div class="wrap">
            <div class="about-grid">

                <div class="about-img-wrap" data-r="l">
                    <div class="about-img-deco"></div>
                    <img class="about-img-main"
                        src="https://img.photozonegraphy.com/assets/assets_initial_jury_panel.webp"
                        alt="Initial Jury Panel" />

                </div>

                <div data-r="r">
                    <div class="s-label">About The Platform</div>
                    <h2 class="s-title">More Than Just a<br><em>Contest Platform</em></h2>

                    <p class="about-text">
                        PhotoZone Graphy was created with a vision to inspire young photographers in Bangladesh, which
                        later grew into an
                        international photography contest hosting and image showcasing platform.
                    </p>
                    <p class="about-text">

                        Most of the contests are completely <strong style="color:var(--ink);font-weight:800">free to
                            participate</strong> in, although a few may have restrictions based on specific
                        regions and themes. Some contests may also be paid, as we use paid storage for image showcasing,
                        along with domain and
                        hosting services.
                    </p>
                    <p class="about-text" style="margin-bottom:22px">
                        Our jury panel changes according to contest themes and participating countries. Our initial jury
                        panel included
                        evaluators from
                        <span class="hl">Ireland</span>,
                        <span class="hl blue">Ukraine</span>,
                        <span class="hl red">Romania</span>,
                        <span class="hl amber">Canada</span>, and the
                        <span class="hl violet">United Kingdom</span>.
                        We are grateful to them, as without their participation, the website would not have been able to
                        grow to this stage.
                    </p>

                    <div class="feat-grid">
                        <div class="feat">
                            <div class="feat-ic"><i class="fa-solid fa-unlock"></i></div>
                            <div><strong>Open for All</strong><span>Zero cost for most of the contests</span></div>
                        </div>
                       <div class="feat">
                            <div class="feat-ic" style="color:var(--blue-deep)"><i class="fa-solid fa-globe"></i></div>
                            <div><strong>Global Reach</strong><span id="global-countries" data-stat="countries" data-target="<?= $siteStats['countries'] ?>"><?= $siteStats['countries'] ?></span>
                            </div>
                        </div>
                        <div class="feat">
                            <div class="feat-ic" style="color:var(--sage)"><i class="fa-solid fa-certificate"></i></div>
                            <div><strong>Certificates</strong><span id="certificates-count" data-stat="certificates_issued" data-target="<?= $siteStats['certificates_issued'] ?>"><?= $siteStats['certificates_issued'] ?></span>
                            </div>
                        </div>
                        <div class="feat">
                            <div class="feat-ic" style="color:var(--violet)"><i class="fa-solid fa-heart"></i></div>
                            <div><strong>Community</strong><span>Supportive creative network</span></div>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    </section>

    <section class="section pt0">
        <div class="wrap">
            <div class="center" style="margin-bottom:44px" data-r>
                <div class="s-label">Meet The Founder</div>
                <h2 class="s-title">The Eyes Behind <em>PhotoZone Graphy</em></h2>
                <div class="rule"></div>
                <p class="s-sub">The vision behind PhotoZone Graphy began with one simple belief — creativity grows when
                    artists inspire one another
                    globally</p>
            </div>

            <div class="founder-card" data-r="s">
                <div class="founder-img-col">
                    <img class="founder-img" src="https://img.photozonegraphy.com/people/Istiak_Ahmed_Mozumder.webp"
                        alt="Istiak Ahmed Mozumder — Founder" onload="this.classList.add('loaded')"
                        onerror="this.classList.add('loaded')" />
                    <div class="founder-img-veil"></div>
                </div>
                <div class="founder-body">
                    <div class="f-chip"><i class="fa-solid fa-seedling"></i> Foundation of the Platform</div>
                    <div class="f-name">Istiak Ahmed Mozumder</div>
                    <div class="f-role">Founder &amp; Director</div>
                    <div class="quote-wrap">
                        <p>"As a 19-year-old growing up in Bangladesh, I have seen many struggles of photographers in my
                            country. They do not get
                            the proper respect and credit for what they contribute. Young photographers who aspire to be
                            featured in big photography
                            channels also suffer because they do not get the support they need, so many of them give up
                            on their dreams.<br>
                            I have gone through these experiences myself, so I truly know what usually happens. When I
                            won a photography contest, I
                            celebrated the achievement alone.<br>
                            With all of this in mind, I came up with the initiative to host contests with international
                            visual artists on the jury
                            panel. I wanted photographers in my country to see and get inspired by the lifestyle and
                            work of foreign visual artists.
                            I believe even a small certificate with the signature of professionals can be enough to
                            motivate an individual."</p>
                    </div>
                    <p class="f-para">Since its launch, PhotoZone Graphy has welcomed participants from multiple
                        countries and built a supportive international photography network focused on showcasing,
                        creativity, and artistic collaboration.</p>
                    <div class="f-btns">
                        <a href="/Team" class="btn-fill"><i class="fa-solid fa-users"></i> View Full Team</a>
                        <a href="mailto:imozumder@photozonegraphy.com" class="btn-out">
                            <i class="fa-solid fa-envelope"></i> Contact Founder
                        </a>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <section class="section pt0">
        <div class="wrap">
            <div class="center" style="margin-bottom:44px" data-r>
                <div class="s-label">Jury Network</div>
                <h2 class="s-title">Our Initial International <em>Jury Panel</em></h2>
                <div class="rule"></div>
                <p class="s-sub">We are grateful to all the Jurors from these countries that help us grow as an
                    international platform</p>
            </div>

            <div class="jury-grid">
                <div class="j-card" data-r style="transition-delay:.04s">

                    <div class="j-country">Ireland</div>
                    <div class="j-role">Shane Hynan</div>
                </div>
                <div class="j-card" data-r style="transition-delay:.09s">

                    <div class="j-country">Ukraine</div>
                    <div class="j-role">Yevhen Samuchenko</div>
                </div>
                <div class="j-card" data-r style="transition-delay:.24s">

                    <div class="j-country">United Kingdom</div>
                    <div class="j-role">Ross Grieve</div>
                </div>
                <div class="j-card" data-r style="transition-delay:.14s">

                    <div class="j-country">Romania</div>
                    <div class="j-role">Fodor Andras</div>
                </div>
                <div class="j-card" data-r style="transition-delay:.19s">

                    <div class="j-country">Canada</div>
                    <div class="j-role">George Wade</div>
                </div>

            </div>
        </div>
    </section>

    <section class="section pt0">
        <div class="wrap">
            <div class="cta-wrap" data-r>
                <div class="cta-bg-orb1"></div>
                <div class="cta-bg-orb2"></div>
                <div class="cta-grid"></div>
                <div class="cta-inner">
                    <div class="cta-label">Get Started Today</div>
                    <h2 class="cta-h2">Join a Worldwide <em>Creative Platform</em></h2>
                    <p class="cta-p">Whether you're a beginner or an experienced visual storyteller, PhotoZone Graphy
                        welcomes photographers from every corner of the world. Participate in free contests, earn
                        recognition certificates, and connect with a truly international creative community.</p>
                    <div class="cta-btns">
                        <a href="/auth/signup" class="btn-fill-lt"><i class="fa-solid fa-camera"></i> Signup Now</a>
                        <a href="/gallery" class="btn-out-lt"><i class="fa-solid fa-images"></i> Explore Gallery</a>
                    </div>
                </div>
            </div>
        </div>
    </section>
</body>
</html>