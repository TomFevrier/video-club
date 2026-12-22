<script>
  // The list that drops under a filter: the same for every one of them (languages, genres, countries...).
  // items: [{ value, label, flag?, emoji?, note? }]; `flag` is a Flag code, `note` a muted figure on the right (a film count).
  // On a phone it becomes a sheet sliding up from the bottom of the screen (a dropdown inside the filters header is
  // cramped and scrolls inside a scroll): moved to <body> so no ancestor can clip or offset it. `onclose` is for its backdrop.
  import Flag from './Flag.svelte';
  import { fade, fly } from 'svelte/transition';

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
    transition:fade={{ duration: calm ? 0 : 150 }}
    onclick={(e) => e.target === e.currentTarget && onclose()}
  >
    <div
      class="menu sheet"
      role="listbox"
      aria-label={label}
      transition:fly={{ y: 80, duration: calm ? 0 : 200 }}
    >
      <div class="grip" aria-hidden="true"></div>
      <div class="title">{label}</div>
      {@render rows()}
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
    background: #080807b3;
  }
  .menu.sheet {
    position: static;
    width: 100%;
    min-width: 0;
    max-height: 70dvh;
    padding: 8px 10px calc(14px + env(safe-area-inset-bottom));
    border-radius: 20px 20px 0 0;
    border-bottom: 0;
    overscroll-behavior: contain;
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
