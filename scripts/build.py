"""Generate the standalone RepDuels static site pages (artistic redesign).

Run from the project root:  python scripts/build.py
"""

from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

FONT_LINK = (
    '<link rel="preconnect" href="https://fonts.googleapis.com" />\n'
    '    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />\n'
    '    <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&'
    'family=IBM+Plex+Mono:wght@400;500;600&'
    'family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />'
)

NAV_ITEMS = [
    ("index.html", "Home"),
    ("how-it-works.html", "How it works"),
    ("features.html", "Features"),
    ("leaderboard.html", "Leaderboard"),
    ("pricing.html", "Pricing"),
    ("faq.html", "FAQ"),
]


def head(title, description):
    return f"""<!doctype html>
<html lang="en" class="intro">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#f3efe6" />
    <title>{title} — RepDuels</title>
    <meta name="description" content="{description}" />
    <link rel="icon" href="assets/mark-dark.png" type="image/png" />
    {FONT_LINK}
    <link rel="stylesheet" href="styles.css" />
  </head>
  <body>
    <div class="grain" aria-hidden="true"></div>
    <div class="preloader" id="preloader" role="status" aria-label="Loading RepDuels">
      <div class="preloader-inner">
        <img src="assets/mark-light.png" alt="" class="preloader-mark" />
        <div class="preloader-name">REP<span>DUELS</span></div>
        <div class="preloader-meta">PUSHUP DUELS / SEASON 01</div>
        <div class="preloader-track"><span id="preloaderFill"></span></div>
        <div class="preloader-foot"><span>LOADING THE ARENA</span><span id="preloaderPct">00</span></div>
      </div>
      <div class="preloader-stripe" id="preloaderStripe" aria-hidden="true"></div>
    </div>

    <div class="ticker" aria-hidden="true">
      <div class="ticker-track">
        <span>SEASON 01 <i>✦</i> 48,920 REPS LOGGED <i>✦</i> NO HALF REPS <i>✦</i> NEW DUELS EVERY MINUTE <i>✦</i> FIND A RIVAL <i>✦</i> PUSHUP DUELS <i>✦</i>&nbsp;</span>
        <span>SEASON 01 <i>✦</i> 48,920 REPS LOGGED <i>✦</i> NO HALF REPS <i>✦</i> NEW DUELS EVERY MINUTE <i>✦</i> FIND A RIVAL <i>✦</i> PUSHUP DUELS <i>✦</i>&nbsp;</span>
      </div>
    </div>"""


def nav(active):
    links = "\n".join(
        f'          <a href="{href}" class="{"active" if href == active else ""}"'
        + (' aria-current="page"' if href == active else "")
        + f'>{label}</a>'
        for href, label in NAV_ITEMS
    )
    return f"""
    <header class="site-header">
      <div class="container nav-inner">
        <a class="brand" href="index.html" aria-label="RepDuels home">
          <img src="assets/mark-dark.png" alt="" class="brand-mark" />
          <span class="brand-name">REP<span>DUELS</span></span>
        </a>
        <nav class="nav-links" id="navLinks" aria-label="Main navigation">
{links}
        </nav>
        <div class="nav-actions">
          <a class="btn btn-primary" href="app.html">Get RepDuels <span aria-hidden="true">↗</span></a>
          <button class="menu-toggle" id="menuToggle" aria-label="Toggle menu" aria-expanded="false">
            <span></span><span></span>
          </button>
        </div>
      </div>
    </header>

    <main id="main">"""


FOOTER = """
    </main>

    <section class="cta-band">
      <div class="cta-marquee" aria-hidden="true">
        <span>PUSHUP DUELS · PUSHUP DUELS · PUSHUP DUELS · PUSHUP DUELS · PUSHUP DUELS · PUSHUP DUELS · </span>
        <span>PUSHUP DUELS · PUSHUP DUELS · PUSHUP DUELS · PUSHUP DUELS · PUSHUP DUELS · PUSHUP DUELS · </span>
      </div>
      <div class="container cta-inner">
        <div class="section-label light">THE FLOOR IS STILL THERE</div>
        <h2>Go use it.</h2>
        <p>One duel takes about three minutes. You'll remember the score longer than that.</p>
        <div class="cta-actions">
          <a class="btn btn-primary btn-lg" href="app.html">Get RepDuels <span aria-hidden="true">↗</span></a>
          <a class="btn btn-line btn-lg" href="how-it-works.html">See a duel first</a>
        </div>
      </div>
    </section>

    <footer class="site-footer">
      <div class="container footer-top">
        <div class="footer-brand">
          <a class="brand" href="index.html" aria-label="RepDuels home">
            <img src="assets/mark-dark.png" alt="" class="brand-mark" />
            <span class="brand-name">REP<span>DUELS</span></span>
          </a>
          <p>Pushups with a witness. A clock, a rival, and a count you can trust.</p>
          <div class="socials" aria-label="Social links">
            <a href="#" aria-label="X">X</a>
            <a href="#" aria-label="Instagram">IG</a>
            <a href="#" aria-label="TikTok">TT</a>
            <a href="#" aria-label="YouTube">YT</a>
          </div>
        </div>
        <div class="footer-col">
          <span class="footer-head">The app</span>
          <a href="how-it-works.html">How a duel works</a>
          <a href="features.html">Features</a>
          <a href="leaderboard.html">Leaderboard</a>
          <a href="pricing.html">Pricing</a>
        </div>
        <div class="footer-col">
          <span class="footer-head">Info</span>
          <a href="faq.html">FAQ</a>
          <a href="app.html">Download</a>
          <a href="mailto:hello@repduels.app">Contact</a>
        </div>
        <div class="footer-col">
          <span class="footer-head">Legal</span>
          <a href="#">Privacy</a>
          <a href="#">Terms</a>
          <a href="#">Cookies</a>
        </div>
      </div>
      <div class="container footer-bottom">
        <span>© <span id="year">2026</span> RepDuels. All reps reserved.</span>
        <span>Built for the last rep.</span>
      </div>
    </footer>

    <script src="assets/vendor/lenis.min.js"></script>
    <script src="script.js"></script>
  </body>
</html>
"""


