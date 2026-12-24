<script>
  import { untrack } from 'svelte';
  import Search from '@lucide/svelte/icons/search';
  import X from '@lucide/svelte/icons/x';
  import FunnelX from '@lucide/svelte/icons/funnel-x';
  import Heart from '@lucide/svelte/icons/heart';
  import ThumbsUp from '@lucide/svelte/icons/thumbs-up';
  import Play from '@lucide/svelte/icons/play';
  import EyeOff from '@lucide/svelte/icons/eye-off';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import SlidersHorizontal from '@lucide/svelte/icons/sliders-horizontal';
  import Tools from './Tools.svelte';
  import {
    app,
    FORMATS,
    genres,
    decades,
    sagas,
    distributors,
    countries,
    otherLanguages
  } from '$lib/state.svelte.js';
  import Menu from './Menu.svelte';
  import SegmentedButton from './SegmentedButton.svelte';
  import Flag from './Flag.svelte';
  import ClearableSelect from './ClearableSelect.svelte';

  const languages = ['all', 'en', 'fr', 'other'];
  const subs = ['any', 'en', 'fr', 'none'];
  const picks = ['all', 'recommended', 'fave'];
  // French writes language names in lower case: capitalise them for buttons
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const languageLabel = (v) =>
    v === 'all'
      ? app.t('filter.allFem') // "Toutes" les langues
      : v === 'other'
        ? app.t('lang.other')
        : cap(app.languageName(v));
  const subsLabel = (v) =>
    v === 'any'
      ? app.t('filter.any')
      : v === 'none'
        ? app.t('subs.none')
        : cap(app.languageName(v));
  // "Other" opens a list: every language but English and French (or all of them), with its flag
  const KNOWN = ['all', 'en', 'fr', 'other'];
  const otherCode = $derived(!KNOWN.includes(app.language));
  const langSeg = $derived(otherCode ? 'other' : app.language);
  let langMenu = $state(false);
  let langEl = $state();
  const languageItems = $derived([
    { value: 'other', label: app.t('filter.allFem') },
    ...otherLanguages.map((l) => ({
      value: l.code,
      label: cap(app.languageName(l.code)),
      flag: l.code,
      note: l.count
    }))
  ]);
  const pickLanguage = (code) => {
    app.language = code;
    langMenu = false;
  };
  // Each select lists the choices that still have films under the OTHER active filters, with their count (the one
  // chosen stays listed, even at 0, so the pill never loses its label).
  const choices = (facet, all, make, current) =>
    all
      .map((v) => ({ ...make(v), note: app.facets[facet][v] ?? 0 }))
      .filter((o) => o.note > 0 || o.value === current);
  const genreOptions = $derived(
    choices('genre', genres, (g) => ({ value: g, label: app.genreName(g) }), app.genre)
  );
  const decadeOptions = $derived(
    choices('decade', decades.map(String), (d) => ({ value: d, label: `${d}s` }), app.decade)
  );
  const countryOptions = $derived(
    choices(
      'country',
      countries,
      (c) => ({ value: c, label: app.countryName(c), flag: `c-${c}` }),
      app.country
    ).sort((a, b) => a.label.localeCompare(b.label, app.lang, { sensitivity: 'base' }))
  );
  const distributorOptions = $derived(
    choices('distributor', distributors, (p) => ({ value: p, label: p }), app.distributor)
  );
  const seenOptions = ['all', 'unwatched'];
  const seenLabel = (v) => app.t(v === 'all' ? 'filter.all' : 'filter.unwatched');
  const picksLabel = (v) => (v === 'all' ? app.t('filter.all') : app.t(`picks.${v}`));
  const sagaList = $derived(
    [...sagas].sort((a, b) => a.name[app.lang].localeCompare(b.name[app.lang], app.lang))
  );
  const sagaOptions = $derived(
    choices(
      'saga',
      sagaList.map((s) => s.id),
      (id) => ({ value: id, label: app.sagaName(id) }),
      app.saga
    )
  );

  // The search row (the bar) sticks to the top of the window; the filters (the panel) sit under it in the page and simply
  // scroll away beneath it. How much of the panel has gone, from 0 to 1, drives the rest frame by frame, with the scroll
  // itself rather than a timed animation: over the first 60% the search field shrinks, then the tools (size, sort,
  // surprise, the filters button) fade in at its right end. Scrolling back up plays it backwards. Once the panel is all
  // gone (folded), the filters button opens it again as a dropdown over the films.
  let sentinel = $state();
  let stuck = $state(false); // the bar has reached the top of the window: square top corners
  $effect(() => {
    const io = new IntersectionObserver(([e]) => (stuck = !e.isIntersecting));
    io.observe(sentinel);
    return () => io.disconnect();
  });

  let phone = $state(false);
  $effect(() => {
    const mq = matchMedia('(max-width: 700px)');
    const sync = () => (phone = mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  });

  let bar = $state();
  let slot = $state(); // the panel's place in the page (kept at its height while the panel drops down)
  let panel = $state();
  let extrasWidth = $state(0);
  let fold = $state(false); // the panel has scrolled away entirely
  let shown = $state(false); // the tools are visible enough to be used
  const popped = $derived(fold && app.filtersOpen);
  let slotHeight = $state(0);
  $effect(() => {
    app.barFolded = shown && !phone; // the copy of the tools above the grid steps aside
    return () => (app.barFolded = false);
  });
  $effect(() => {
    if (!fold) app.filtersOpen = false; // back in the page: no dropdown
  });

  // Measures, then writes: one layout per frame. --p is set on the bar directly (no reactive state on every frame).
  function measure() {
    if (!bar || !slot) return;
    const b = bar.getBoundingClientRect();
    const s = slot.getBoundingClientRect();
    const p = s.height ? Math.min(1, Math.max(0, (b.bottom - s.top) / s.height)) : 1;
    bar.style.setProperty('--p', p.toFixed(4));
    // what is left of the panel under the bar: the bar's bottom corners round off only as the panel's own (18px) come up
    bar.style.setProperty('--remain', `${Math.max(0, s.bottom - b.bottom)}px`);
    // The filters fade out as they come up to the bar, from the top down: a soft band (BAND px, about half the panel,
    // 64 to 120) sits just under the bar's edge, so what reaches the edge is already gone, and the last row fades as the
    // panel ends. At rest the band is above the panel (nothing faded); it moves into place over the first BAND/2 px.
    const BAND = Math.min(120, Math.max(64, s.height * 0.45));
    const hidden = Math.min(s.height, Math.max(0, b.bottom - s.top));
    panel?.style.setProperty('--fade', `${hidden - BAND + Math.min(BAND, 2 * hidden)}px`);
    panel?.style.setProperty('--band', `${BAND}px`);
    panel?.style.setProperty('--bar-left', `${b.left}px`);
    panel?.style.setProperty('--bar-width', `${b.width}px`);
    panel?.style.setProperty('--bar-bottom', `${b.bottom}px`);
    if (!popped) slotHeight = s.height;
    fold = p > 0.995;
    shown = p > 0.6;
  }
  let frame = 0;
  const schedule = () => (frame ||= requestAnimationFrame(() => ((frame = 0), measure())));
  $effect(() => {
    untrack(measure); // it reads and writes `fold`: the effect must not re-run (and re-observe) on that
    const ro = new ResizeObserver(schedule); // the panel grows ("more filters"), the window resizes
    ro.observe(slot);
    ro.observe(bar);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
    };
  });

  // the dropdown folds away again once the page is scrolled down a little
  let anchor = 0;
  function onscroll() {
    schedule();
    const y = window.scrollY;
    if (y < anchor || !app.filtersOpen) anchor = y;
    else if (y - anchor > 48 && fold) app.filtersOpen = false;
  }
