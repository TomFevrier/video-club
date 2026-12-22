<script>
  import '../app.css';
  import { onMount } from 'svelte';
  let { children } = $props();

  // The torch and the panels' glowing edges follow the mouse (not on touch screens). Once a frame at most, and only
  // for the few panels (.card, .glow, .dlg): the posters light up from their own handler (Card.svelte), so a move never
  // measures 756 boxes.
  onMount(() => {
    if (!matchMedia('(hover: hover)').matches) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    const paint = () => {
      frame = 0;
      const root = document.documentElement.style;
      root.setProperty('--mx', `${x}px`);
      root.setProperty('--my', `${y}px`);
      for (const el of document.querySelectorAll('.card, .glow, .dlg')) {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--lx', `${x - r.left}px`);
        el.style.setProperty('--ly', `${y - r.top}px`);
      }
    };
    const follow = (e) => {
      x = e.clientX;
      y = e.clientY;
      frame ||= requestAnimationFrame(paint);
    };
    // scrolling moves the panels under a still pointer: their light must follow too
    const scrolled = () => x + y && (frame ||= requestAnimationFrame(paint));
    addEventListener('pointermove', follow, { passive: true });
    addEventListener('scroll', scrolled, { passive: true });
    return () => {
      removeEventListener('pointermove', follow);
      removeEventListener('scroll', scrolled);
      cancelAnimationFrame(frame);
    };
  });
</script>

{@render children()}