MATCH_CARD = """
          <div class="match-card">
            <div class="match-top">
              <span class="match-id">DUEL / 0142</span>
              <span class="live"><i></i> LIVE</span>
            </div>
            <div class="match-title">YOU <em>VS</em> MARCUS K.</div>
            <div class="match-sub">LONDON · 90 SEC · FIRST TO 50</div>
            <div class="scoreline">
              <div class="fighter">
                <span class="fighter-label">YOU</span>
                <strong>42</strong>
                <span class="fighter-note">clean reps</span>
              </div>
              <div class="vs-divider" aria-hidden="true">VS</div>
              <div class="fighter right">
                <span class="fighter-label">MARCUS K.</span>
                <strong>38</strong>
                <span class="fighter-note">clean reps</span>
              </div>
            </div>
            <div class="match-progress">
              <span style="--p:84%"></span><span style="--p:76%" class="them"></span>
            </div>
            <div class="match-log">
              <span>REP LOG</span>
              <span class="ticks">✓ ✓ ✓ ✓ ✓ <b>✕</b> ✓ ✓ ✓ ✓ ✓ ✓</span>
            </div>
            <div class="match-stamp">VERIFIED</div>
          </div>
"""

def page_aside(index, stats, note):
    rows = "\n".join(
        f'            <div><dt>{label}</dt><dd>{value}</dd></div>'
        for label, value in stats
    )
    return f"""
        <aside class="page-aside rise" aria-label="Page summary">
          <div class="page-aside-top"><span>FILE / {index}</span><span class="dot" aria-hidden="true"></span></div>
          <div class="page-aside-index" aria-hidden="true">{index}</div>
          <dl class="page-aside-stats">
{rows}
          </dl>
          <p class="page-aside-note">{note}</p>
        </aside>
"""


PAGES = {}

