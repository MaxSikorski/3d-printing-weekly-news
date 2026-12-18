// config.js — the ONLY branding file for this site. Per-site: never copied to the sister site.
// Every engine file (index.html, week.html, script.js, presenter.js, styles.css) is identical across
// sites and reads its words, links and colors from here. Edit this, never the engine.
window.SITE_CONFIG = {
    siteName: "3D Printing Meetup",
    weeklyName: "3D Printing Weekly",
    pageTitles: {
        index: "3D Printing Meetup — Weekly Presentations",
        week: "3D Printing Meetup — Presentation"
    },
    metaDescription: {
        index: "Weekly 3D printing news and discussion topics for our meetup group.",
        week: "Weekly 3D printing presentation."
    },
    heroTitleHtml: "3D Printing<br>Weekly",
    heroSubtitle: "News, tools, and discussion topics curated for our weekly meetup.",
    deckSubtitle: "Weekly 3D printing news and discussion",
    favicons: [
        { rel: "icon", type: "image/png", sizes: "32x32", href: "favicon-32.png" },
        { rel: "icon", type: "image/png", sizes: "192x192", href: "favicon-192.png" },
        { rel: "apple-touch-icon", sizes: "180x180", href: "apple-touch-icon.png" }
    ],
    navLinks: [
        { label: "2026 Recap", href: "recap-2026.html" },
        { label: "Recommendations", href: "recommendations.html" },
        { label: "Secret Santa", href: "secret-santa.html" }
    ],
    extraScripts: ["recommendations.js"],
    hostName: "Max Sikorski",
    contactEmail: ["3dmax.ow6p08", "bumpmail.io"],
    mail: {
        workWithSubject: "3D Printing Weekly — Work With You (print farm / R&D / CAD)",
        workWithBody: "Hi Max,\n\nI'd like to talk about working together — print farm / R&D / manufacturing / CAD classes.\n\n",
        topicSubject: "3D Printing Weekly — interested in: {topic}",
        topicBody: "Hi Max,\n\nI was going through this week's 3D Printing Weekly and I'm interested in \"{topic}\".\n\n",
        generalSubject: "3D Printing Weekly — getting in touch",
        generalBody: "Hi Max,\n\nI came across 3D Printing Weekly and wanted to get in touch.\n\n"
    },
    connect: {
        blurbHtml: "3D Printing Weekly — print farm · R&amp;D &amp; manufacturing · CAD classes. Subscribe, say hi, or reach out about a project.",
        links: [
            { label: "YouTube", href: "https://www.youtube.com/@maxwellsikorski4926" },
            { label: "Meetup", href: "https://www.meetup.com/3d-printing-club/" },
            { label: "GitHub", href: "https://github.com/MaxSikorski" },
            { label: "Discord", href: "https://discord.gg/pnFyeAZJsk" },
            { label: "Buzz", href: "https://buzz.xyz/" },
            { label: "Schedule a Chat", href: "https://cal.com/maxsikorski" },
            { label: "ARC Today", href: "https://arctoday.substack.com/subscribe" }
        ],
        workWithLabel: "Work With Us",
        qrHref: "https://www.youtube.com/@maxwellsikorski4926"
    },
    // Newsletter (2026-11-05): ARC Today on Substack (ARC = Additive and Robotics Club), Grok Bot posts it daily.
    // Same shape as the Bitcoin site's The Daily Relay block; only the Connect pill above uses the URL today.
    newsletter: {
        title: "ARC Today",
        pitch: "3D printing, robotics and AI news every day. From the Additive and Robotics Club.",
        signupUrl: "https://arctoday.substack.com/subscribe"
    },
    footer: {
        tagline: "3D print farm · R&amp;D &amp; manufacturing · CAD classes",
        links: [
            { label: "Recommendations", href: "recommendations.html" },
            { label: "YouTube", href: "https://www.youtube.com/@maxwellsikorski4926" },
            { label: "Meetup", href: "https://www.meetup.com/3d-printing-club/" },
            { label: "GitHub", href: "https://github.com/MaxSikorski" }
        ],
        workWithLabel: "Work With Us"
    },
    // Likes: LIVE on Nostr (2026-09-17). A like = a kind-7 reaction to this site's
    // per-topic anchor events on Max's Buzz relay; the site key publishes anchors via
    // ../tools/likes_admin.py. Relay URL is interim (custom domain planned) — this is
    // the ONLY place it lives. Demo the mock UI any time with ?likesDemo=1.
    // Telemetry: anonymous view/share counters to Max's private collector
    // (buzz-admin on Railway — admin-dashboard-plan §3a). Counters only, no identifiers.
    telemetry: {
        url: "https://buzz-admin-production.up.railway.app/beacon",
        site: "3dpw"
    },
    likes: {
        adapter: "nostr",
        relay: "wss://buzz-production-7d9e.up.railway.app",
        sitePubkey: "0daf0fbd4c54dbeccb22e21feffbb8faeb1db0c8f72077135aa33e57cacde4ac",
        tagPrefix: "3dpw"
    },
    accents: {},
    halo: [],
    liveAccent: "#f7931a",
    archive: { openMonths: 0 }   // every month collapsed by default (Max, 2026-09-23)
};

// Seasonal dressing (Max, 2026-10-08: full colour is the sanctioned exception to monochrome). Homepage only;
// Each script decides by date whether it's its season and does nothing otherwise:
//   `seasonal-leaves.js` Sep 22 – Nov 20 (?leaves forces it) · `holiday-snow.js` Nov 21 – Jan 6 (?snow forces it; snowmen, lights, Santa).
// Loaded from here so the engine files stay byte-identical with the sister site.
(function () {
    if (!/(^|\/)(index\.html)?$/.test(location.pathname)) return;
    window.SEASONAL_SNOW_HOME = true;
    ['seasonal-leaves.js', 'holiday-snow.js'].forEach(function (src) {
        var s = document.createElement('script'); s.src = src; s.defer = true;
        document.head.appendChild(s);
    });
})();
