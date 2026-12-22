import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

// BASE_PATH = URL sub-path the site is served from ("/<repo-name>" on GitHub project pages, "/films" …).
// Empty or "/" = served from the root of a domain.
const base = (process.env.BASE_PATH ?? '').replace(/\/+$/, '');

export default {
  preprocess: vitePreprocess(),
  kit: {
    // 404.html: the page Netlify sends for an unknown address (a line from a film, see src/routes/+error.svelte)
    adapter: adapter({ fallback: '404.html' }),
    // relative: false = absolute asset URLs (/film-diary/_app/…), so the page works with or without a trailing slash
    // (tomfevrier.io/film-diary and tomfevrier.io/film-diary/). Relative URLs break without the slash.
    paths: { base, relative: false },
    prerender: { handleHttpError: 'warn' }
  }
};