PAGES["index.html"] = {
    "title": "Pushups with a witness",
    "desc": "RepDuels turns pushups into live 1v1 duels. Real rivals, verified reps, and a scoreboard that keeps score.",
    "body": f"""
    <section class="page-hero home-hero">
      <div class="hero-bg-word" data-parallax="-0.06" aria-hidden="true">REP</div>
      <div class="container hero-grid">
        <div class="hero-copy">
          <div class="eyebrow"><i></i> PUSHUP DUELS / SEASON 01</div>
          <h1 class="hero-title">
            <span class="line"><span class="line-in">One floor.</span></span>
            <span class="line"><span class="line-in">Two rivals.</span></span>
            <span class="line"><span class="line-in accent">No hiding.</span></span>
          </h1>
          <p class="lede hero-lede">RepDuels puts a real opponent on the other end of the clock. Same floor, same target, no negotiating with yourself.</p>
          <div class="hero-actions">
            <a class="btn btn-primary btn-lg" href="app.html">Enter a duel <span aria-hidden="true">↗</span></a>
            <a class="btn btn-line btn-lg" href="how-it-works.html">Watch the breakdown</a>
          </div>
          <div class="hero-meta">
            <span>iOS + ANDROID</span><span>FREE TO START</span><span>NO GYM REQUIRED</span>
          </div>
        </div>
        <div class="hero-visual">
          <div class="hero-gridlines" data-parallax="-0.035" aria-hidden="true"></div>
          <svg class="hero-trace" viewBox="0 0 600 520" preserveAspectRatio="none" aria-hidden="true">
            <path class="trace-line trace-ghost" pathLength="100" d="M20,470 C110,440 150,350 245,325 S385,255 430,165 S545,105 585,35" />
            <path class="trace-line trace-main" pathLength="100" d="M20,470 C110,440 150,350 245,325 S385,255 430,165 S545,105 585,35" />
            <circle class="trace-node n1" cx="245" cy="325" r="4" />
            <circle class="trace-node n2" cx="430" cy="165" r="4" />
            <circle class="trace-node n3" cx="585" cy="35" r="4" />
          </svg>
          <div class="orbit orbit-one" aria-hidden="true"></div>
          <div class="orbit orbit-two" aria-hidden="true"></div>
          <div class="orbit orbit-three" aria-hidden="true"></div>
          <div class="hero-tally" aria-hidden="true">
            <i></i><i class="acc"></i><i></i><i></i><i class="acc"></i><i></i><i class="acc"></i><i></i>
          </div>
          <div class="hero-rings" aria-hidden="true">
            <svg viewBox="0 0 56 56"><circle cx="28" cy="28" r="25" /><circle class="acc" cx="28" cy="28" r="20" /></svg>
            <svg viewBox="0 0 56 56"><circle cx="28" cy="28" r="15" /></svg>
          </div>
          <div class="hero-frame">
            <div class="hero-frame-head">
              <span class="hero-frame-label"><i aria-hidden="true"></i> LIVE MATCH FEED</span>
              <span class="hero-frame-meta">2,481 ONLINE</span>
            </div>
{MATCH_CARD}
            <div class="hero-stat-strip" aria-label="Live duel statistics">
              <div data-count="01"><span>REP LEAD</span><strong>+4</strong></div>
              <div data-count="02"><span>TIME LEFT</span><strong>00:14</strong></div>
              <div data-count="03"><span>FORM</span><strong>96%</strong></div>
            </div>
          </div>
        </div>
      </div>
      <div class="container hero-footnote">
        <span>01 / CHALLENGE</span><span>02 / GET DOWN</span><span>03 / GET THE WIN</span><span>04 / REPEAT TOMORROW</span>
      </div>
      <a class="scroll-cue" href="#duel-sequence"><span>SCROLL TO ENTER THE DUEL</span><i aria-hidden="true"></i></a>
    </section>

    <section class="duel-scroll" id="duel-sequence" aria-label="A duel in four moves">
      <div class="duel-sticky">
        <div class="duel-scan" aria-hidden="true"></div>
        <div class="container duel-shell">
          <div class="duel-topline">
            <span>LIVE SIMULATION / 90 SECONDS</span>
            <span class="duel-scroll-status">SCROLL TO ADVANCE <b>↓</b></span>
          </div>
          <div class="duel-track" aria-hidden="true"><span></span></div>
          <svg class="duel-thread" viewBox="0 0 140 520" preserveAspectRatio="none" aria-hidden="true">
            <path class="thread-line" pathLength="100" d="M70,10 C18,110 122,180 70,270 S18,410 70,510" />
            <circle class="thread-node" cx="70" cy="10" r="4" />
            <circle class="thread-node" cx="70" cy="183" r="4" />
            <circle class="thread-node" cx="70" cy="356" r="4" />
            <circle class="thread-node" cx="70" cy="510" r="4" />
            <circle class="thread-cursor" cx="70" cy="10" r="6" />
          </svg>
          <div class="duel-layout">
            <div class="duel-copy">
              <article class="duel-step active" data-duel-step="0">
                <span class="duel-step-index">01 / CHALLENGE</span>
                <h2>Pick your<br><em>rival.</em></h2>
                <p>A friend across town or a stranger across the world. Matchmaking uses verified form, not profile photos.</p>
                <span class="duel-step-tag">MATCH FOUND · LONDON</span>
              </article>
              <article class="duel-step" data-duel-step="1">
                <span class="duel-step-index">02 / SYNC</span>
                <h2>Same clock.<br><em>Same rules.</em></h2>
                <p>Fifty reps. Ninety seconds. Both cameras lock in, both athletes confirm, and the terms cannot change mid-duel.</p>
                <span class="duel-step-tag">TARGET 50 · 01:30 · VERIFIED</span>
              </article>
              <article class="duel-step" data-duel-step="2">
                <span class="duel-step-index">03 / REP</span>
                <h2>Every rep<br><em>has a witness.</em></h2>
                <p>Depth, lockout, and body line are checked on-device. Clean reps tick. Everything else gets flagged, live.</p>
                <span class="duel-step-tag">FORM 96% · 1 FLAGGED REP</span>
              </article>
              <article class="duel-step" data-duel-step="3">
                <span class="duel-step-index">04 / RESULT</span>
                <h2>The board<br><em>remembers.</em></h2>
                <p>The count is final, the streak moves, and your rank updates before you catch your breath. Then comes the rematch.</p>
                <span class="duel-step-tag">YOU WIN · +4 REPS · STREAK 14</span>
              </article>
            </div>

            <div class="duel-console" aria-label="Animated duel scoreboard">
              <div class="console-corners" aria-hidden="true"></div>
              <div class="console-head"><span><i></i> DUEL / 0142</span><span class="console-status">CONNECTING</span></div>
              <div class="console-arena" aria-hidden="true">
                <span class="arena-ring ring-a"></span><span class="arena-ring ring-b"></span><span class="arena-ring ring-c"></span>
                <span class="arena-cross cross-x"></span><span class="arena-cross cross-y"></span>
                <strong class="arena-reps">42</strong>
                <span class="arena-label">VERIFIED REPS</span>
              </div>
              <div class="console-score">
                <div><span>YOU</span><strong class="duel-live-you">00</strong><small>CLEAN REPS</small></div>
                <span class="console-vs">VS</span>
                <div><span>MARCUS K.</span><strong class="duel-live-them">00</strong><small>CLEAN REPS</small></div>
              </div>
              <div class="console-bars" aria-hidden="true"><span></span><span></span></div>
              <div class="console-foot"><span>TIME / <b class="duel-time">01:30</b></span><span>FORM / <b class="duel-form">100%</b></span><span>CAM / SYNCED</span></div>
            </div>
          </div>
          <div class="duel-nav" aria-label="Duel sequence chapters">
            <button class="active" data-duel-jump="0" aria-label="Go to challenge"><span>01</span><i></i></button>
            <button data-duel-jump="1" aria-label="Go to sync"><span>02</span><i></i></button>
            <button data-duel-jump="2" aria-label="Go to reps"><span>03</span><i></i></button>
            <button data-duel-jump="3" aria-label="Go to result"><span>04</span><i></i></button>
          </div>
        </div>
      </div>
    </section>

    <section class="section manifesto">
      <div class="container split-intro">
        <div class="rise">
          <div class="section-label">§ 01 / WHY IT EXISTS</div>
          <h2 class="display-heading">Nobody half-reps<br><span class="stroke">in front of someone else.</span></h2>
        </div>
        <div class="split-body rise">
          <p class="lede">Solo sets are easy to shorten. You stop a little early, tell yourself it counted, and move on. A clock and a rival don't accept that deal.</p>
          <p>RepDuels is built around one idea: make the set a contest and make the count somebody else's job.</p>
          <div class="fact-list">
            <div><span>FORM</span><p>Checked by your camera, not your memory.</p></div>
            <div><span>COUNT</span><p>Live, simultaneous, and visible to both of you.</p></div>
            <div><span>STAKES</span><p>You set them before either of you drops.</p></div>
          </div>
        </div>
      </div>
    </section>

    <section class="section paper-dark">
      <div class="section-index" data-parallax="-0.045" aria-hidden="true">02</div>
      <div class="container">
        <div class="rise">
          <div class="section-label light">§ 02 / THE LOOP</div>
          <h2 class="big">A duel takes<br>three minutes.</h2>
        </div>
        <div class="steps rise">
          <div class="step"><span class="step-num">01</span><h3>Pick a rival</h3><p>Challenge someone you know, or get matched by recent rep average. Not by profile photo.</p></div>
          <div class="step"><span class="step-num">02</span><h3>Set the terms</h3><p>Target reps, clock length, and what the loser owes. Defaults: 50 reps, 90 seconds, 10 extra reps.</p></div>
          <div class="step"><span class="step-num">03</span><h3>Both hit the floor</h3><p>Two counts, live on screen. Clean reps tick. Sloppy ones get flagged instead of quietly counted.</p></div>
          <div class="step"><span class="step-num">04</span><h3>The board moves</h3><p>Result, streak, and XP update the second it's over. Rematch button is right there.</p></div>
        </div>
        <a class="text-link light" href="how-it-works.html">Full breakdown, including the rules <span aria-hidden="true">→</span></a>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-heading-row rise">
          <div>
            <div class="section-label">§ 03 / THE KIT</div>
            <h2 class="big">Enough app to be useful.<br><span class="muted">Not enough to get in the way.</span></h2>
          </div>
          <a class="text-link" href="features.html">Every feature <span aria-hidden="true">→</span></a>
        </div>
        <div class="feature-preview rise">
          <div><span>01</span><h3>Form check</h3><p>Depth, lockout, hip sag. Flagged in the moment, not in a report you'll never read.</p></div>
          <div><span>02</span><h3>Live split view</h3><p>Their number moves while you're on the floor. That's the whole point.</p></div>
          <div><span>03</span><h3>Fair matchmaking</h3><p>Paired on your last ten verified sets, so the duel is actually close.</p></div>
          <div><span>04</span><h3>Streaks</h3><p>A chain of days you'll protect. Miss one and it goes back to one.</p></div>
        </div>
      </div>
    </section>

    <section class="section section-numbers">
      <div class="container numbers-grid">
        <div class="numbers-copy rise">
          <div class="section-label">§ 04 / THE NUMBERS</div>
          <h2 class="big">A duel,<br>in numbers.</h2>
          <p class="numbers-lede">Two counts, one clock, and a lead that changes hands. The whole story fits in ninety seconds.</p>
          <div class="numbers-result">
            <span class="numbers-kicker">FINAL / 01:30</span>
            <strong>42<span>—</span>38</strong>
            <em>YOU WIN</em>
          </div>
        </div>
        <div class="chart-panel rise">
          <div class="chart-head">
            <div>
              <span class="chart-eyebrow">REP LEAD / 90 SECONDS</span>
              <strong>YOU <em>+4</em></strong>
            </div>
            <div class="chart-legend"><span class="you">YOU</span><span class="them">MARCUS K.</span></div>
          </div>
          <svg class="chart-svg" viewBox="0 0 760 230" preserveAspectRatio="none" role="img" aria-label="Rep lead over 90 seconds, You 42 versus Marcus 38">
            <defs>
              <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#e46545" stop-opacity="0.24" />
                <stop offset="100%" stop-color="#e46545" stop-opacity="0" />
              </linearGradient>
            </defs>
            <g class="chart-grid">
              <line x1="0" y1="40" x2="760" y2="40" /><line x1="0" y1="90" x2="760" y2="90" />
              <line x1="0" y1="140" x2="760" y2="140" /><line x1="0" y1="190" x2="760" y2="190" />
              <line x1="152" y1="0" x2="152" y2="220" /><line x1="304" y1="0" x2="304" y2="220" />
              <line x1="456" y1="0" x2="456" y2="220" /><line x1="608" y1="0" x2="608" y2="220" />
            </g>
            <path class="chart-area" d="M0,205 L60,190 120,175 180,161 240,147 300,133 360,120 420,107 480,95 540,83 600,72 660,61 720,51 760,44 L760,220 L0,220 Z" />
            <polyline class="chart-line them" points="0,205 60,195 120,184 180,173 240,162 300,151 360,141 420,130 480,120 540,110 600,101 660,91 720,82 760,75" />
            <polyline class="chart-line you" points="0,205 60,190 120,175 180,161 240,147 300,133 360,120 420,107 480,95 540,83 600,72 660,61 720,51 760,44" />
            <circle class="dot you" cx="760" cy="44" r="4" /><circle class="dot them" cx="760" cy="75" r="4" />
          </svg>
          <div class="chart-foot"><span>00:00</span><span>00:30</span><span>01:00</span><span>01:30</span></div>
        </div>
      </div>
    </section>

    <section class="section section-tight">
      <div class="container">
        <div class="section-heading-row rise">
          <div>
            <div class="section-label">§ 05 / THE BOARD</div>
            <h2>Names worth chasing.</h2>
          </div>
          <a class="text-link" href="leaderboard.html">Full leaderboard <span aria-hidden="true">→</span></a>
        </div>
        <div class="board board-preview rise">
          <div class="board-head"><span>RANK / ATHLETE</span><span>WIN %</span><span>REPS</span></div>
          <div class="board-row"><span class="rank first">01</span><span class="who"><b>AR</b> Alex Rivera <small>TOKYO</small></span><span>92%</span><span class="num">1,284</span></div>
          <div class="board-row"><span class="rank second">02</span><span class="who"><b>JD</b> Jordan Lee <small>AUSTIN</small></span><span>88%</span><span class="num">1,196</span></div>
          <div class="board-row"><span class="rank third">03</span><span class="who"><b>MK</b> Marcus Kane <small>LONDON</small></span><span>85%</span><span class="num">1,140</span></div>
        </div>
      </div>
    </section>

    <section class="section section-tight">
      <div class="container">
        <div class="section-heading-row rise">
          <div>
            <div class="section-label">§ 06 / PRICING</div>
            <h2>Free gets you in.<br><span class="muted">Pro takes the brakes off.</span></h2>
          </div>
          <a class="text-link" href="pricing.html">See plans <span aria-hidden="true">→</span></a>
        </div>
        <div class="price-teaser rise">
          <div class="price-teaser-item"><span class="tag">FREE</span><strong>₹0</strong><p>3 duels a week. Friends only.</p></div>
          <div class="price-teaser-item marked"><span class="tag">PRO</span><strong>₹19<small>/wk</small></strong><p>Unlimited duels, form check, global board.</p></div>
          <div class="price-teaser-item"><span class="tag">ELITE</span><strong>₹49<small>/wk</small></strong><p>Tournaments and a human review of your form.</p></div>
        </div>
      </div>
    </section>
""",
}

