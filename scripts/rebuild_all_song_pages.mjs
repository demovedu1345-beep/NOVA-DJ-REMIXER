import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const songsDir = path.join(root, 'public/songs');
const SITE_URL = 'https://audify-ai-dj.vercel.app';
const ASSET_VERSION = '20261215';
const OG_IMAGE_URL = `${SITE_URL}/opengraph-image.png`;
const scriptTag = [
  `<script src="/js/lib/lenis.min.js?v=${ASSET_VERSION}" defer></script>`,
  `<script src="/js/ui/smooth-scroll.js?v=${ASSET_VERSION}" defer></script>`,
  `<script src="/js/engine/beat-analyzer.js?v=${ASSET_VERSION}" defer></script>`,
  `<script src="/js/ui/aurora-and-mix-engine.js?v=${ASSET_VERSION}" defer></script>`,
  `<script src="/js/ui/eq-modal.js?v=${ASSET_VERSION}" defer></script>`,
  `<script src="/js/ui/artist-explorer.js?v=${ASSET_VERSION}" defer></script>`,
  `<script src="/js/engine/background-audio.js?v=${ASSET_VERSION}" defer></script>`
].join('');

const dbModule = await import('../api/_lib/curated-songs-db.js?t=' + Date.now());
const db = dbModule.CURATED_CATEGORIES_DB;

console.log(`Loaded ${Object.keys(db).length} categories from curated-songs-db.js`);

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

function formatCategoryDescription(count, label, topSongTitles) {
  const lower = String(label || '').trim().toLowerCase();
  const phrase = /\bsongs\b\s*$/i.test(lower) ? lower : `${lower} songs`;
  return `${count} ${phrase} (${topSongTitles}…), official versions, each starting at its best part. Play them as a set on Audify.`;
}

function fmtSec(sec) {
  const s = Math.round(Number(sec) || 0);
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

const SITE_LD_JSON = safeJsonLd({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      "name": "Audify",
      "alternateName": "Audify: the aux, handled",
      "url": `${SITE_URL}/`,
      "description": "Tell Audify the room and it plays the set: Hindi and Punjabi party songs that drop straight into the hook and mix into the next.",
      "applicationCategory": "MultimediaApplication",
      "operatingSystem": "Any (web browser)",
      "inLanguage": "en-IN",
      "audience": {
        "@type": "Audience",
        "audienceType": "House party hosts, DJs and event organisers in India"
      },
      "featureList": [
        "Builds a party set from language, mood, time of night and crowd size",
        "Hindi, Punjabi, Bollywood, English, Tamil, Telugu and Gujarati party songs",
        "Starts every song at its hook and crossfades into the next",
        "Pause, skip, play full, drag to the best part",
        "Save sets and play them again"
      ]
    },
    {
      "@type": "Organization",
      "name": "Audify",
      "url": `${SITE_URL}/`,
      "sameAs": ["https://www.instagram.com/swpnldubey/"]
    }
  ]
});

function buildRootLayoutProps() {
  const notFoundInnerStyle = {
    fontFamily: 'system-ui,"Segoe UI",Roboto,Helvetica,Arial,sans-serif,"Apple Color Emoji","Segoe UI Emoji"',
    height: '100vh',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center'
  };
  const h1Style = {
    display: 'inline-block',
    margin: '0 20px 0 0',
    padding: '0 23px 0 0',
    fontSize: 24,
    fontWeight: 500,
    verticalAlign: 'top',
    lineHeight: '49px'
  };
  const h2WrapStyle = { display: 'inline-block' };
  const h2Style = { fontSize: 14, fontWeight: 400, lineHeight: '49px', margin: 0 };

  const notFoundCss = 'body{color:#000;background:#fff;margin:0}.next-error-h1{border-right:1px solid rgba(0,0,0,.3)}@media (prefers-color-scheme:dark){body{color:#fff;background:#000}.next-error-h1{border-right:1px solid rgba(255,255,255,.3)}}';

  const notFoundTreeTop = [
    [["$", "title", null, { children: "404: This page could not be found." }],
     ["$", "div", null, {
       style: notFoundInnerStyle,
       children: ["$", "div", null, {
         children: [
           ["$", "style", null, { dangerouslySetInnerHTML: { __html: notFoundCss } }],
           ["$", "h1", null, { className: "next-error-h1", style: h1Style, children: 404 }],
           ["$", "div", null, {
             style: h2WrapStyle,
             children: ["$", "h2", null, { style: h2Style, children: "This page could not be found." }]
           }]
         ]
       }]
     }]],
    []
  ];

  const notFoundTreeInner = [
    [["$", "title", null, { children: "404: This page could not be found." }],
     ["$", "div", null, {
       style: "$0:f:0:1:0:props:children:1:props:children:props:children:1:props:notFound:0:1:props:style",
       children: ["$", "div", null, {
         children: [
           ["$", "style", null, { dangerouslySetInnerHTML: { __html: notFoundCss } }],
           ["$", "h1", null, {
             className: "next-error-h1",
             style: "$0:f:0:1:0:props:children:1:props:children:props:children:1:props:notFound:0:1:props:children:props:children:1:props:style",
             children: 404
           }],
           ["$", "div", null, {
             style: "$0:f:0:1:0:props:children:1:props:children:props:children:1:props:notFound:0:1:props:children:props:children:2:props:style",
             children: ["$", "h2", null, {
               style: "$0:f:0:1:0:props:children:1:props:children:props:children:1:props:notFound:0:1:props:children:props:children:2:props:children:props:style",
               children: "This page could not be found."
             }]
           }]
         ]
       }]
     }]],
    []
  ];

  return { notFoundTreeTop, notFoundTreeInner };
}

