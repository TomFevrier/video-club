<script>
  // A page that doesn't exist (or another error): a line from a film, in the page language, and the way back.
  // The build writes it as 404.html (svelte.config.js), which Netlify sends for any unknown address.
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { base, resolve } from '$app/paths';
  import Quote from '$lib/components/Quote.svelte';
  import { LOST, pick } from '$lib/quotes.js';

  const T = {
    en: {
      lost: 'Page not found',
      error: 'Error',
      wrong: 'Something went wrong.',
      back: 'Back to the collection'
    },
    fr: {
      lost: 'Page introuvable',
      error: 'Erreur',
      wrong: 'Quelque chose s’est mal passé.',
      back: 'Retour à la collection'
    }
  };

  // drawn in the browser, as is the language: under …/fr/ (or ?lang=fr), else the browser's
  let lang = $state('en');
  let quote = $state(LOST[0]);
  onMount(() => {
    const asked = new URLSearchParams(location.search).get('lang');
    const browser = (navigator.languages ?? [navigator.language]).map((l) => l.slice(0, 2));
    lang =
      asked === 'fr' || asked === 'en'
        ? asked
        : location.pathname.startsWith(`${base}/fr`)
          ? 'fr'
          : (browser.find((l) => l === 'fr' || l === 'en') ?? 'en');
    document.documentElement.lang = lang;
    quote = pick(LOST);
  });
  const t = $derived(T[lang]);
  const lost = $derived(page.status === 404);
</script>

<svelte:head>
  <title>{lost ? t.lost : t.error} · Video Club</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<main>
  <!-- a cinema marquee, its lights blinking: the show is cancelled -->
  <p class="kicker">
    <i class="rule"></i>
    {lost ? t.lost : t.error}
    <i class="rule"></i>
  </p>
  <div class="marquee">
    <p class="code" aria-hidden="true">{page.status}</p>
  </div>
  <Quote {quote} {lang} big />
  {#if !lost}<p class="what">{t.wrong}</p>{/if}
  <a class="back" href={lang === 'fr' ? resolve('/fr/') : resolve('/')}>{t.back}</a>
</main>

<style>
  main {
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 40px 20px 80px;
    text-align: center;
  }
  /* the header's marquee line: tracked capitals between two fading rules */
  .kicker {
    display: flex;
    align-items: center;
    gap: 12px;
    width: min(100%, 460px);
    margin: 0 0 18px;
    font: 700 13px/1 var(--sans);
    letter-spacing: 0.34em;
    text-indent: 0.34em; /* the last letter's tracking would push the text off-centre */
    text-transform: uppercase;
    color: var(--gold);
    white-space: nowrap;
  }
  .rule {
    flex: 1;
    height: 1px;
    background: linear-gradient(90deg, transparent, #eab62faa);
  }
  .rule:last-child {
    background: linear-gradient(270deg, transparent, #eab62faa);
  }
  @media (max-width: 520px) {
    .kicker {
      gap: 8px;
      letter-spacing: 0.2em;
      text-indent: 0.2em;
      font-size: 11.5px;
    }
  }
  .marquee {
    --bulb: radial-gradient(circle, var(--gold) 0 2.5px, transparent 3.5px);
    padding: 40px 48px;
    border: 2px solid var(--line-hi);
    border-radius: 14px;
    background:
      var(--bulb) 0 0 / 18px 18px repeat-x,
      var(--bulb) 0 100% / 18px 18px repeat-x,
      linear-gradient(180deg, var(--card2), var(--card));
    background-origin: border-box;
    box-shadow:
      0 0 0 6px #0a0f24,
      0 0 0 7px var(--line),
      0 24px 60px #0008;
    animation: bulbs 1.2s steps(2) infinite;
  }
  /* the bulbs chase along the edges */
  @keyframes bulbs {
    to {
      background-position:
        18px 0,
        -18px 100%,
        0 0;
    }
  }
  .code {
    margin: 0;
    font: 700 clamp(88px, 20vw, 180px) / 1 var(--serif);
    /* the line's box trimmed to the figures (cap height to baseline): the same room above and below them */
    text-box: trim-both cap alphabetic;
    letter-spacing: -0.02em;
    font-variant-numeric: lining-nums; /* Playfair's old-style 4 would hang below the line */
    color: var(--gold);
    text-shadow:
      0 0 18px #eab62f66,
      0 0 2px #fff6;
    animation: flicker 4s linear infinite;
  }
  /* a tired neon */
  @keyframes flicker {
    0%,
    18%,
    22%,
    25%,
    53%,
    57%,
    100% {
      opacity: 1;
    }
    20%,
    24%,
    55% {
      opacity: 0.35;
    }
  }
  main :global(figure) {
    max-width: 720px;
    margin: 36px 0 28px;
  }
  .what {
    margin: 0 0 24px;
    color: var(--muted);
  }
  .back {
    padding: 10px 20px;
    border-radius: 999px;
    background: var(--red);
    border: 1px solid var(--red);
    color: #fff;
    font-weight: 700;
    text-decoration: none;
    transition: background 0.15s;
  }
  .back:hover {
    background: var(--red-hi);
  }
  @media (prefers-reduced-motion: reduce) {
    .marquee,
    .code {
      animation: none;
    }
  }
</style>