PAGES["how-it-works.html"] = {
    "title": "How a duel works",
    "desc": "The full RepDuel: how opponents are picked, how reps are counted, the rules, and what happens after the clock runs out.",
    "body": f"""
    <section class="page-hero">
      <div class="container page-hero-inner">
        <div class="page-hero-copy rise">
          <div class="section-label">§ 01 / THE PROCESS</div>
          <h1 class="page-title">How a duel<br>works.</h1>
          <p class="lede wide">Sixty seconds to set up, three minutes to finish. Here's the whole thing, including the parts most apps leave vague.</p>
          <div class="hero-meta"><span>FRIENDS OR STRANGERS</span><span>ANY CITY</span><span>ANY FLOOR</span></div>
        </div>
{page_aside("01", [("SETUP", "60 sec"), ("CLOCK", "90 sec"), ("FORMAT", "1v1")], "Both cameras on. Both counts visible. The result is settled in real time.")}
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="rise">
          <div class="section-label">§ 02 / FOUR MOVES</div>
        </div>
        <div class="detail-steps rise">
          <article>
            <span class="detail-num">01</span>
            <div class="detail-body">
              <h3>Pick your opponent</h3>
              <p>Send a link to a friend, or let the app find someone. Matchmaking uses your last ten verified sets — the goal is a duel that comes down to the last few reps, not a blowout.</p>
              <span class="detail-note">Friends can join a duel as guests. No account needed until they want to keep their stats.</span>
            </div>
          </article>
          <article>
            <span class="detail-num">02</span>
            <div class="detail-body">
              <h3>Set the terms</h3>
              <p>Choose a rep target, a time limit, and a stake. The default is 50 reps in 90 seconds with 10 extra reps for the loser. Both of you confirm before the clock starts.</p>
              <span class="detail-note">Terms are locked once the countdown begins. No renegotiating halfway through.</span>
            </div>
          </article>
          <article>
            <span class="detail-num">03</span>
            <div class="detail-body">
              <h3>Drop and rep</h3>
              <p>Both cameras run at once and both counts are on screen. Your phone flags a rep the moment depth, lockout, or hip position is off, so there's no argument later about what counted.</p>
              <span class="detail-note">If either camera leaves frame, the clock pauses until you're both back in view.</span>
            </div>
          </article>
          <article>
            <span class="detail-num">04</span>
            <div class="detail-body">
              <h3>Take the result</h3>
              <p>First to the target wins. If time runs out first, higher verified count wins. XP, streak, and leaderboard position update immediately, with a rematch button one tap away.</p>
              <span class="detail-note">Both athletes keep every verified rep, win or lose. Nobody leaves with nothing.</span>
            </div>
          </article>
        </div>
      </div>
    </section>

    <section class="section paper-dark">
      <div class="section-index" data-parallax="-0.045" aria-hidden="true">03</div>
      <div class="container rules-layout rise">
        <div>
          <div class="section-label light">§ 03 / THE RULES</div>
          <h2 class="big">What counts<br>as a rep.</h2>
          <p class="rules-lede">Short and boring on purpose. Everyone duels under the same definition.</p>
        </div>
        <div class="rules-list">
          <div><span>DEPTH</span><p>Chest lowers to roughly a fist above the floor. Half reps are flagged, not counted.</p></div>
          <div><span>LOCKOUT</span><p>Arms straighten at the top. A shallow top position doesn't tick.</p></div>
          <div><span>BODY LINE</span><p>Hips stay in line with shoulders and heels. No sagging, no knee drops.</p></div>
          <div><span>FRAMING</span><p>Head and shoulders stay in frame the whole set. Out of frame means the clock pauses.</p></div>
          <div><span>TIES</span><p>Same count at time? Higher clean-rep percentage wins. Still tied? Rematch.</p></div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container split-intro rise">
        <div>
          <div class="section-label">§ 04 / AFTERWARD</div>
          <h2 class="display-heading">The duel ends.<br><span class="stroke">The score doesn't.</span></h2>
        </div>
        <div class="split-body">
          <p class="lede">Every verified rep goes into your history. XP moves your season rank, a win keeps your streak alive, and the rep log shows exactly which reps were clean.</p>
          <div class="fact-list">
            <div><span>XP</span><p>Earned from reps and wins, weighted by opponent difficulty.</p></div>
            <div><span>STREAK</span><p>One duel a day keeps the chain alive. A missed day resets it to one.</p></div>
            <div><span>LOG</span><p>Timestamped reps with flags, exportable whenever you want.</p></div>
          </div>
          <a class="text-link" href="faq.html">Still got questions <span aria-hidden="true">→</span></a>
        </div>
      </div>
    </section>
""",
}