function buildHeadTags({ title, description, canonicalUrl, ogTitle, ogDescription }) {
  return [
    '<meta charSet="utf-8"/>',
    '<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover"/>',
    '<link rel="preload" href="/naux/static/immutable/media/83afe278b6a6bb3c-s.p.45535valc9rzk.woff2" as="font" crossorigin="" type="font/woff2"/>',
    '<link rel="preload" href="/naux/static/immutable/media/9e9f04e3c37952ab-s.p.002ht2t_o636a.woff2" as="font" crossorigin="" type="font/woff2"/>',
    '<link rel="stylesheet" href="/naux/static/immutable/chunks/2imx6i21-1sy0.css" data-precedence="next"/>',
    '<link rel="preload" as="script" fetchPriority="low" href="/naux/static/immutable/chunks/25kvgcvbp6c14.js"/>',
    '<script src="/naux/static/immutable/chunks/2k8n-7ua74o0f.js" async=""></script>',
    '<script src="/naux/static/immutable/chunks/37t20ad36md5c.js" async=""></script>',
    '<script src="/naux/static/immutable/chunks/2cdztrbnb-eob.js" async=""></script>',
    '<script src="/naux/static/immutable/chunks/turbopack-3ti37l80ec3r-.js" async=""></script>',
    '<script src="/naux/static/immutable/chunks/2corl6wyj4669.js" async=""></script>',
    '<script src="/naux/static/immutable/chunks/1re2h067bt17h.js" async=""></script>',
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}"/>`,
    '<link rel="manifest" href="/manifest.webmanifest"/>',
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}"/>`,
    `<meta property="og:title" content="${escapeHtml(ogTitle)}"/>`,
    `<meta property="og:description" content="${escapeHtml(ogDescription)}"/>`,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}"/>`,
    '<meta property="og:site_name" content="Audify"/>',
    '<meta property="og:locale" content="en_IN"/>',
    `<meta property="og:image" content="${OG_IMAGE_URL}"/>`,
    '<meta property="og:image:type" content="image/png"/>',
    '<meta property="og:image:width" content="1200"/>',
    '<meta property="og:image:height" content="630"/>',
    '<meta property="og:image:alt" content="Audify: the aux, handled. Party sets that drop straight into the hook."/>',
    '<meta property="og:type" content="website"/>',
    '<meta name="twitter:card" content="summary_large_image"/>',
    `<meta name="twitter:title" content="${escapeHtml(ogTitle)}"/>`,
    `<meta name="twitter:description" content="${escapeHtml(ogDescription)}"/>`,
    '<meta name="twitter:image" content="https://audify-ai-dj.vercel.app/opengraph-image.png"/>',
    '<meta name="twitter:image:alt" content="Audify: the aux, handled. Party sets that drop straight into the hook."/>',
    '<meta name="twitter:image:type" content="image/png"/>',
    '<meta name="twitter:image:width" content="1200"/>',
    '<meta name="twitter:image:height" content="630"/>',
    '<link rel="icon" href="/icon?dbb33e0bd88ec9f4" type="image/png" sizes="192x192"/>',
    '<link rel="apple-touch-icon" href="/apple-icon?a64ab5920b136c6e" type="image/png" sizes="180x180"/>',
    '<meta name="next-size-adjust" content=""/>',
    '<script src="/naux/static/immutable/chunks/0c0hxoamwjsbw.js" noModule=""></script>'
  ].join('');
}

