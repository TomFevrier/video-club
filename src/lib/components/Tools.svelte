<script>
  // Poster size, sort and "surprise me": above the grid, and in the folded search bar once the filters have scrolled away.
  import Dices from '@lucide/svelte/icons/dices';
  import Grid3x3 from '@lucide/svelte/icons/grid-3x3';
  import LayoutGrid from '@lucide/svelte/icons/layout-grid';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import Menu from './Menu.svelte';
  import { app, sortOptions } from '$lib/state.svelte.js';

  // the sort's list: the same dropdown as the filters' (Menu), under the button on phones too (8 short choices)
  let open = $state(false);
  let sortEl = $state();
  const sorts = $derived(sortOptions.map((s) => ({ value: s, label: app.t(`sort.${s}`) })));
  function pick(s) {
    app.sort = s;
    open = false;
  }
</script>

<svelte:window
  onpointerdown={(e) =>
    open && !sortEl?.contains(e.target) && !e.target.closest?.('.menu') && (open = false)}
  onkeydown={(e) => e.key === 'Escape' && (open = false)}
/>

<div class="tools">
  <!-- poster size: small, medium, large (kept on this device) -->
  <div
    class="sizes"
    role="group"
    aria-label={app.t('size.label')}
    style:--at={app.size === 'm' ? 1 : 0}
  >
    {#each [['s', Grid3x3], ['m', LayoutGrid]] as [v, Icon] (v)}
      <button
        aria-pressed={app.size === v}
        onclick={() => app.setSize(v)}
        title={app.t(`size.${v}`)}
        aria-label={app.t(`size.${v}`)}
      >
        <Icon size={15} />
      </button>
    {/each}
  </div>
  <!-- "Sort by" is written once, on the button: the list only holds the choices -->
  <button
    class="sort"
    bind:this={sortEl}
    aria-haspopup="listbox"
    aria-expanded={open}
    onclick={() => (open = !open)}
  >
    <span class="pre">{app.t('sort.label')}</span>
    <b>{app.t(`sort.${app.sort}`)}</b>
    <ChevronDown size={14} />
  </button>
  {#if open}
    <Menu
      items={sorts}
      selected={app.sort}
      onpick={pick}
      label={app.t('sort.label')}
      anchor={sortEl}
      float
      onclose={() => (open = false)}
    />
  {/if}
  <!-- the dice alone; the words unroll on hover or keyboard focus (and stay readable to screen readers) -->
  <button class="surprise" onclick={() => app.surprise()} disabled={!app.visible.length}>
    <span class="dice"><Dices size={17} /></span>
    <span class="words"><span>{app.t('surprise')}</span></span>
  </button>
</div>

<style>
  .tools {
    display: flex;
    gap: 10px;
    align-items: center;
    flex-wrap: wrap;
  }
  .sizes {
    position: relative;
    display: inline-flex;
    padding: 2px;
    border-radius: 999px;
    background: #0a1030;
    border: 1px solid var(--line);
  }
  .sizes button {
    display: grid;
    place-items: center;
    width: 30px;
    height: 28px;
    border: 0;
    border-radius: 999px;
    background: none;
    color: var(--muted);
    transition:
      background 0.18s,
      color 0.18s;
  }
  .sizes button:hover {
    color: var(--text);
  }
  /* the choice's pill slides from one button to the other, as in the filters' toggles, but grey: it
     needn't catch the eye (the buttons are all 30px wide) */
  .sizes::before {
    content: '';
    position: absolute;
    left: 2px;
    top: 2px;
    width: 30px;
    height: 28px;
    border-radius: 999px;
    background: #ffffff1f;
    transform: translateX(calc(var(--at, 0) * 30px));
    transition: transform 0.26s cubic-bezier(0.3, 0.7, 0.2, 1);
  }
  .sizes button {
    position: relative; /* over the pill */
  }
  .sizes button[aria-pressed='true'] {
    color: #fff;
  }
  @media (prefers-reduced-motion: reduce) {
    .sizes::before {
      transition: none;
    }
  }
  .sort {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 34px;
    padding: 0 12px 0 14px;
    border-radius: 999px;
    background: #0a1030;
    border: 1px solid var(--line);
    color: var(--text);
    font-size: 13px;
    white-space: nowrap;
    transition: border-color 0.15s;
  }
  .sort:hover {
    border-color: var(--line-hi, var(--line));
  }
  .sort[aria-expanded='true'],
  .sort:focus-visible {
    border-color: var(--gold);
  }
  .sort .pre {
    color: var(--muted);
  }
  .sort :global(svg) {
    color: var(--muted);
  }
  .surprise {
    display: inline-flex;
    align-items: center;
    height: 34px;
    background: linear-gradient(135deg, var(--red), #6a2a8a);
    border: 0;
    border-radius: 999px;
    padding: 0 8.5px;
    color: #fff;
    font-weight: 700;
    font-size: 13px;
    transition:
      padding 0.3s cubic-bezier(0.3, 0.7, 0.2, 1),
      box-shadow 0.3s;
  }
  .dice {
    display: grid;
    transition: transform 0.45s cubic-bezier(0.3, 1.4, 0.5, 1);
  }
  /* 0fr -> 1fr: the words' own width, animated, without measuring them */
  .words {
    display: grid;
    grid-template-columns: 0fr;
    transition: grid-template-columns 0.3s cubic-bezier(0.3, 0.7, 0.2, 1);
  }
  .words span {
    overflow: hidden;
    white-space: nowrap;
    padding-left: 0;
    opacity: 0;
    transition:
      padding 0.3s cubic-bezier(0.3, 0.7, 0.2, 1),
      opacity 0.2s;
  }
  .surprise:is(:hover, :focus-visible):not(:disabled) {
    padding-right: 15px;
    box-shadow: 0 4px 18px #b2222266;
  }
  .surprise:is(:hover, :focus-visible):not(:disabled) .words {
    grid-template-columns: 1fr;
  }
  .surprise:is(:hover, :focus-visible):not(:disabled) .words span {
    padding-left: 7px;
    opacity: 1;
  }
  .surprise:is(:hover, :focus-visible):not(:disabled) .dice {
    transform: rotate(-200deg);
  }
  .surprise:active:not(:disabled) .dice {
    transform: rotate(-380deg) scale(0.9);
  }
  .surprise:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  @media (prefers-reduced-motion: reduce) {
    .surprise,
    .dice,
    .words,
    .words span {
      transition: none;
    }
  }
</style>