PAGES["features.html"] = {
    "title": "Features",
    "desc": "Live split-screen duels, on-device form verification, fair matchmaking, stakes, streaks, and a board that updates live.",
    "body": f"""
    <section class="page-hero">
      <div class="container page-hero-inner">
        <div class="page-hero-copy rise">
          <div class="section-label">§ 01 / WHAT'S IN THE APP</div>
          <h1 class="page-title">Built for<br>one thing.</h1>
          <p class="lede wide">Making you do pushups next to someone else. Everything here serves that, and nothing here needs a manual.</p>
          <div class="hero-meta"><span>ON-DEVICE FORM CHECK</span><span>LIVE COUNT</span><span>NO WEARABLES</span></div>
        </div>
{page_aside("02", [("FEATURES", "08"), ("DATA EXPORT", "CSV"), ("OFFLINE", "YES")], "One screen, two counts, zero excuses. Every feature exists to get you on the floor.")}
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="rise">
          <div class="section-label">§ 02 / EVERY FEATURE</div>
        </div>
        <div class="feature-rows rise">
          <article>
            <span class="f-num">01</span>
            <div><h3>Live split view</h3><p>Two counts, one screen. You see their number move while you're on the floor, which is the entire reason this works.</p></div>
            <span class="micro-label">DUEL SCREEN</span>
          </article>
          <article>
            <span class="f-num">02</span>
            <div><h3>Form verification</h3><p>Depth, lockout, and hip position are tracked on your device. Bad reps get flagged in the moment instead of inflated into a personal best.</p></div>
            <span class="micro-label">ON-DEVICE</span>
          </article>
          <article>
            <span class="f-num">03</span>
            <div><h3>Fair matchmaking</h3><p>You're paired on recent verified performance, not age, weight, or how often you post. Close duels are the only duels worth logging.</p></div>
            <span class="micro-label">MATCHMAKING</span>
          </article>
          <article>
            <span class="f-num">04</span>
            <div><h3>Stakes, agreed upfront</h3><p>Set what the loser owes before the countdown. The default is ten extra reps — enough to matter, not enough to ruin your week.</p></div>
            <span class="micro-label">PRE-DUEL</span>
          </article>
          <article>
            <span class="f-num">05</span>
            <div><h3>Streaks</h3><p>One duel a day keeps the chain alive. It resets at one when you miss, which is a very effective way to make you come back.</p></div>
            <span class="micro-label">DAILY</span>
          </article>
          <article>
            <span class="f-num">06</span>
            <div><h3>One board, everyone on it</h3><p>Weekly and season rankings, filterable by region. It updates the moment a duel ends, not in a batch overnight.</p></div>
            <span class="micro-label">LEADERBOARD</span>
          </article>
          <article>
            <span class="f-num">07</span>
            <div><h3>Rep log</h3><p>Every set has a timestamped list of clean and flagged reps, with the exact moment form slipped.</p></div>
            <span class="micro-label">HISTORY</span>
          </article>
          <article>
            <span class="f-num">08</span>
            <div><h3>Your data, exported</h3><p>Download your entire duel history as CSV. If you want to run your own spreadsheet, nothing stops you.</p></div>
            <span class="micro-label">CSV</span>
          </article>
        </div>
      </div>
    </section>

    <section class="section paper-dark">
      <div class="section-index" data-parallax="-0.045" aria-hidden="true">03</div>
      <div class="container split-intro rise">
        <div>
          <div class="section-label light">§ 03 / THE DETAIL THAT MATTERS</div>
          <h2 class="big">It works without<br>an internet connection.</h2>
        </div>
        <div class="split-body">
          <p class="lede">Form tracking runs on the phone. A duel keeps counting in a basement, on a plane, or anywhere else the signal disappears.</p>
          <p>Results sync when you're back online — with their original timestamps intact, so the board can't tell the difference.</p>
          <a class="text-link light" href="how-it-works.html">See the rules <span aria-hidden="true">→</span></a>
        </div>
      </div>
    </section>
""",
}