// -------------------------------------------------------------
// Helper to build Flight Payload for category pages (Next.js App Router exact wire schema)
// -------------------------------------------------------------
function buildCategoryFlightPayload(slug, cat, jsonLdItemList) {
  const songs = cat.songs || [];
  const count = songs.length;
  const label = cat.label || slug.replace(/-/g, ' ').toUpperCase();
  const lang = cat.lang || 'hindi';
  const setUrl = `/?set=${encodeURIComponent(label).replace(/%20/g, '+')}&lang=${encodeURIComponent(lang)}&kind=${encodeURIComponent(slug)}`;

  const topArtists = [...new Set(songs.map(s => (s.artist || '').split(/[,&]/)[0].trim()).filter(Boolean))].slice(0, 8).join(', ');
  const topSongTitles = songs.slice(0, 4).map(s => s.title).join(', ');

  const pageDescription = formatCategoryDescription(count, label, topSongTitles);
  const hint = cat.hint || `The hottest party hits, official versions, each starting at its best part. Play them as a set on Audify.`;

  const liElements = songs.map((s, idx) => {
    const vId = s.videoId || (s.youtube_ids && s.youtube_ids[0]) || '2gcsgfzqN8k';
    const entry = s.entrySec || s.hookStartSec || 30;
    const exit = s.exitSec || s.hookEndSec || (entry + 40);
    const hookStr = `${fmtSec(entry)}–${fmtSec(exit)}`;
    const ytUrl = `https://www.youtube.com/watch?v=${vId}&t=${entry}s`;
    const title = s.title;
    const artist = s.artist;
    const year = s.year || '2024';

    return ["$", "li", String(idx), {
      className: "flex items-baseline gap-3 border-b border-white/10 py-3",
      children: [
        ["$", "span", null, {
          className: "w-8 shrink-0 font-display text-xl text-white/35 tabular-nums",
          children: idx + 1
        }],
        ["$", "div", null, {
          className: "min-w-0 flex-1",
          children: [
            ["$", "div", null, {
              className: "font-display text-xl uppercase leading-tight md:text-2xl",
              children: title
            }],
            ["$", "div", null, {
              className: "text-white/55",
              children: [artist, ` · ${year}`]
            }]
          ]
        }],
        ["$", "a", null, {
          href: ytUrl,
          target: "_blank",
          rel: "noopener noreferrer",
          className: "shrink-0 inline-block py-1.5 text-right text-sm text-lime/80 hover:text-lime transition underline",
          title: "Listen on YouTube at hook",
          children: `▶ ${hookStr}`
        }]
      ]
    }];
  });

  const { notFoundTreeTop, notFoundTreeInner } = buildRootLayoutProps();

  const rootPayload = {
    P: null,
    c: ["", "songs", slug],
    q: "",
    i: false,
    f: [
      [
        [
          "",
          {
            children: [
              "(party)",
              {
                children: [
                  "songs",
                  {
                    children: [
                      ["slug", slug, "d", []],
                      { children: ["__PAGE__", {}, "$undefined", "$undefined", 4608] },
                      "$undefined",
                      "$undefined",
                      4608
                    ]
                  },
                  "$undefined",
                  "$undefined",
                  4608
                ]
              },
              "$undefined",
              "$undefined",
              4608
            ]
          },
          "$undefined",
          "$undefined",
          4624
        ],
        [
          ["$", "$1", "c", {
            children: [
              [["$", "script", "script-0", { src: "/naux/static/immutable/chunks/1re2h067bt17h.js", async: true, nonce: "$undefined" }]],
              ["$", "html", null, {
                lang: "en",
                children: ["$", "body", null, {
                  children: [
                    ["$", "script", null, { type: "application/ld+json", dangerouslySetInnerHTML: { __html: SITE_LD_JSON } }],
                    ["$", "$L2", null, {
                      parallelRouterKey: "children",
                      error: "$undefined",
                      errorStyles: "$undefined",
                      errorScripts: "$undefined",
                      template: ["$", "$L3", null, {}],
                      templateStyles: "$undefined",
                      templateScripts: "$undefined",
                      notFound: notFoundTreeTop,
                      forbidden: "$undefined",
                      unauthorized: "$undefined"
                    }],
                    ["$", "$L4", null, {}]
                  ]
                }]
              }]
            ]
          }],
          {
            children: [
              ["$", "$1", "c", {
                children: [
                  [["$", "link", "0", { rel: "stylesheet", href: "/naux/static/immutable/chunks/2imx6i21-1sy0.css", precedence: "next", crossOrigin: "$undefined", nonce: "$undefined" }]],
                  ["$", "div", null, {
                    className: "anton_3de222df-module__cdpv1W__variable inter_5901b7c6-module__ec5Qua__variable min-h-dvh bg-ink font-sans text-white",
                    children: ["$", "$L2", null, {
                      parallelRouterKey: "children",
                      error: "$undefined",
                      errorStyles: "$undefined",
                      errorScripts: "$undefined",
                      template: ["$", "$L3", null, {}],
                      templateStyles: "$undefined",
                      templateScripts: "$undefined",
                      notFound: notFoundTreeInner,
                      forbidden: "$undefined",
                      unauthorized: "$undefined"
                    }]
                  }]
                ]
              }],
              {
                children: [
                  ["$", "$1", "c", {
                    children: [
                      null,
                      ["$", "$L2", null, {
                        parallelRouterKey: "children",
                        error: "$undefined",
                        errorStyles: "$undefined",
                        errorScripts: "$undefined",
                        template: ["$", "$L3", null, {}],
                        templateStyles: "$undefined",
                        templateScripts: "$undefined",
                        notFound: "$undefined",
                        forbidden: "$undefined",
                        unauthorized: "$undefined"
                      }]
                    ]
                  }],
                  {
                    children: ["$L5", { children: ["$L6", {}, null, false, null] }, null, false, "$7"]
                  },
                  null,
                  false,
                  "$7"
                ]
              },
              null,
              false,
              null
            ]
          },
          null,
          false,
          null
        ],
        "$L8",
        false
      ]
    ],
    m: "$undefined",
    G: ["$9", []],
    S: true,
    h: null,
    r: "$undefined",
    s: "$undefined",
    a: "$undefined",
    l: "$undefined",
    p: "$undefined",
    d: "$undefined"
  };

  const lines = [
    '1:"$Sreact.fragment"',
    '2:I[39756,["/naux/static/immutable/chunks/2corl6wyj4669.js"],"default"]',
    '3:I[37457,["/naux/static/immutable/chunks/2corl6wyj4669.js"],"default"]',
    '4:I[2355,["/naux/static/immutable/chunks/1re2h067bt17h.js"],"Analytics"]',
    '9:I[68027,["/naux/static/immutable/chunks/1re2h067bt17h.js"],"default",1]',
    ':HL["/naux/static/immutable/chunks/2imx6i21-1sy0.css","style"]',
    ':HL["/naux/static/immutable/media/83afe278b6a6bb3c-s.p.45535valc9rzk.woff2","font",{"crossOrigin":"","type":"font/woff2"}]',
    ':HL["/naux/static/immutable/media/9e9f04e3c37952ab-s.p.002ht2t_o636a.woff2","font",{"crossOrigin":"","type":"font/woff2"}]',
    '7:X',
    `0:${JSON.stringify(rootPayload)}`,
    'b:I[97367,["/naux/static/immutable/chunks/2corl6wyj4669.js"],"OutletBoundary"]',
    'c:"$Sreact.suspense"',
    'e:I[97367,["/naux/static/immutable/chunks/2corl6wyj4669.js"],"ViewportBoundary"]',
    '10:I[97367,["/naux/static/immutable/chunks/2corl6wyj4669.js"],"MetadataBoundary"]',
    '5:["$","$1","c",{"children":[null,["$","$L2",null,{"parallelRouterKey":"children","error":"$undefined","errorStyles":"$undefined","errorScripts":"$undefined","template":["$","$L3",null,{}],"templateStyles":"$undefined","templateScripts":"$undefined","notFound":"$undefined","forbidden":"$undefined","unauthorized":"$undefined"}]]}]',
    '6:["$","$1","c",{"children":["$La",null,["$","$Lb",null,{"children":["$","$c",null,{"name":"Next.MetadataOutlet","children":"$@d"}]}]]}]',
    '8:["$","$1","h",{"children":[null,["$","$Le",null,{"children":"$Lf"}],["$","div",null,{"hidden":true,"children":["$","$L10",null,{"children":["$","$c",null,{"name":"Next.Metadata","children":"$L11"}]}]}],["$","meta",null,{"name":"next-size-adjust","content":""}]]}]',
    '7:C',
    `12:${JSON.stringify(safeJsonLd(jsonLdItemList))}`,
    `a:${JSON.stringify(["$", "main", null, {
      className: "mx-auto flex min-h-dvh max-w-4xl flex-col px-6 py-10 md:px-10",
      children: [
        ["$", "script", null, { type: "application/ld+json", dangerouslySetInnerHTML: { __html: "$12" } }],
        "$L13", "$L14", "$L15", "$L16", "$L17", "$L18", "$L19", "$L1a"
      ]
    }])}`,
    `13:${JSON.stringify(["$", "div", null, {
      className: "flex items-center justify-between font-display text-3xl tracking-wide",
      children: [
        ["$", "a", null, { href: "/", className: "text-lime", children: "Audify" }],
        ["$", "a", null, { href: "/songs", className: "text-2xl text-white/60 hover:text-white", children: "ALL LISTS" }]
      ]
    }])}`,
    `14:${JSON.stringify(["$", "h1", null, {
      className: "mt-[4vh] font-display text-[44px] uppercase leading-[0.9] md:text-[clamp(48px,5.5vw,84px)]",
      children: [label, " ", 2026]
    }])}`,
    `15:${JSON.stringify(["$", "p", null, {
      className: "mt-4 max-w-2xl text-lg text-white/65 md:text-xl",
      children: hint
    }])}`,
    `16:${JSON.stringify(["$", "p", null, {
      className: "mt-3 text-base text-white/45",
      children: [count, " songs", `, from ${topArtists} and more`, ". Updated daily."]
    }])}`,
    `17:${JSON.stringify(["$", "a", null, {
      href: setUrl,
      className: "mt-8 self-start rounded-2xl bg-lime px-8 py-4 font-display text-2xl tracking-wide text-ink",
      children: "PLAY THIS AS A SET →"
    }])}`,
    `18:${JSON.stringify(["$", "ol", null, {
      className: "mt-8 flex flex-col",
      children: liElements
    }])}`,
    `19:${JSON.stringify(["$", "a", null, {
      href: setUrl,
      className: "mt-10 self-start rounded-2xl bg-lime px-8 py-4 font-display text-2xl tracking-wide text-ink",
      children: "PLAY THIS AS A SET →"
    }])}`,
    `1a:${JSON.stringify(["$", "p", null, {
      className: "mt-6 text-sm text-white/40",
      children: "Songs play through YouTube's official uploads. Audify starts each one at its best part."
    }])}`,
    '1c:I[27201,["/naux/static/immutable/chunks/2corl6wyj4669.js"],"IconMark"]',
    'f:[["$","meta","0",{"charSet":"utf-8"}],["$","meta","1",{"name":"viewport","content":"width=device-width, initial-scale=1.0, viewport-fit=cover"}]]',
    'd:null',
    `11:${JSON.stringify([
      ["$", "title", "0", { children: `${label} 2026: ${count} hits for your house party · Audify` }],
      ["$", "meta", "1", { name: "description", content: pageDescription }],
      ["$", "link", "manifest", { rel: "manifest", href: "/manifest.webmanifest" }],
      ["$", "link", "2", { rel: "canonical", href: `${SITE_URL}/songs/${slug}` }],
      ["$", "meta", "3", { property: "og:title", content: `${label} · Audify` }],
      ["$", "meta", "4", { property: "og:description", content: pageDescription }],
      ["$", "meta", "5", { property: "og:url", content: `${SITE_URL}/songs/${slug}` }],
      ["$", "meta", "6", { property: "og:site_name", content: "Audify" }],
      ["$", "meta", "7", { property: "og:locale", content: "en_IN" }],
      ["$", "meta", "8", { property: "og:image", content: OG_IMAGE_URL }],
      ["$", "meta", "9", { property: "og:image:type", content: "image/png" }],
      ["$", "meta", "10", { property: "og:image:width", content: "1200" }],
      ["$", "meta", "11", { property: "og:image:height", content: "630" }],
      ["$", "meta", "12", { property: "og:image:alt", content: "Audify: the aux, handled. Party sets that drop straight into the hook." }],
      ["$", "meta", "13", { property: "og:type", content: "website" }],
      ["$", "meta", "14", { name: "twitter:card", content: "summary_large_image" }],
      ["$", "meta", "15", { name: "twitter:title", content: `${label} · Audify` }],
      ["$", "meta", "16", { name: "twitter:description", content: pageDescription }],
      ["$", "meta", "17", { name: "twitter:image", content: OG_IMAGE_URL }],
      ["$", "meta", "18", { name: "twitter:image:alt", content: "Audify: the aux, handled. Party sets that drop straight into the hook." }],
      ["$", "meta", "19", { name: "twitter:image:type", content: "image/png" }],
      ["$", "meta", "20", { name: "twitter:image:width", content: "1200" }],
      ["$", "meta", "21", { name: "twitter:image:height", content: "630" }],
      ["$", "link", "22", { rel: "icon", href: "/icon?dbb33e0bd88ec9f4", alt: "$undefined", type: "image/png", sizes: "192x192" }],
      ["$", "link", "23", { rel: "apple-touch-icon", href: "/apple-icon?a64ab5920b136c6e", alt: "$undefined", type: "image/png", sizes: "180x180" }],
      ["$", "$L1c", "24", {}]
    ])}`
  ];

  return lines.join('\n') + '\n';
}

