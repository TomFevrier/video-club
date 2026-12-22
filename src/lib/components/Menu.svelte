<script>
  // The list that drops under a filter: the same for every one of them (languages, genres, countries...).
  // items: [{ value, label, flag?, emoji?, note? }]; `flag` is a Flag code, `note` a muted figure on the right (a film count).
  // On a phone it becomes a sheet sliding up from the bottom of the screen (pulled down by its handle, it closes) (a dropdown inside the filters header is
  // cramped and scrolls inside a scroll): moved to <body> so no ancestor can clip or offset it. `onclose` is for its backdrop.
  import Flag from './Flag.svelte';
  import { fade } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';

  // `float`: a dropdown under its button on phones too (a short list, like the sort, doesn't need the sheet)
  let {
    items,
    selected,
    onpick,
    label,
    onclose = () => {},
    anchor = undefined,
    float = false
  } = $props();
  const sheet = !float && matchMedia('(max-width: 640px)').matches;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Wider screens: a floating list under (or over, when the room is short) the element it belongs to, also moved to
  // <body>: the filter panel scrolls and clips what it holds, and a dropdown must be able to leave it.
  let pos = $state(null);
  function place() {
    if (!anchor) return;
    const r = anchor.getBoundingClientRect();
    const below = innerHeight - r.bottom;
    const up = below < 240 && r.top > below;
    pos = {
      left: r.left + r.width / 2 > innerWidth / 2 ? null : r.left,
      right: r.left + r.width / 2 > innerWidth / 2 ? innerWidth - r.right : null,
      top: up ? null : r.bottom + 6,
      bottom: up ? innerHeight - r.top + 6 : null,
      width: r.width,
      maxHeight: Math.min(320, (up ? r.top : below) - 14)
    };
  }
  $effect(() => {
    if (sheet) return;
    place();
    addEventListener('resize', place);
    addEventListener('scroll', place, true); // the page, or any panel that holds the anchor
    return () => {
      removeEventListener('resize', place);
      removeEventListener('scroll', place, true);
    };
  });

  // The sheet comes up from below the screen and goes back down there. `global`: the list opens and closes with its
  // parent's {#if} (ClearableSelect, Tools), and a local transition would only play for this component's own blocks.
  // Pulled down by its handle (the grip and the title), it follows the finger; let go far or fast enough, it closes
  // from where it is, otherwise it springs back.
  let sheetEl = $state();
  let pull = $state(0); // px pulled down
  let pulling = $state(false);
  let start = null; // { y, t } of the touch
  const riseIn = () => ({
    duration: calm ? 0 : 260,
    easing: cubicOut,
    css: (t, u) => `transform: translateY(${u * 100}%)`
  });
  const sinkOut = () => {
    const from = pull; // closing from where the finger left it
    return {
      duration: calm ? 0 : 220,
      easing: cubicOut,
      css: (t, u) => `transform: translateY(calc(${from * t}px + ${u * 100}%))`
    };
  };
  function grab(e) {
    start = { y: e.clientY, t: e.timeStamp, last: e.clientY, lastT: e.timeStamp };
    pulling = true;
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function drag(e) {
    if (!start) return;
    pull = Math.max(0, e.clientY - start.y);
    start.v = (e.clientY - start.last) / Math.max(1, e.timeStamp - start.lastT); // px/ms, the latest move
    start.last = e.clientY;
    start.lastT = e.timeStamp;
  }
  function drop() {
    if (!start) return;
    const far = pull > Math.min(140, (sheetEl?.offsetHeight ?? 400) * 0.3);
    const fast = (start.v ?? 0) > 0.6 && pull > 12;
    start = null;
    pulling = false;
    if (far || fast) onclose();
    else pull = 0;
  }

  function portal(node) {
    document.body.appendChild(node);
    return { destroy: () => node.remove() };
  }
</script>

{#snippet rows()}
  {#each items as it (it.value)}
    <button role="option" aria-selected={selected === it.value} onclick={() => onpick(it.value)}>
      {#if it.flag}<Flag code={it.flag} size={17} />{/if}
      {#if it.emoji}<span class="emoji">{it.emoji}</span>{/if}
      <span>{it.label}</span>
      {#if it.note != null}<small>{it.note}</small>{/if}
    </button>
  {/each}
{/snippet}

{#if sheet}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div
    class="scrim"
    use:portal
    transition:fade|global={{ duration: calm ? 0 : 200 }}
    style:--pulled={sheetEl ? Math.min(1, pull / sheetEl.offsetHeight) : 0}
    onclick={(e) => e.target === e.currentTarget && onclose()}
  >
    <div
      class="menu sheet"
      class:pulling
      bind:this={sheetEl}
      style:transform={pull ? `translateY(${pull}px)` : null}
      in:riseIn|global
      out:sinkOut|global
    >
      <!-- the handle: pull it down to close -->
      <div
        class="handle"
        onpointerdown={grab}
        onpointermove={drag}
        onpointerup={drop}
        onpointercancel={drop}
      >
        <div class="grip" aria-hidden="true"></div>
        <div class="title">{label}</div>
      </div>
      <div class="rows" role="listbox" aria-label={label}>
        {@render rows()}
      </div>
    </div>
  </div>
{:else}
  <div
    class="menu float"
    role="listbox"
    aria-label={label}
    use:portal
    style:left={pos?.left != null ? `${pos.left}px` : null}
    style:right={pos?.right != null ? `${pos.right}px` : null}
    style:top={pos?.top != null ? `${pos.top}px` : null}
    style:bottom={pos?.bottom != null ? `${pos.bottom}px` : null}
    style:min-width="max({pos?.width ?? 0}px, 210px)"
    style:max-height={pos ? `${pos.maxHeight}px` : null}
    style:visibility={pos ? null : 'hidden'}
    transition:fade={{ duration: 120 }}
  >
    {@render rows()}
  </div>
{/if}

<style>
  .menu {
    position: absolute;
    z-index: 30;
    top: calc(100% + 6px);
    left: 0;
    min-width: max(100%, 210px);
    max-height: 320px;
    overflow-y: auto;
    display: grid;
    padding: 5px;
    border-radius: 14px;
    background: var(--card2);
    border: 1px solid var(--line-hi);
    box-shadow: 0 18px 40px #000a;
    scrollbar-width: thin;
  }
  /* floating (wider screens): fixed to the window, above the filter bar (z-index 40); placed by the script */
  .menu.float {
    position: fixed;
    z-index: 130;
    top: auto;
    left: auto;
    max-width: calc(100vw - 16px);
  }
  .emoji {
    margin-right: 5px; /* on top of the gap: the emoji reads as a bullet, not as part of the name */
  }
  button {
    display: flex;
    align-items: center;
    gap: 9px;
    padding: 7px 10px;
    border: 0;
    border-radius: 9px;
    background: none;
    color: var(--text);
    font-size: 13px;
    text-align: left;
    white-space: nowrap;
  }
  button:hover {
    background: #ffffff12;
  }
  button[aria-selected='true'] {
    background: #ffffff1c;
    font-weight: 700;
  }
  small {
    margin-left: auto;
    padding-left: 14px;
    color: var(--muted);
    font-size: 11.5px;
  }
  /* phones: a sheet at the bottom, big touch targets, scrolling on its own */
  .scrim {
    position: fixed;
    inset: 0;
    z-index: 120;
    display: flex;
    align-items: flex-end;
    /* fades as the sheet is pulled down */
    background: rgb(8 8 7 / calc(0.7 * (1 - var(--pulled, 0))));
  }
  .menu.sheet {
    position: static;
    display: flex;
    flex-direction: column;
    width: 100%;
    min-width: 0;
    max-height: 70dvh;
    overflow: hidden; /* the rows scroll, under a handle that stays */
    padding: 0 10px calc(14px + env(safe-area-inset-bottom));
    border-radius: 20px 20px 0 0;
    border-bottom: 0;
    transition: transform 0.25s cubic-bezier(0.3, 0.7, 0.2, 1);
  }
  .menu.sheet.pulling {
    transition: none; /* under the finger */
  }
  .handle {
    flex: none;
    padding-top: 8px;
    touch-action: none; /* the pull is ours, not a scroll */
    cursor: grab;
  }
  .rows {
    display: grid;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
  }
  .sheet .grip {
    width: 38px;
    height: 4px;
    margin: 2px auto 8px;
    border-radius: 2px;
    background: #ffffff40;
  }
  .sheet .title {
    padding: 0 10px 8px;
    color: var(--muted);
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .sheet button {
    padding: 13px 12px;
    font-size: 15px;
  }
  .sheet small {
    font-size: 13px;
  }
  /* a dropdown under a finger: taller rows */
  @media (pointer: coarse) {
    .float button {
      padding: 11px 12px;
      font-size: 14.5px;
    }
  }
</style>