BOARD_WEEK = [
    ("01", "AR", "Alex Rivera", "TOKYO", "92%", "1,284", "14"),
    ("02", "JD", "Jordan Lee", "AUSTIN", "88%", "1,196", "9"),
    ("03", "MK", "Marcus Kane", "LONDON", "85%", "1,140", "21"),
    ("04", "NP", "Nina Park", "SEOUL", "82%", "1,088", "6"),
    ("05", "SO", "Sam Okafor", "LAGOS", "79%", "1,042", "11"),
    ("06", "LT", "Lena Torres", "MADRID", "77%", "998", "4"),
    ("07", "DH", "Dev Hart", "TORONTO", "74%", "954", "8"),
    ("08", "YW", "Yuki Watanabe", "OSAKA", "71%", "911", "3"),
]

BOARD_ALL = [
    ("01", "MK", "Marcus Kane", "LONDON", "94%", "48,920", "21"),
    ("02", "AR", "Alex Rivera", "TOKYO", "91%", "46,315", "14"),
    ("03", "NP", "Nina Park", "SEOUL", "89%", "44,870", "6"),
    ("04", "JD", "Jordan Lee", "AUSTIN", "86%", "42,560", "9"),
    ("05", "SO", "Sam Okafor", "LAGOS", "83%", "40,105", "11"),
    ("06", "LT", "Lena Torres", "MADRID", "80%", "37,440", "4"),
    ("07", "DH", "Dev Hart", "TORONTO", "78%", "35,802", "8"),
    ("08", "YW", "Yuki Watanabe", "OSAKA", "75%", "33,190", "3"),
]


def board_rows(rows, period):
    return "\n".join(
        f'          <div class="board-row" data-period="{period}">'
        f'<span class="rank {rank_class}">{rank}</span>'
        f'<span class="who"><b>{initials}</b>{name} <small>{city}</small></span>'
        f'<span class="mono">{win}</span><span class="mono">{streak}</span><span class="num">{reps}</span></div>'
        for rank, initials, name, city, win, reps, streak in rows
        for rank_class in ["first" if rank == "01" else "second" if rank == "02" else "third" if rank == "03" else ""]
    )


PAGES["leaderboard.html"] = {
    "title": "Leaderboard",
    "desc": "Season 01 RepDuels leaderboard. Weekly and all-time standings, updated as duels finish.",
    "body": f"""
    <section class="page-hero">
      <div class="container page-hero-inner">
        <div class="page-hero-copy rise">
          <div class="section-label">§ 01 / THE BOARD</div>
          <h1 class="page-title">See you<br>up there.</h1>
          <p class="lede wide">Season 01 standings. Every row is verified reps from finished duels, updated as they come in.</p>
          <div class="hero-meta"><span>VERIFIED REPS</span><span>WIN %</span><span>STREAK</span></div>
        </div>
{page_aside("03", [("ATHLETES", "12,483"), ("NEXT RESET", "MON 00:00"), ("SEASON", "01")], "Verified reps decide your position. Win rate breaks ties. Flagged reps never count.")}
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="rise">
          <div class="board-toolbar">
            <div class="tabs" role="tablist" aria-label="Leaderboard period">
              <button class="tab active" role="tab" aria-selected="true" data-tab="week">This week</button>
              <button class="tab" role="tab" aria-selected="false" data-tab="all">All time</button>
            </div>
            <span class="toolbar-note">8 of 12,483 ranked athletes shown</span>
          </div>
          <div class="board board-full">
            <div class="board-head"><span># / ATHLETE</span><span>WIN %</span><span>STREAK</span><span>REPS</span></div>
{board_rows(BOARD_WEEK, "week")}
{board_rows(BOARD_ALL, "all")}
          </div>
        </div>
        <p class="board-note rise">Board resets Monday 00:00 UTC. Season board closes at the end of Season 01 — your reps carry over, your rank doesn't.</p>
      </div>
    </section>

    <section class="section paper-dark">
      <div class="section-index" data-parallax="-0.045" aria-hidden="true">02</div>
      <div class="container split-intro rise">
        <div>
          <div class="section-label light">§ 02 / HOW RANK WORKS</div>
          <h2 class="big">Reps,<br>not vibes.</h2>
        </div>
        <div class="split-body">
          <p class="lede">Verified reps decide your position. Win rate breaks ties. Difficulty of opponents breaks ties after that.</p>
          <div class="fact-list">
            <div><span>WEEKLY</span><p>Fresh board every Monday, midnight UTC.</p></div>
            <div><span>SEASON</span><p>Runs for twelve weeks, then resets with a new badge.</p></div>
            <div><span>FAIR PLAY</span><p>Flagged reps don't count toward rank. Ever.</p></div>
          </div>
        </div>
      </div>
    </section>
""",
}