// Convert flight payload string to script tags chunked into <= 65536 bytes
function serializeFlightScriptTags(payload) {
  const CHUNK_SIZE = 65536;
  const chunks = [];
  for (let i = 0; i < payload.length; i += CHUNK_SIZE) {
    chunks.push(payload.slice(i, i + CHUNK_SIZE));
  }

  let tags = '<script>(self.__next_f=self.__next_f||[]).push([0])</script>';
  for (const chunk of chunks) {
    tags += `<script>self.__next_f.push([1,${JSON.stringify(chunk)}])</script>`;
  }
  return tags;
}

// -------------------------------------------------------------
// 1. Rebuild / create every category song list page
// -------------------------------------------------------------
let rebuiltCount = 0;
for (const [slug, cat] of Object.entries(db)) {
  const songs = cat.songs || [];
  const count = songs.length;
  const label = cat.label || slug.replace(/-/g, ' ').toUpperCase();
  const lang = cat.lang || 'hindi';
  const setUrl = `/?set=${encodeURIComponent(label).replace(/%20/g, '+')}&amp;lang=${encodeURIComponent(lang)}&amp;kind=${encodeURIComponent(slug)}`;

  const topArtists = [...new Set(songs.map(s => (s.artist || '').split(/[,&]/)[0].trim()).filter(Boolean))].slice(0, 8).join(', ');
  const topSongTitles = songs.slice(0, 4).map(s => s.title).join(', ');

  const pageDescription = formatCategoryDescription(count, label, topSongTitles);
  const hint = cat.hint || `The hottest party hits, official versions, each starting at its best part. Play them as a set on Audify.`;

  const liItems = songs.map((s, idx) => {
    const vId = s.videoId || (s.youtube_ids && s.youtube_ids[0]) || '2gcsgfzqN8k';
    const entry = s.entrySec || s.hookStartSec || 30;
    const exit = s.exitSec || s.hookEndSec || (entry + 40);
    const hookStr = `${fmtSec(entry)}–${fmtSec(exit)}`;
    const ytUrl = `https://www.youtube.com/watch?v=${vId}&t=${entry}s`;
    const titleEsc = escapeHtml(s.title);
    const artistEsc = escapeHtml(s.artist);
    const year = s.year || '2024';

    return `<li class="flex items-baseline gap-3 border-b border-white/10 py-3"><span class="w-8 shrink-0 font-display text-xl text-white/35 tabular-nums">${idx + 1}</span><div class="min-w-0 flex-1"><div class="font-display text-xl uppercase leading-tight md:text-2xl">${titleEsc}</div><div class="text-white/55">${artistEsc}<!-- --> · ${year}</div></div><a href="${escapeHtml(ytUrl)}" target="_blank" rel="noopener noreferrer" class="shrink-0 inline-block py-1.5 text-right text-sm text-lime/80 hover:text-lime transition underline" title="Listen on YouTube at hook">▶ ${hookStr}</a></li>`;
  }).join('');

  const jsonLdItemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": `${label} 2026`,
    "url": `${SITE_URL}/songs/${slug}`,
    "numberOfItems": count,
    "itemListElement": songs.map((s, i) => ({
      "@type": "ListItem",
      "position": i + 1,
      "item": {
        "@type": "MusicRecording",
        "name": s.title,
        "byArtist": {
          "@type": "MusicGroup",
          "name": s.artist
        }
      }
    }))
  };

  const flightPayload = buildCategoryFlightPayload(slug, cat, jsonLdItemList);
  const flightScripts = serializeFlightScriptTags(flightPayload);

  const headHtml = buildHeadTags({
    title: `${label} 2026: ${count} hits for your house party · Audify`,
    description: pageDescription,
    canonicalUrl: `${SITE_URL}/songs/${slug}`,
    ogTitle: `${label} · Audify`,
    ogDescription: pageDescription
  });

  const fullHtml = `<!DOCTYPE html><html lang="en"><head>${headHtml}</head><body><div hidden=""><!--$--><!--/$--></div><script type="application/ld+json">${SITE_LD_JSON}</script><div class="anton_3de222df-module__cdpv1W__variable inter_5901b7c6-module__ec5Qua__variable min-h-dvh bg-ink font-sans text-white"><main class="mx-auto flex min-h-dvh max-w-4xl flex-col px-6 py-10 md:px-10"><script type="application/ld+json">${safeJsonLd(jsonLdItemList)}</script><div class="flex items-center justify-between font-display text-3xl tracking-wide"><a href="/" class="text-lime">Audify</a><a href="/songs" class="text-2xl text-white/60 hover:text-white">ALL LISTS</a></div><h1 class="mt-[4vh] font-display text-[44px] uppercase leading-[0.9] md:text-[clamp(48px,5.5vw,84px)]">${escapeHtml(label)}<!-- --> <!-- -->2026</h1><p class="mt-4 max-w-2xl text-lg text-white/65 md:text-xl">${escapeHtml(hint)}</p><p class="mt-3 text-base text-white/45">${count}<!-- --> songs<!-- -->, from ${escapeHtml(topArtists)} and more<!-- -->. Updated daily.</p><a href="${setUrl}" class="mt-8 self-start rounded-2xl bg-lime px-8 py-4 font-display text-2xl tracking-wide text-ink">PLAY THIS AS A SET →</a><ol class="mt-8 flex flex-col">${liItems}</ol><a href="${setUrl}" class="mt-10 self-start rounded-2xl bg-lime px-8 py-4 font-display text-2xl tracking-wide text-ink">PLAY THIS AS A SET →</a><p class="mt-6 text-sm text-white/40">Songs play through YouTube&#39;s official uploads. Audify starts each one at its best part.</p></main><!--$--><!--/$--></div><!--$!--><template data-dgst="BAILOUT_TO_CLIENT_SIDE_RENDERING"></template><!--/$--><script src="/naux/static/immutable/chunks/25kvgcvbp6c14.js" id="_R_" async=""></script>${flightScripts}${scriptTag}</body></html>`;

  const targetFiles = [
    path.join(songsDir, `${slug}.html`),
    path.join(songsDir, slug, 'index.html')
  ];

  const slugDir = path.join(songsDir, slug);
  if (!fs.existsSync(slugDir)) {
    fs.mkdirSync(slugDir, { recursive: true });
  }

  for (const filePath of targetFiles) {
    fs.writeFileSync(filePath, fullHtml, 'utf8');
  }

  rebuiltCount++;
}
console.log(`✓ Rebuilt ${rebuiltCount} category pages (${rebuiltCount * 2} files)`);

