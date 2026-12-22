<script>
  // A line from a film in the page language (see $lib/quotes.js), with who says it and the film.
  let { quote, lang = 'en', big = false } = $props();
  const open = $derived(lang === 'fr' ? '« ' : '“');
  const close = $derived(lang === 'fr' ? ' »' : '”');
</script>

<figure class:big>
  <blockquote>{open}{quote.line[lang]}{close}</blockquote>
  <figcaption>
    {#if quote.poster}
      <!-- "d’" glued to the title: no line break (so no space) between them -->
      <!-- prettier-ignore -->
      <span class="film">{lang === 'fr' ? 'Affiche d’' : 'Poster for '}<cite>{quote.film[lang]}</cite> ({quote.year})</span>
    {:else}
      {quote.by[lang]}
      <span class="film">
        <cite>{quote.film[lang]}</cite>
        ({quote.year})
      </span>
    {/if}
  </figcaption>
</figure>

<style>
  figure {
    margin: 48px 8px;
    text-align: center;
  }
  blockquote {
    margin: 0 0 10px;
    font: italic 600 24px/1.25 var(--serif);
    color: var(--text);
    text-wrap: balance;
  }
  .big blockquote {
    font-size: clamp(26px, 4.5vw, 40px);
  }
  figcaption {
    font-size: 13px;
    color: var(--muted);
    text-wrap: balance;
  }
  .big figcaption {
    font-size: 15px;
  }
  .film {
    display: block;
  }
  cite {
    font-style: italic;
    margin-right: 0.15em; /* the italic "?" leans into the year */
  }
</style>