PAGES["pricing.html"] = {
    "title": "Pricing",
    "desc": "RepDuels pricing: free to start, Pro for unlimited duels, Elite for tournaments and form review.",
    "body": f"""
    <section class="page-hero">
      <div class="container page-hero-inner">
        <div class="page-hero-copy rise">
          <div class="section-label">§ 01 / PRICING</div>
          <h1 class="page-title">Pay for<br>what you use.</h1>
          <p class="lede wide">Free gets you into a duel. Pro removes the limits. Elite is for people who treat this like a sport.</p>
          <div class="hero-meta"><span>NO CONTRACTS</span><span>CANCEL ANYTIME</span><span>YEARLY −25%</span></div>
          <div class="billing-toggle" role="group" aria-label="Billing period">
            <button class="billing-btn active" data-cycle="monthly">Monthly</button>
            <button class="billing-btn" data-cycle="annual">Yearly <span class="save-badge">−25%</span></button>
          </div>
        </div>
{page_aside("04", [("FREE", "₹0"), ("PRO", "₹19/wk"), ("ELITE", "₹49/wk")], "Yearly plans are billed once. Your account, reps, and history stay yours forever.")}
      </div>
    </section>

    <section class="section section-tight">
      <div class="container">
        <div class="rise">
          <div class="section-label">§ 02 / PLANS</div>
        </div>
        <div class="price-grid rise">
          <article class="price-card">
            <span class="price-tag">FREE</span>
            <p class="price-for">For trying it out.</p>
            <div class="price"><span class="currency">₹</span><strong class="amount" data-monthly="0" data-annual="0">0</strong><small>/ forever</small></div>
            <a class="btn btn-line btn-block" href="app.html">Start free <span aria-hidden="true">↗</span></a>
            <ul>
              <li>3 duels per week</li>
              <li>Manual rep counting</li>
              <li>Friend challenges</li>
              <li>Weekly leaderboard</li>
              <li>Basic rep history</li>
            </ul>
          </article>
          <article class="price-card featured">
            <div class="featured-badge">MOST PICKED</div>
            <span class="price-tag">PRO</span>
            <p class="price-for">For showing up regularly.</p>
            <div class="price"><span class="currency">₹</span><strong class="amount" data-monthly="499" data-annual="374">19</strong><small class="period">/ week</small></div>
            <a class="btn btn-primary btn-block" href="app.html">Get Pro <span aria-hidden="true">↗</span></a>
            <ul>
              <li>Unlimited duels</li>
              <li>On-device form verification</li>
              <li>Global leaderboard</li>
              <li>Fair matchmaking</li>
              <li>Duel stakes</li>
              <li>Full rep log</li>
            </ul>
          </article>
          <article class="price-card">
            <span class="price-tag">ELITE</span>
            <p class="price-for">For treating it like a sport.</p>
            <div class="price"><span class="currency">₹</span><strong class="amount" data-monthly="999" data-annual="749">49</strong><small class="period">/ week</small></div>
            <a class="btn btn-line btn-block" href="app.html">Get Elite <span aria-hidden="true">↗</span></a>
            <ul>
              <li>Everything in Pro</li>
              <li>Season tournaments</li>
              <li>Priority matchmaking</li>
              <li>Monthly form review</li>
              <li>Elite season badge</li>
              <li>CSV data export</li>
            </ul>
          </article>
        </div>
        <p class="fineprint rise">Yearly plans are billed once. Cancel in two taps — your reps and history stay yours.</p>
      </div>
    </section>

    <section class="section section-tight">
      <div class="container">
        <div class="rise">
          <div class="section-label">§ 03 / LINE BY LINE</div>
          <h2 class="big">The full comparison.</h2>
        </div>
        <div class="table-wrap rise">
          <table class="compare-table">
            <thead><tr><th></th><th>FREE</th><th>PRO</th><th>ELITE</th></tr></thead>
            <tbody>
              <tr><td>Duels per week</td><td>3</td><td>Unlimited</td><td>Unlimited</td></tr>
              <tr><td>Form verification</td><td>—</td><td>✓</td><td>✓</td></tr>
              <tr><td>Friend challenges</td><td>✓</td><td>✓</td><td>✓</td></tr>
              <tr><td>Global matchmaking</td><td>—</td><td>✓</td><td>Priority</td></tr>
              <tr><td>Global leaderboard</td><td>Weekly only</td><td>✓</td><td>✓</td></tr>
              <tr><td>Duel stakes</td><td>—</td><td>✓</td><td>✓</td></tr>
              <tr><td>Timestamped rep log</td><td>Basic</td><td>Full</td><td>Full</td></tr>
              <tr><td>Season tournaments</td><td>—</td><td>—</td><td>✓</td></tr>
              <tr><td>Monthly form review</td><td>—</td><td>—</td><td>✓</td></tr>
              <tr><td>CSV export</td><td>—</td><td>—</td><td>✓</td></tr>
            </tbody>
          </table>
        </div>
        <p class="fineprint rise">Still deciding? <a href="faq.html">The FAQ answers the boring questions.</a></p>
      </div>
    </section>
""",
}

