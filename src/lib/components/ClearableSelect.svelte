<script>
  // A filter pill whose label is its empty choice ("Genre"); picking opens the shared Menu, and a cross goes back to it.
  // options: [{ value, label, flag?, emoji?, note? }]: `label` is what the pill shows once chosen, `note` (a film count) only the list.
  // `all` is the label of the empty choice when "Tous" doesn't agree with the filter ("Toutes"). Use bind:value, or pass onchange to handle the change yourself.
  import X from '@lucide/svelte/icons/x';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import Menu from './Menu.svelte';
  import Flag from './Flag.svelte';
  import { app } from '$lib/state.svelte.js';

  let { value = $bindable(), onchange = undefined, label, options, all = undefined } = $props();

  let open = $state(false);
  let el = $state();
  const chosen = $derived(options.find((o) => o.value === value));
  const items = $derived([{ value: '', label: all ?? app.t('filter.all') }, ...options]);

  function set(v) {
    open = false;
    if (onchange) onchange(v);
    else value = v;
  }
</script>

<svelte:window
  onpointerdown={(e) =>
    open && !el?.contains(e.target) && !e.target.closest?.('.scrim, .menu') && (open = false)}
  onkeydown={(e) => e.key === 'Escape' && (open = false)}
/>

<span class="sel" class:set={value} bind:this={el}>
  <button class="face" aria-haspopup="listbox" aria-expanded={open} onclick={() => (open = !open)}>
    {#if chosen?.flag}<Flag code={chosen.flag} size={16} />{/if}
    {#if chosen?.emoji}<span>{chosen.emoji}</span>{/if}
    <span class="text">{chosen ? chosen.label : label}</span>
    {#if !value}<ChevronDown size={14} />{/if}
  </button>
  {#if value}
    <button
      class="x"
      onclick={() => set('')}
      aria-label="{app.t('filter.unset')}{app.t('colon')} {label}"
      title={app.t('filter.unset')}
    >
      <X size={14} />
    </button>
  {/if}
  {#if open}
    <Menu
      {items}
      selected={value ?? ''}
      onpick={set}
      {label}
      anchor={el}
      onclose={() => (open = false)}
    />
  {/if}
</span>

<style>
  .sel {
    position: relative;
    display: flex;
    min-width: 0;
    max-width: 100%;
  }
  .face {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 8px;
    height: 32px;
    padding: 0 12px 0 14px;
    border-radius: 999px;
    background: var(--field);
    border: 1px solid var(--line);
    color: var(--text);
    font-size: 13px;
    text-align: left;
    transition: border-color 0.15s;
  }
  .face .text {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .face :global(svg:not(.flag svg)) {
    flex: none;
    color: var(--muted);
  }
  .face:hover {
    border-color: var(--line-hi);
  }
  .face[aria-expanded='true'],
  .set .face {
    border-color: var(--gold);
  }
  .set .face {
    padding-right: 34px;
  }
  .x {
    position: absolute;
    right: 5px;
    top: 50%;
    translate: 0 -50%;
    z-index: 1;
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    padding: 0;
    border-radius: 50%;
    border: 0;
    background: none;
    color: var(--muted);
    transition:
      background 0.15s,
      color 0.15s;
  }
  .x:hover,
  .x:focus-visible {
    background: #ffffff1a;
    color: var(--text);
  }
</style>
