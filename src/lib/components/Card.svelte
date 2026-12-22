<script>
  import TicketPlus from '@lucide/svelte/icons/ticket-plus';
  import TicketCheck from '@lucide/svelte/icons/ticket-check';
  import Heart from '@lucide/svelte/icons/heart';
  import ThumbsUp from '@lucide/svelte/icons/thumbs-up';
  import Play from '@lucide/svelte/icons/play';
  import Eye from '@lucide/svelte/icons/eye';
  import Check from '@lucide/svelte/icons/check';
  import Poster from './Poster.svelte';
  import { app } from '$lib/state.svelte.js';

  let { movie, i = 0 } = $props();
  const picked = $derived(app.isPicked(movie));
  const watched = $derived(app.isWatched(movie));
  const bulk = $derived(app.bulkMode);
  const chosen = $derived(app.isBulk(movie));

  // Touch screens: a long press chooses the film (and starts the mode), then taps choose or drop others. The finger
  // lifting after a long press would also click the poster: `swallow` eats that one click.
  const LONG_PRESS_MS = 450;
  let timer = null;
  let swallow = false;
  let origin = [0, 0];
  const cancel = () => {
    clearTimeout(timer);
    timer = null;
  };
  function press(e) {
    swallow = false;
    if (e.pointerType !== 'touch' || app.bulkMode) return;
    origin = [e.clientX, e.clientY];
    timer = setTimeout(() => {
      timer = null;
      swallow = true;
      navigator.vibrate?.(12);
      app.startBulk(movie);
    }, LONG_PRESS_MS);
  }
  const drift = (e) =>
    timer && Math.hypot(e.clientX - origin[0], e.clientY - origin[1]) > 10 && cancel();
  function open() {
    if (swallow) swallow = false;
    else if (app.bulkMode) app.toggleBulk(movie);
    else app.detail = movie;
  }
  // the long press would otherwise open the browser's menu (image actions, copy…)
  const noMenu = (e) => matchMedia('(hover: none)').matches && e.preventDefault();
  $effect(() => cancel);
  // Mouse only: the hovered card tilts towards the pointer, and a light (and its gold edge) follows it. Its own
  // handler, its own box: one card measured per move, at most once a frame.
  let tiltFrame = 0;
  function tilt(e) {
    if (e.pointerType !== 'mouse' || tiltFrame) return;
    const el = e.currentTarget;
    const { clientX, clientY } = e;
    tiltFrame = requestAnimationFrame(() => {
      tiltFrame = 0;
      const r = el.getBoundingClientRect();
      const x = (clientX - r.left) / r.width - 0.5;
      const y = (clientY - r.top) / r.height - 0.5;
      el.style.setProperty('--rx', `${(-y * 5).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${(x * 6).toFixed(2)}deg`);
      el.style.setProperty('--gx', `${((x + 0.5) * 100).toFixed(1)}%`);
      el.style.setProperty('--gy', `${((y + 0.5) * 100).toFixed(1)}%`);
    });
  }
  function untilt(e) {
    cancelAnimationFrame(tiltFrame);
    tiltFrame = 0;
    for (const v of ['--rx', '--ry', '--gx', '--gy']) e.currentTarget.style.removeProperty(v);
  }
  // the little pop when a film joins the pile or is marked as watched: on the click only, never when the grid loads
  let bump = $state(null);
  let bumpTimer;
  const pop = (which) => {
    clearTimeout(bumpTimer);
    bump = which;
    bumpTimer = setTimeout(() => (bump = null), 450);
  };
  $effect(() => () => clearTimeout(bumpTimer));
  const title = $derived(app.title(movie));
  const meta = $derived(
    [movie.year, movie.runtime && app.fmt.duration(movie.runtime)].filter(Boolean).join(' · ')
  );
</script>

<!-- Just the poster and its ticket; the rest slides in on hover (or keyboard focus), as in the first version.
     Touch screens have no hover: a tap opens the details. -->
<article
  class="film"
  id="m{movie.id}"
  class:picked
  class:bulk
  class:chosen
  class:flash={app.highlight === movie.id}
  class:enter={i < 40}
  style:--i={i < 40 ? i : null}
  onpointermove={tilt}
  onpointerleave={untilt}