PAGES["faq.html"] = {
    "title": "FAQ",
    "desc": "Answers about RepDuels duels, form tracking, accounts, billing, and data.",
    "body": f"""
    <section class="page-hero">
      <div class="container page-hero-inner">
        <div class="page-hero-copy rise">
          <div class="section-label">§ 01 / FAQ</div>
          <h1 class="page-title">Questions,<br>answered.</h1>
          <p class="lede wide">The things people actually ask before their first duel. If yours isn't here, write to us.</p>
          <div class="hero-meta"><span>DUELS</span><span>FORM &amp; COUNTING</span><span>ACCOUNT &amp; BILLING</span></div>
        </div>
{page_aside("05", [("CATEGORIES", "04"), ("ANSWERS", "14"), ("REPLY", "<1 DAY")], "A human answers every email. Usually before the next duel.")}
      </div>
    </section>

    <section class="section">
      <div class="container faq-layout rise">
        <div class="faq-group">
          <h2>Duels</h2>
          <div class="faq-item open">
            <button class="faq-q" aria-expanded="true">How long is a duel?<span class="faq-icon"></span></button>
            <div class="faq-a"><p>Setup takes about a minute. The default clock is 90 seconds, and most duels finish in under three minutes including the countdown and result screen.</p></div>
          </div>
          <div class="faq-item">
            <button class="faq-q" aria-expanded="false">Can I duel someone in another city?<span class="faq-icon"></span></button>
            <div class="faq-a"><p>Yes. Duels are simultaneous but not in-person — both of you see the other's live count. If you're in the same room, split-screen mode puts both counts on one device.</p></div>
          </div>
          <div class="faq-item">
            <button class="faq-q" aria-expanded="false">What happens if we tie?<span class="faq-icon"></span></button>
            <div class="faq-a"><p>Higher clean-rep percentage wins a tie. If that's identical too, the app offers a rematch. No coin flips.</p></div>
          </div>
          <div class="faq-item">
            <button class="faq-q" aria-expanded="false">Can I rematch the same person?<span class="faq-icon"></span></button>
            <div class="faq-a"><p>Yes, immediately. Rematches keep the previous score on screen so you can see what changed.</p></div>
          </div>
        </div>

        <div class="faq-group">
          <h2>Form & counting</h2>
          <div class="faq-item">
            <button class="faq-q" aria-expanded="false">How does form verification work?<span class="faq-icon"></span></button>
            <div class="faq-a"><p>Your camera tracks depth, elbow lockout, and hip position on-device. A rep only ticks when all three pass. Failures are flagged in the rep log with a timestamp.</p></div>
          </div>
          <div class="faq-item">
            <button class="faq-q" aria-expanded="false">Do I need internet during a duel?<span class="faq-icon"></span></button>
            <div class="faq-a"><p>No. Counting and verification run locally. Results sync with their original timestamps once you're back online.</p></div>
          </div>
          <div class="faq-item">
            <button class="faq-q" aria-expanded="false">What if my camera is bad?<span class="faq-icon"></span></button>
            <div class="faq-a"><p>The app checks framing before the countdown and asks you to adjust. If it can't see enough to verify form, it won't claim the reps are verified — you can still duel in manual mode on the free tier.</p></div>
          </div>
          <div class="faq-item">
            <button class="faq-q" aria-expanded="false">Which pushup variations count?<span class="faq-icon"></span></button>
            <div class="faq-a"><p>Standard and wide-grip pushups are supported right now. Diamond, decline, and clap variations are on the roadmap.</p></div>
          </div>
        </div>

        <div class="faq-group">
          <h2>Account & billing</h2>
          <div class="faq-item">
            <button class="faq-q" aria-expanded="false">Do I need any equipment?<span class="faq-icon"></span></button>
            <div class="faq-a"><p>A phone and a bit of floor. No wearable, no mat, no gym membership.</p></div>
          </div>
          <div class="faq-item">
            <button class="faq-q" aria-expanded="false">What happens when I cancel Pro?<span class="faq-icon"></span></button>
            <div class="faq-a"><p>You keep your account, streaks, and history. At the end of the billing period you return to Free limits. Nothing is deleted.</p></div>
          </div>
          <div class="faq-item">
            <button class="faq-q" aria-expanded="false">Can I get my data out?<span class="faq-icon"></span></button>
            <div class="faq-a"><p>Yes. Elite includes CSV export of your full duel history. On other tiers, email us and we'll send it over.</p></div>
          </div>
        </div>

        <div class="faq-group">
          <h2>Still stuck?</h2>
          <p class="faq-contact">Write to <a href="mailto:hello@repduels.app">hello@repduels.app</a>. A human answers, usually within a day.</p>
          <a class="text-link" href="how-it-works.html">Read the duel rules instead <span aria-hidden="true">→</span></a>
        </div>
      </div>
    </section>
""",
}

PAGES["app.html"] = {
    "title": "Get the app",
    "desc": "Get RepDuels on iOS or Android. Private beta, opening in waves.",
    "body": f"""
    <section class="page-hero">
      <div class="container page-hero-inner">
        <div class="page-hero-copy rise">
          <div class="section-label">§ 01 / GET THE APP</div>
          <h1 class="page-title">Get in<br>the arena.</h1>
          <p class="lede wide">RepDuels is rolling out in waves. Leave your email and we'll send your invite when your spot opens.</p>
          <div class="hero-meta"><span>INVITE ONLY</span><span>ONE EMAIL</span><span>NO SPAM</span></div>
          <form class="signup-form" id="signupForm" novalidate>
            <label class="sr-only" for="email">Email address</label>
            <input id="email" name="email" type="email" placeholder="you@email.com" autocomplete="email" required />
            <button class="btn btn-primary btn-lg" type="submit">Request an invite <span aria-hidden="true">↗</span></button>
          </form>
          <p class="form-note" id="formNote">No spam. One email when your spot opens.</p>
          <div class="store-buttons">
            <span class="store">App Store</span>
            <span class="store">Google Play</span>
          </div>
        </div>
{page_aside("06", [("iOS", "16+"), ("ANDROID", "12+"), ("BETA", "WAVE 03")], "The first duel defaults to 50 reps in 90 seconds. Bring a phone and a bit of floor.")}
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="rise">
          <div class="section-label">§ 02 / AFTER YOU JOIN</div>
        </div>
        <div class="steps three rise">
          <div class="step"><span class="step-num">01</span><h3>Set your baseline</h3><p>One untimed set so matchmaking has a starting point. Nothing is scored, nobody sees it.</p></div>
          <div class="step"><span class="step-num">02</span><h3>Get matched</h3><p>We find someone at your level. First duel defaults to 50 reps in 90 seconds.</p></div>
          <div class="step"><span class="step-num">03</span><h3>Go again tomorrow</h3><p>That's the whole trick. One duel a day is enough to keep the streak and the board moving.</p></div>
        </div>
      </div>
    </section>

    <section class="section paper-dark">
      <div class="section-index" data-parallax="-0.045" aria-hidden="true">03</div>
      <div class="container split-intro rise">
        <div>
          <div class="section-label light">§ 03 / BEFORE YOU ASK</div>
          <h2 class="big">Yes, it works<br>offline.</h2>
        </div>
        <div class="split-body">
          <p class="lede">Form tracking runs on your phone, so basements, planes, and bad reception are fine. Results sync later with their original timestamps.</p>
          <a class="text-link light" href="faq.html">All the answers <span aria-hidden="true">→</span></a>
        </div>
      </div>
    </section>
""",
}


def build_page(filename, page):
    return head(page["title"], page["desc"]) + nav(filename) + page["body"] + FOOTER


def main():
    for filename, page in PAGES.items():
        (ROOT / filename).write_text(build_page(filename, page), encoding="utf-8")
        print(f"wrote {filename}")


if __name__ == "__main__":
    main()