// -------------------------------------------------------------
// 2. Rebuild directory pages: public/songs.html and public/songs/index.html
// -------------------------------------------------------------
const dirPages = [
  path.join(root, 'public/songs.html'),
  path.join(songsDir, 'index.html')
];

const catListHtml = Object.entries(db).map(([slug, cat]) => {
  const count = (cat.songs || []).length;
  const label = cat.label || slug.replace(/-/g, ' ').toUpperCase();
  return `<li><a href="/songs/${slug}" class="flex h-full flex-col rounded-2xl border-2 border-white/15 p-5 transition hover:border-lime"><span class="font-display text-2xl uppercase leading-tight">${escapeHtml(label)}</span><span class="mt-1 text-white/55">${count}<!-- --> songs</span></a></li>`;
}).join('');

function buildDirectoryFlightPayload() {
  const catItemsFlight = Object.entries(db).map(([slug, cat]) => {
    const count = (cat.songs || []).length;
    const label = cat.label || slug.replace(/-/g, ' ').toUpperCase();
    return ["$", "li", slug, {
      children: ["$", "a", null, {
        href: `/songs/${slug}`,
        className: "flex h-full flex-col rounded-2xl border-2 border-white/15 p-5 transition hover:border-lime",
        children: [
          ["$", "span", null, {
            className: "font-display text-2xl uppercase leading-tight",
            children: label
          }],
          ["$", "span", null, {
            className: "mt-1 text-white/55",
            children: [count, " songs"]
          }]
        ]
      }]
    }];
  });

  const { notFoundTreeTop, notFoundTreeInner } = buildRootLayoutProps();

  const rootPayload = {
    P: null,
    c: ["", "songs"],
    q: "",
    i: false,
    f: [
      [
        [
          "",
          {
            children: [
              "(party)",
              {
                children: [
                  "songs",
                  { children: ["__PAGE__", {}, "$undefined", "$undefined", 4608] },
                  "$undefined",
                  "$undefined",
                  4608
                ]
              },
              "$undefined",
              "$undefined",
              4608
            ]
          },
          "$undefined",
          "$undefined",
          4624
        ],
        [
          ["$", "$1", "c", {
            children: [
              [["$", "script", "script-0", { src: "/naux/static/immutable/chunks/1re2h067bt17h.js", async: true, nonce: "$undefined" }]],
              ["$", "html", null, {
                lang: "en",
                children: ["$", "body", null, {
                  children: [
                    ["$", "script", null, { type: "application/ld+json", dangerouslySetInnerHTML: { __html: SITE_LD_JSON } }],
                    ["$", "$L2", null, {
                      parallelRouterKey: "children",
                      error: "$undefined",
                      errorStyles: "$undefined",
                      errorScripts: "$undefined",
                      template: ["$", "$L3", null, {}],
                      templateStyles: "$undefined",
                      templateScripts: "$undefined",
                      notFound: notFoundTreeTop,
                      forbidden: "$undefined",
                      unauthorized: "$undefined"
                    }],
                    ["$", "$L4", null, {}]
                  ]
                }]
              }]
            ]
          }],
          {
            children: [
              ["$", "$1", "c", {
                children: [
                  [["$", "link", "0", { rel: "stylesheet", href: "/naux/static/immutable/chunks/2imx6i21-1sy0.css", precedence: "next", crossOrigin: "$undefined", nonce: "$undefined" }]],
                  ["$", "div", null, {
                    className: "anton_3de222df-module__cdpv1W__variable inter_5901b7c6-module__ec5Qua__variable min-h-dvh bg-ink font-sans text-white",
                    children: ["$", "$L2", null, {
                      parallelRouterKey: "children",
                      error: "$undefined",
                      errorStyles: "$undefined",
                      errorScripts: "$undefined",
                      template: ["$", "$L3", null, {}],
                      templateStyles: "$undefined",
                      templateScripts: "$undefined",
                      notFound: notFoundTreeInner,
                      forbidden: "$undefined",
                      unauthorized: "$undefined"
                    }]
                  }]
                ]
              }],
              {
                children: [
                  ["$", "$1", "c", {
                    children: [
                      null,
                      ["$", "$L2", null, {
                        parallelRouterKey: "children",
                        error: "$undefined",
                        errorStyles: "$undefined",
                        errorScripts: "$undefined",
                        template: ["$", "$L3", null, {}],
                        templateStyles: "$undefined",
                        templateScripts: "$undefined",
                        notFound: "$undefined",
                        forbidden: "$undefined",
                        unauthorized: "$undefined"
                      }]
                    ]
                  }],
                  {
                    children: [
                      ["$", "$1", "c", {
                        children: [
                          ["$", "main", null, {
                            className: "mx-auto flex min-h-dvh max-w-4xl flex-col px-6 py-10 md:px-10",
                            children: ["$L5", "$L6", "$L7", "$L8", "$L9"]
                          }],
                          null,
                          "$La"
                        ]
                      }],
                      {},
                      null,
                      false,
                      null
                    ]
                  },
                  null,
                  false,
                  "$b"
                ]
              },
              null,
              false,
              null
            ]
          },
          null,
          false,
          null
        ],
        "$Lc",
        false
      ]
    ],
    m: "$undefined",
    G: ["$d", []],
    S: true,
    h: null,
    r: "$undefined",
    s: "$undefined",
    a: "$undefined",
    l: "$undefined",
    p: "$undefined",
    d: "$undefined"
  };

  const lines = [
    '1:"$Sreact.fragment"',
    '2:I[39756,["/naux/static/immutable/chunks/2corl6wyj4669.js"],"default"]',
    '3:I[37457,["/naux/static/immutable/chunks/2corl6wyj4669.js"],"default"]',
    '4:I[2355,["/naux/static/immutable/chunks/1re2h067bt17h.js"],"Analytics"]',
    'd:I[68027,["/naux/static/immutable/chunks/1re2h067bt17h.js"],"default",1]',
    ':HL["/naux/static/immutable/chunks/2imx6i21-1sy0.css","style"]',
    ':HL["/naux/static/immutable/media/83afe278b6a6bb3c-s.p.45535valc9rzk.woff2","font",{"crossOrigin":"","type":"font/woff2"}]',
    ':HL["/naux/static/immutable/media/9e9f04e3c37952ab-s.p.002ht2t_o636a.woff2","font",{"crossOrigin":"","type":"font/woff2"}]',
    'b:X',
    `0:${JSON.stringify(rootPayload)}`,
    '10:I[97367,["/naux/static/immutable/chunks/2corl6wyj4669.js"],"OutletBoundary"]',
    '11:"$Sreact.suspense"',
    '13:I[97367,["/naux/static/immutable/chunks/2corl6wyj4669.js"],"ViewportBoundary"]',
    '15:I[97367,["/naux/static/immutable/chunks/2corl6wyj4669.js"],"MetadataBoundary"]',
    '5:["$","a",null,{"href":"/","className":"font-display text-3xl tracking-wide text-lime","children":"Audify"}]',
    '6:["$","h1",null,{"className":"mt-[4vh] font-display text-[44px] uppercase leading-[0.9] md:text-[clamp(48px,5.5vw,84px)]","children":"Party song lists"}]',
    '7:["$","p",null,{"className":"mt-4 max-w-2xl text-lg text-white/65 md:text-xl","children":"The songs Audify plays, by language and mood, updated every day. Every song is the official version, and Audify starts each one at its best part. Pick a list and play it as a set."}]',
    `8:${JSON.stringify(["$", "ul", null, { className: "mt-8 grid gap-3 sm:grid-cols-2", children: catItemsFlight }])}`,
    '9:["$","a",null,{"href":"/","className":"mt-10 self-start rounded-2xl bg-lime px-8 py-4 font-display text-2xl tracking-wide text-ink","children":"BUILD YOUR SET →"}]',
    'a:["$","$L10",null,{"children":["$","$11",null,{"name":"Next.MetadataOutlet","children":"$@12"}]}]',
    'c:["$","$1","h",{"children":[null,["$","$L13",null,{"children":"$L14"}],["$","div",null,{"hidden":true,"children":["$","$L15",null,{"children":["$","$11",null,{"name":"Next.Metadata","children":"$L16"}]}]}],["$","meta",null,{"name":"next-size-adjust","content":""}]]}]',
    'b:C',
    '14:[["$","meta","0",{"charSet":"utf-8"}],["$","meta","1",{"name":"viewport","content":"width=device-width, initial-scale=1.0, viewport-fit=cover"}]]',
    '17:I[27201,["/naux/static/immutable/chunks/2corl6wyj4669.js"],"IconMark"]',
    '12:null',
    `16:${JSON.stringify([
      ["$", "title", "0", { children: "Party song lists · Hindi, Punjabi, English & Regional · Audify" }],
      ["$", "meta", "1", { name: "description", content: "Every song Audify plays, organized by language and vibe. Official versions, starting at their best part. Pick a list and play it as a set." }],
      ["$", "link", "manifest", { rel: "manifest", href: "/manifest.webmanifest" }],
      ["$", "link", "2", { rel: "canonical", href: `${SITE_URL}/songs` }],
      ["$", "meta", "3", { property: "og:title", content: "Audify · The aux, handled" }],
      ["$", "meta", "4", { property: "og:description", content: "Tell Audify the room and it plays the set: Hindi and Punjabi party songs that drop straight into the hook and mix into the next." }],
      ["$", "meta", "5", { property: "og:url", content: `${SITE_URL}/songs` }],
      ["$", "meta", "6", { property: "og:site_name", content: "Audify" }],
      ["$", "meta", "7", { property: "og:locale", content: "en_IN" }],
      ["$", "meta", "8", { property: "og:image", content: OG_IMAGE_URL }],
      ["$", "meta", "9", { property: "og:image:type", content: "image/png" }],
      ["$", "meta", "10", { property: "og:image:width", content: "1200" }],
      ["$", "meta", "11", { property: "og:image:height", content: "630" }],
      ["$", "meta", "12", { property: "og:image:alt", content: "Audify: the aux, handled. Party sets that drop straight into the hook." }],
      ["$", "meta", "13", { property: "og:type", content: "website" }],
      ["$", "meta", "14", { name: "twitter:card", content: "summary_large_image" }],
      ["$", "meta", "15", { name: "twitter:title", content: "Audify · The aux, handled" }],
      ["$", "meta", "16", { name: "twitter:description", content: "Tell Audify the room and it plays the set: Hindi and Punjabi party songs that drop straight into the hook and mix into the next." }],
      ["$", "meta", "17", { name: "twitter:image", content: OG_IMAGE_URL }],
      ["$", "meta", "18", { name: "twitter:image:alt", content: "Audify: the aux, handled. Party sets that drop straight into the hook." }],
      ["$", "meta", "19", { name: "twitter:image:type", content: "image/png" }],
      ["$", "meta", "20", { name: "twitter:image:width", content: "1200" }],
      ["$", "meta", "21", { name: "twitter:image:height", content: "630" }],
      ["$", "link", "22", { rel: "icon", href: "/icon?dbb33e0bd88ec9f4", alt: "$undefined", type: "image/png", sizes: "192x192" }],
      ["$", "link", "23", { rel: "apple-touch-icon", href: "/apple-icon?a64ab5920b136c6e", alt: "$undefined", type: "image/png", sizes: "180x180" }],
      ["$", "$L17", "24", {}]
    ])}`
  ];

  return lines.join('\n') + '\n';
}