>
  <button
    class="open"
    onclick={open}
    onpointerdown={press}
    onpointermove={drift}
    onpointerup={cancel}
    onpointercancel={cancel}
    oncontextmenu={noMenu}
    aria-pressed={bulk ? chosen : undefined}
    aria-label={bulk ? app.t('card.select', { title }) : app.t('card.open', { title })}
  >
    <Poster film={movie} />
    {#if bulk}
      <span class="check" aria-hidden="true">
        {#if chosen}<Check size={15} strokeWidth={3} />{/if}
      </span>
    {/if}
    <span class="veil" aria-hidden="true">
      <span class="pills">
        {#each movie.formats as f (f)}
          <span class="pill" class:k4={f === '4K'}>{f}</span>
        {/each}
        {#if movie.plex}
          <span class="pill"><Play size={9} fill="currentColor" />Plex</span>
        {/if}
      </span>
      <span class="info">
        <span class="title">
          {title}
          {#if movie.tier === 'fave'}
            <span class="tier fave">
              <Heart size={12} fill="currentColor" />
            </span>
          {:else if movie.tier === 'recommended'}
            <span class="tier rec">
              <ThumbsUp size={12} />
            </span>
          {/if}
        </span>
        <span class="meta">{meta}</span>
        {#if movie.directors.length}
          <span class="meta dir">{movie.directors.join(', ')}</span>
        {/if}
      </span>
    </span>
  </button>

  <button
    class="pick"
    aria-pressed={picked}
    class:bump={bump === 'pick'}
    onclick={() => (app.toggle(movie), pop('pick'))}
    aria-label="{picked ? app.t('card.remove') : app.t('card.add')}{app.t('colon')} {title}"
    title={picked ? app.t('card.remove') : app.t('card.add')}
  >
    {#if picked}
      <TicketCheck size={19} />
    {:else}
      <TicketPlus size={19} />
    {/if}
  </button>

  <button
    class="seen"
    aria-pressed={watched}
    class:bump={bump === 'seen'}
    onclick={() => (app.toggleWatched(movie), pop('seen'))}
    aria-label="{watched ? app.t('card.unwatched') : app.t('card.watched')}{app.t('colon')} {title}"
    title={watched ? app.t('card.unwatched') : app.t('card.watched')}
  >
    <Eye size={17} />
  </button>
</article>

<style>
  .film {
    position: relative;
    cursor: pointer; /* the whole card reacts to hover; the poster button covers it */
    min-width: 0;
    border-radius: 8px;
    box-shadow: 0 4px 14px #0007;
    outline: 2px solid transparent;
    outline-offset: 2px;
    transition:
      outline-color 0.18s,
      transform 0.18s ease-out,
      box-shadow 0.18s;
  }
  /* The first rows rise in as the grid appears (later cards are below the fold: they don't animate at all, so the
     browser never holds hundreds of animated layers at once). `backwards`, not `both`: once played, the animation
     leaves nothing behind (a filled transform would keep each card in a compositing layer of its own). */
  .enter {
    animation: card-in 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) backwards;
    animation-delay: calc(var(--i, 0) * 25ms);
  }
  @keyframes card-in {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
  }
  .bump {
    animation: pop 0.45s cubic-bezier(0.3, 1.6, 0.4, 1);
  }
  @keyframes pop {
    40% {
      transform: scale(1.18);
    }
  }
  /* the hovered card's gold edge, lit where the pointer is (--gx, --gy): the same ring as the panels' (app.css) */
  .film::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    padding: 1px;
    pointer-events: none;
    background: radial-gradient(
      circle at var(--gx, 50%) var(--gy, 50%),
      #eab62fcc,
      transparent 60%
    );
    -webkit-mask:
      linear-gradient(#000 0 0) content-box,
      linear-gradient(#000 0 0);
    -webkit-mask-composite: xor;
    mask:
      linear-gradient(#000 0 0) content-box exclude,
      linear-gradient(#000 0 0);
    opacity: 0;
    transition: opacity 0.25s;
  }
  .picked {
    outline-color: var(--gold);
  }
  .film:has(:focus-visible),
  .chosen {
    outline-color: #fff;
  }
  /* choosing several films: no buttons on the posters, a round mark top left (filled when chosen) */
  .bulk .pick,
  .bulk .seen {
    display: none;
  }
  .check {
    position: absolute;
    left: 6px;
    top: 6px;
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: #070b1c99;
    border: 2px solid #ffffffb3;
    color: #0a1030;
    pointer-events: none;
  }
  .chosen .check {
    background: #fff;
    border-color: #fff;
  }
  .chosen .open :global(.poster) {
    transform: scale(0.94);
  }
  @media (hover: none) {
    /* a long press must not select the text, show the image menu or start dragging the poster */
    .open {
      -webkit-touch-callout: none;
      -webkit-user-select: none;
      user-select: none;
    }
    .open :global(img) {
      pointer-events: none;
      -webkit-user-drag: none;
    }
  }
  .open {
    position: relative;
    display: block;
    width: 100%;
    /* a neutral ground: the card keeps its shape while its poster loads, or if it never does */
    aspect-ratio: 2 / 3;
    background: var(--card2);
    border: 0;
    padding: 0;
    color: inherit;
    text-align: left;
    border-radius: 8px;
    overflow: hidden;
  }
  /* a soft light on the poster, following the pointer (--gx, --gy set by tilt) */
  .open::after {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: radial-gradient(
      circle at var(--gx, 50%) var(--gy, 50%),
      #ffffff38,
      transparent 55%
    );
    opacity: 0;
    transition: opacity 0.25s;
  }
  .open :global(.poster) {
    border-radius: 0;
    transition:
      transform 0.35s cubic-bezier(0.3, 0.7, 0.2, 1),
      filter 0.35s;
  }

  /* the overlay: a dark gradient, pills sliding down from the top, the text up from the bottom */
  .veil {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 7px;
    background: linear-gradient(180deg, #04061acc 0%, #04061a33 30%, #04061a40 50%, #04061af2 100%);
    opacity: 0;
    transition: opacity 0.25s;
    pointer-events: none;
  }
  .pills {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    padding-right: 40px; /* the ticket */
    transform: translateY(-8px);
    transition: transform 0.3s cubic-bezier(0.3, 0.7, 0.2, 1);
  }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    background: #070b1ccc;
    border: 1px solid #ffffff2e;
    border-radius: 999px;
    padding: 1px 7px;
    font: 700 10.5px/1.5 var(--sans);
    letter-spacing: 0.03em;
    color: #fff;
  }
  .pill.k4 {
    color: var(--gold);
    border-color: #eab62f80;
  }
  .info {
    display: flex;
    flex-direction: column;
    gap: 2px;
    transform: translateY(10px);
    transition: transform 0.3s cubic-bezier(0.3, 0.7, 0.2, 1);
  }
  .title {
    font: 700 14px/1.2 var(--title);
    color: #fff;
    text-wrap: balance;
  }
  .tier {
    display: inline-block;
    vertical-align: -1px;
    margin-left: 2px;
  }
  .tier.fave {
    color: #ff7a7a;
  }
  .tier.rec {
    color: var(--gold);
  }
  .meta {
    font-size: 11.5px;
    line-height: 1.3;
    color: #d5daf0;
  }
  .dir {
    color: var(--muted);
    overflow: hidden;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
  }

  @media (hover: hover) {
    .film:hover {
      transform: perspective(800px) translateY(-3px) rotateX(var(--rx, 0deg))
        rotateY(var(--ry, 0deg));
      box-shadow: 0 14px 34px #000a;
    }
    .film:hover::after,
    .film:hover .open::after {
      opacity: 1;
    }
    .film:hover .open :global(.poster) {
      transform: scale(1.06);
      filter: brightness(0.75);
    }
    .film:hover .veil {
      opacity: 1;
    }
    .film:hover .pills,
    .film:hover .info {
      transform: none;
    }
  }
  .film:has(:focus-visible) .veil {
    opacity: 1;
  }
  .film:has(:focus-visible) .pills,
  .film:has(:focus-visible) .info {
    transform: none;
  }

  /* the round buttons: no backdrop blur, a near-opaque ground instead. A blur on each of them made two compositing
     layers per card (1,500 with the whole collection shown), and Chrome dropped tiles on large grids */
  .pick {
    position: absolute;
    right: 6px;
    top: 6px;
    display: grid;
    place-items: center;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: #070b1ce6;
    border: 1px solid #ffffff40;
    color: #fff;
    transition:
      background 0.15s,
      color 0.15s,
      border-color 0.15s,
      transform 0.15s;
  }
  .pick:hover {
    transform: scale(1.08);
    border-color: var(--gold);
  }
  .pick[aria-pressed='true'] {
    background: var(--gold);
    border-color: var(--gold);
    color: #1b1400;
  }

  /* under the ticket, shown with the veil (hover/focus), watched or not: the "seen" filter is there to sort them out */
  .seen {
    position: absolute;
    right: 6px;
    top: 46px;
    display: grid;
    place-items: center;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: #070b1ce6;
    border: 1px solid #ffffff40;
    color: #fff;
    transition:
      opacity 0.2s,
      background 0.15s,
      color 0.15s,
      border-color 0.15s,
      transform 0.15s;
  }
  .seen:hover {
    transform: scale(1.08);
    border-color: var(--gold);
  }
  .seen[aria-pressed='true'] {
    background: #ffffff40;
    border-color: #ffffff80;
  }
  /* touch screens: no button on the poster (less busy); the details have the toggle */
  @media (hover: none) {
    .seen {
      display: none;
    }
  }
  @media (hover: hover) {
    .seen {
      opacity: 0;
    }
    .film:hover .seen,
    .film:has(:focus-visible) .seen {
      opacity: 1;
    }
  }

  .flash {
    animation: flash 0.7s ease-in-out 2;
  }
  @keyframes flash {
    50% {
      outline-color: var(--gold);
      transform: scale(1.04);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .film,
    .enter,
    .bump,
    .flash,
    .veil,
    .pills,
    .info,
    .open :global(.poster) {
      transition: none;
      animation: none;
    }
    .flash {
      outline-color: var(--gold);
    }
  }
</style>