</script>

<svelte:window
  {onscroll}
  onpointerdown={(e) =>
    langMenu && !e.target.closest?.('.lang, .scrim, .menu') && (langMenu = false)}
  onkeydown={(e) => e.key === 'Escape' && (langMenu = false)}
/>

<div class="sentinel" bind:this={sentinel} aria-hidden="true"></div>
<div
  class="bar card"
  class:stuck
  class:fold
  class:popped
  bind:this={bar}
  role="search"
  aria-label={app.t('search.label')}
>
  <div class="top" style:--extras-w="{extrasWidth}px">
    <label class="search">
      <Search size={17} />
      <span class="sr">{app.t('search.label')}</span>
      <input
        type="search"
        placeholder={app.t('search.placeholder')}
        bind:value={app.query}
        autocomplete="off"
        spellcheck="false"
      />
      {#if app.query}
        <button
          type="button"
          class="clear"
          onclick={() => (app.query = '')}
          aria-label={app.t('search.clear')}
        >
          <X size={15} />
        </button>
      {/if}
    </label>
    <!-- "Clear filters" right after the search field, in the page and in the folded bar alike (phones: in the panel) -->
    {#if app.activeFilters && !phone}
      <button class="reset" onclick={() => app.resetFilters()} title={app.t('filter.clear')}>
        <FunnelX size={16} />
        <span class="reset-label">{app.t('filter.clear')}</span>
      </button>
    {/if}
    <!-- poster size, sort and "surprise me", then the filters button, at the right end of the bar: the spacer grows by
         their width (the search field shrinks), then they fade in, both with the scroll. They never take room while
         away (absolute), and are inert then. -->
    <span class="spacer" aria-hidden="true"></span>
    <div class="extras" inert={!shown} bind:clientWidth={extrasWidth}>
      <div class="inner">
        <button
          class="toggle"
          aria-expanded={app.filtersOpen}
          aria-controls="filter-groups"
          onclick={() => (app.filtersOpen = !app.filtersOpen)}
        >
          <SlidersHorizontal size={16} />
          <span class="toggle-label">
            {app.t('filter.toggle')}
          </span>
          {#if app.activeFilters}
            <span class="n">{app.activeFilters}</span>
          {/if}
        </button>
        {#if !phone}
          <div class="tools-in-bar"><Tools /></div>
        {/if}
      </div>
    </div>
  </div>
</div>

<div class="slot" bind:this={slot} style:height={popped ? `${slotHeight}px` : null}>
  <section
    class="panel card"
    class:pop={popped}
    bind:this={panel}
    id="filter-groups"
    aria-label={app.t('filter.toggle')}
  >
    <div class="groups">
      <div class="group">
        <span class="label">{app.t('filter.format')}</span>
        <div class="chips" role="group" aria-label={app.t('filter.format')}>
          {#each FORMATS as f (f)}
            <button
              class="chip"
              aria-pressed={app.formats.includes(f)}
              onclick={() => app.toggleFormat(f)}
            >
              {app.formatName(f)}
            </button>
          {/each}
          <button class="chip" aria-pressed={app.plex} onclick={() => (app.plex = !app.plex)}>
            <Play size={11} fill="currentColor" />
            {app.t('filter.plex')}
          </button>
        </div>
      </div>

      <div class="group lang" bind:this={langEl}>
        <span class="label">{app.t('filter.language')}</span>
        <SegmentedButton
          label={app.t('filter.language')}
          options={languages.map((v) => ({ value: v, label: languageLabel(v) }))}
          value={langSeg}
          onchange={(v) =>
            v === 'other' ? !otherCode && (app.language = 'other') : (app.language = v)}
          onpick={(v) => (langMenu = v === 'other' ? !langMenu : false)}
          option={langOption}
        />
        {#if langMenu}
          <Menu
            items={languageItems}
            selected={app.language}
            onpick={pickLanguage}
            label={app.t('lang.other')}
            anchor={langEl}
            onclose={() => (langMenu = false)}
          />
        {/if}
      </div>

      <div class="group">
        <span class="label">{app.t('filter.subs')}</span>
        <SegmentedButton
          label={app.t('filter.subs')}
          options={subs.map((v) => ({ value: v, label: subsLabel(v) }))}
          bind:value={app.subs}
          option={flagOrText}
        />
      </div>

      <div class="group">
        <span class="label">{app.t('filter.picks')}</span>
        <SegmentedButton
          label={app.t('filter.picks')}
          options={picks.map((v) => ({ value: v, label: picksLabel(v) }))}
          bind:value={app.picks}
          option={pickIcon}
        />
      </div>

      <div class="group">
        <span class="label">{app.t('filter.watched')}</span>
        <SegmentedButton
          label={app.t('filter.watched')}
          options={seenOptions.map((v) => ({ value: v, label: seenLabel(v) }))}
          bind:value={app.seen}
          option={seenIcon}
        />
      </div>

      <div class="group more">
        <span class="label">{app.t('filter.more')}</span>
        <div class="selects">
          <ClearableSelect
            label={app.t('filter.genre')}
            options={genreOptions}
            bind:value={app.genre}
          />
          {#if sagas.length}
            <ClearableSelect
              label={app.t('filter.saga')}
              all={app.t('filter.allFem')}
              options={sagaOptions}
              value={app.saga}
              onchange={(v) => app.setSaga(v)}
            />
          {/if}
          <ClearableSelect
            label={app.t('filter.decade')}
            all={app.t('filter.allFem')}
            options={decadeOptions}
            bind:value={app.decade}
          />
          {#if countries.length}
            <ClearableSelect
              label={app.t('filter.country')}
              options={countryOptions}
              bind:value={app.country}
            />
          {/if}
          {#if distributors.length}
            <ClearableSelect
              label={app.t('filter.distributor')}
              options={distributorOptions}
              bind:value={app.distributor}
            />
          {/if}
          {#if app.activeFilters && phone}
            <button class="reset" onclick={() => app.resetFilters()}>
              <FunnelX size={16} />
              <span class="reset-label">{app.t('filter.clear')}</span>
            </button>
          {/if}
        </div>
      </div>
    </div>
    <!-- phones, once the page has scrolled: the poster size, sort and "surprise me" at the bottom of the filters, when
         their own place above the grid is off the screen (the folded bar is too narrow for them, as it holds them on
         wider screens) -->
    {#if phone && popped && app.toolsAway}
      <div class="tools-in-panel"><Tools /></div>
    {/if}
  </section>
</div>

{#snippet langOption(o)}
  {#if o.value === 'en' || o.value === 'fr'}
    <Flag code={o.value} size={17} />
  {:else if o.value === 'other'}
    {#if otherCode}<Flag code={app.language} size={17} />{:else}{o.label}{/if}
    <ChevronDown size={12} />
  {:else}
    {o.label}
  {/if}
{/snippet}

{#snippet flagOrText(o)}
  {#if o.value === 'en' || o.value === 'fr'}
    <Flag code={o.value} size={17} />
  {:else}
    {o.label}
  {/if}
{/snippet}

{#snippet seenIcon(o)}
  {#if o.value === 'unwatched'}
    <EyeOff size={15} />
  {:else}
    {o.label}
  {/if}
{/snippet}

{#snippet pickIcon(o)}
  {#if o.value === 'fave'}
    <Heart size={15} fill="currentColor" />
  {:else if o.value === 'recommended'}
    <ThumbsUp size={15} />
  {:else}
    {o.label}
  {/if}
{/snippet}

<style>
  .sentinel {
    height: 0;
  }
  /* The bar and the panel read as one box: the same solid colour (the cards' usual glass would let the page's moving
     colours through, and the panel passes behind the bar), and nothing blurred to redraw while scrolling. */
  .bar,
  .panel {
    background: var(--bg2);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
  .bar {
    --p: 0;
    position: sticky;
    top: 0;
    z-index: 40;
    padding: 14px 16px 12px;
    /* the bottom corners stay square while the panel goes on below, and round off as its own corners come up under
       them (fewer than 18px of it left), ending as a bar of its own */
    --remain: 999px;
    /* the edge and the shadow of the bar on its own come in with the last half of the panel's way out */
    --own: clamp(0, (var(--p) - 0.5) * 2, 1);
    border-bottom-color: rgb(255 255 255 / calc(0.09 * var(--own)));
    box-shadow:
      inset 0 1px 0 #ffffff12,
      0 10px 28px rgb(0 0 0 / calc(0.67 * var(--own)));
    border-radius: 18px 18px max(0px, 18px - var(--remain)) max(0px, 18px - var(--remain));
  }
  .bar.stuck {
    border-top-left-radius: 0;
    border-top-right-radius: 0;
    border-top-color: transparent;
  }
  /* the dropdown is open under it: one box again (square bottom corners, the panel's shadow for both) */
  .bar.popped {
    border-bottom-color: transparent;
    border-bottom-left-radius: 0;
    border-bottom-right-radius: 0;
    box-shadow: none;
  }
  .panel {
    padding: 4px 16px 16px;
    border-top: 0;
    border-radius: 0 0 18px 18px;
  }
  .slot {
    margin-bottom: 14px;
  }
  /* the filters fade out from the top down as they come up to the bar (--fade: where the faded part ends; --band: the
     soft part's height; both set with the scroll);
     only the content: the panel's colour stays, so the box keeps its shape */
  .groups {
    -webkit-mask-image: linear-gradient(
      transparent var(--fade, -120px),
      #000 calc(var(--fade, -120px) + var(--band, 64px))
    );
    mask-image: linear-gradient(
      transparent var(--fade, -120px),
      #000 calc(var(--fade, -120px) + var(--band, 64px))
    );
  }
  .tools-in-panel {
    margin-top: 14px;
    padding-top: 14px;
    border-top: 1px solid var(--line);
  }
  .panel.pop .groups {
    -webkit-mask-image: none;
    mask-image: none;
  }
  /* The pointer's gold edge light runs round the whole box: the bar and the panel each draw theirs. The ring is the
     ::after's padding, so leaving it out where they meet drops the line across the join, and the side lines run on. */
  .bar:not(.fold)::after,
  .bar.popped::after {
    padding-bottom: 0;
  }
  .panel::after {
    padding-top: 0;
  }
  .top {
    position: relative;
    display: flex;
    gap: 0; /* the spaces live in the items' margins, so a closed (0 wide) item leaves none behind */
    align-items: center;
  }
  .search {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 9px;
    background: var(--field);
    border: 1px solid var(--line);
    border-radius: 999px;
    padding: 0 14px;
    color: var(--muted);
  }
  .search:focus-within {
    border-color: var(--gold);
  }
  input {
    flex: 1;
    min-width: 0;
    background: none;
    border: 0;
    color: var(--text);
    font: inherit;
    font-size: 15px;
    padding: 9px 0;
    outline: none;
    -webkit-appearance: none;
    appearance: none;
  }
  input::-webkit-search-cancel-button {
    display: none;
  }
  .clear {
    display: grid;
    place-items: center;
    background: none;
    border: 0;
    color: var(--muted);
    padding: 4px;
  }
  .clear:hover {
    color: var(--text);
  }
  .reset {
    flex: none;
    margin-left: 10px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: none;
    border: 0;
    color: var(--gold);
    font-size: 13px;
    white-space: nowrap;
    padding: 6px 4px 6px 6px;
  }
  .reset:hover .reset-label {
    text-decoration: underline;
  }
  /* a narrow window, the tools in the bar: just the icon (its title says what it does), so the search keeps some room */
  @media (max-width: 900px) {
    .bar.fold .top > .reset .reset-label {
      display: none;
    }
  }
  .toggle {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 6px;
    background: var(--field);
    border: 1px solid var(--line);
    border-radius: 999px;
    padding: 8px 11px;
    color: var(--text);
    font-size: 13px;
    white-space: nowrap;
  }
  .toggle[aria-expanded='true'] {
    border-color: var(--gold);
  }
  .n {
    display: inline-grid;
    place-items: center;
    min-width: 18px;
    height: 18px;
    border-radius: 999px;
    background: var(--red);
    color: #fff;
    font: 700 11px/1 var(--sans);
  }
  .groups {
    display: flex;
    flex-wrap: wrap;
    gap: 14px 26px;
  }
  /* With the scroll (--p, 0 to 1): the spacer (after the search field and the reset button) grows by the width of the
     extras over the first 60%, so the field shrinks; over the rest, the extras, absolutely at the right end of the row,
     fade in. */
  .spacer {
    flex: none;
    width: calc(min(1, var(--p) / 0.6) * (var(--extras-w) + 10px));
  }
  .extras {
    position: absolute;
    right: 0;
    top: 50%;
    translate: 0 -50%;
    opacity: clamp(0, (var(--p) - 0.6) / 0.4, 1);
  }
  .extras[inert] {
    visibility: hidden;
  }
  .inner {
    min-width: 0;
    overflow: hidden;
    display: flex;
    align-items: center;
    gap: 8px;
    white-space: nowrap;
  }
  /* Folded and opened: the panel drops down under the bar, over the films (its place in the page keeps its height) */
  .panel.pop {
    position: fixed;
    z-index: 39;
    top: var(--bar-bottom);
    left: var(--bar-left);
    width: var(--bar-width);
    max-height: calc(100dvh - var(--bar-bottom) - 12px);
    overflow-y: auto;
    overscroll-behavior: contain;
    box-shadow: 0 14px 28px #000a;
    animation: drop 0.22s cubic-bezier(0.3, 0.7, 0.2, 1);
  }
  @keyframes drop {
    from {
      opacity: 0;
      transform: translateY(-12px);
    }
  }
  @media (max-width: 700px) {
    .bar {
      padding: 10px 12px;
    }
    .panel {
      padding: 4px 12px 14px;
    }
    .groups {
      justify-content: flex-start;
    }
  }
  @media (max-width: 380px) {
    .toggle-label {
      display: none;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .panel.pop {
      animation: none;
    }
  }
  .group {
    display: flex;
    flex-direction: column;
    align-items: flex-start; /* a label wider than its control ("Recos de Tom") mustn't stretch it */
    gap: 6px;
    min-width: 0;
    max-width: 100%;
  }
  .label {
    font: 700 11px/1 var(--title);
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--gold);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    background: var(--field);
    border: 1px solid var(--line);
    border-radius: 999px;
    padding: 4px 12px;
    color: var(--muted);
    font-size: 12.5px;
    white-space: nowrap;
    transition:
      background 0.18s,
      color 0.18s,
      border-color 0.18s;
  }
  .chip:hover:not([aria-pressed='true']) {
    color: var(--text);
    border-color: var(--line-hi);
  }
  .chip[aria-pressed='true'] {
    background: var(--red);
    border-color: var(--red);
    color: #fff;
  }
  .lang {
    position: relative;
  }
  /* custom selects: a grid, so they all have the same width (and the Reset button follows them) */
  /* the whole width, split evenly: five columns, then three under 900px and two on phones. On phones "Clear filters"
     comes after the selects, in the empty cell after them (flush right) or a row of its own. */
  .group.more {
    flex: 1 1 100%;
    align-items: stretch;
  }
  .selects {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    align-items: center;
    gap: 8px;
    width: 100%;
  }
  .selects .reset {
    justify-self: end;
    margin-left: 0;
  }
  @media (max-width: 900px) {
    .selects {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
  @media (max-width: 700px) {
    .selects {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