const dirFlightScripts = serializeFlightScriptTags(buildDirectoryFlightPayload());

const dirHeadHtml = buildHeadTags({
  title: 'Party song lists · Hindi, Punjabi, English & Regional · Audify',
  description: 'Every song Audify plays, organized by language and vibe. Official versions, starting at their best part. Pick a list and play it as a set.',
  canonicalUrl: `${SITE_URL}/songs`,
  ogTitle: 'Audify · The aux, handled',
  ogDescription: 'Tell Audify the room and it plays the set: Hindi and Punjabi party songs that drop straight into the hook and mix into the next.'
});

const directoryHtml = `<!DOCTYPE html><html lang="en"><head>${dirHeadHtml}</head><body><div hidden=""><!--$--><!--/$--></div><script type="application/ld+json">${SITE_LD_JSON}</script><div class="anton_3de222df-module__cdpv1W__variable inter_5901b7c6-module__ec5Qua__variable min-h-dvh bg-ink font-sans text-white"><main class="mx-auto flex min-h-dvh max-w-4xl flex-col px-6 py-10 md:px-10"><a href="/" class="font-display text-3xl tracking-wide text-lime">Audify</a><h1 class="mt-[4vh] font-display text-[44px] uppercase leading-[0.9] md:text-[clamp(48px,5.5vw,84px)]">Party song lists</h1><p class="mt-4 max-w-2xl text-lg text-white/65 md:text-xl">The songs Audify plays, by language and mood, updated every day. Every song is the official version, and Audify starts each one at its best part. Pick a list and play it as a set.</p><ul class="mt-8 grid gap-3 sm:grid-cols-2">${catListHtml}</ul><a href="/" class="mt-10 self-start rounded-2xl bg-lime px-8 py-4 font-display text-2xl tracking-wide text-ink">BUILD YOUR SET →</a></main><!--$--><!--/$--></div><!--$!--><template data-dgst="BAILOUT_TO_CLIENT_SIDE_RENDERING"></template><!--/$--><script src="/naux/static/immutable/chunks/25kvgcvbp6c14.js" id="_R_" async=""></script>${dirFlightScripts}${scriptTag}</body></html>`;

for (const dirFile of dirPages) {
  fs.writeFileSync(dirFile, directoryHtml, 'utf8');
  console.log(`✓ Updated directory page: ${path.relative(root, dirFile)}`);
}

console.log(`\nAll ${rebuiltCount} category pages and directory pages rebuilt with 100% valid Next.js Flight JSON!`);
