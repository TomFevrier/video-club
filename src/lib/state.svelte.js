import { replaceState } from '$app/navigation';
import raw from './data/movies.json';
import { makeFormats } from './format.js';
import { translate } from './i18n.js';
import config from '../../config.json';

export const generatedAt = raw.generatedAt;
export const movies = raw.films;
export const sagas = raw.sagas ?? [];
export const FORMATS = ['4K', 'BR', '3D', 'DVD'];

const STORAGE_KEY = 'video-club.borrow-list';
const WATCHED_KEY = 'video-club.watched';
const SIZE_KEY = 'video-club.size';

/** Lower case, no accents or apostrophes: "L’Été" and "ete" meet. */
const norm = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[’']/g, ' ')
    .toLowerCase();
/**
 * Library-style sort key of a title in a page language: no leading punctuation ("…And God Created Woman", "[REC]") and
 * no leading article ("The Matrix" under M, "L’Été" under E). Each language skips its own articles, plus the other's
 * when titles are left untranslated ("La Haine" in English, "The Dark Knight" in French). French doesn't skip "A":
 * capitals often lose their accent, and "A bout de souffle" is "À bout de souffle".
 */
const ARTICLES = {
  en: /^(?:(?:the|an?|le|la|les)\s+|l['’]\s*)/i,
  fr: /^(?:(?:the|le|la|les|un|une|des)\s+|l['’]\s*)/i
};
const PUNCTUATION = /^[^\p{L}\p{N}]+/u;
const sortKey = (title, lang) =>
  title.trim().replace(PUNCTUATION, '').replace(ARTICLES[lang], '').replace(PUNCTUATION, '');
const collators = {};
const collate = (lang) =>
  (collators[lang] ??= new Intl.Collator(lang, {
    sensitivity: 'base',
    numeric: true,
    ignorePunctuation: true
  })).compare;
const decadeOf = (m) => (m.year ? Math.floor(m.year / 10) * 10 : null);

const sagaById = new Map(sagas.map((s) => [s.id, s]));

// plain (non-reactive) data, computed once at module load
for (const m of movies) {
  const saga = sagaById.get(m.saga);
  m.search = norm(
    [
      m.titles.en,
      m.titles.fr,
      m.alt,
      m.originalTitle,
      m.year,
      ...m.directors,
      ...m.genres,
      saga?.name.en,
      saga?.name.fr,
      ...(m.distributors ?? [])
    ].join(' ')
  );
  m.sortKey = { en: sortKey(m.titles.en, 'en'), fr: sortKey(m.titles.fr ?? m.titles.en, 'fr') };
}
const byId = new Map(movies.map((m) => [m.id, m]));
// plain (non-reactive) sets: only used once, at module load
// eslint-disable-next-line svelte/prefer-svelte-reactivity
export const decades = [...new Set(movies.map(decadeOf).filter(Boolean))].sort((a, b) => b - a);
// eslint-disable-next-line svelte/prefer-svelte-reactivity
export const genres = [...new Set(movies.flatMap((m) => m.genres))].sort();
/** Distributors ("editeur" in the sheet) with 2 films or more: the others would make a long, mostly useless list. */
const distributorCount = {};
for (const p of movies.flatMap((m) => m.distributors ?? []))
  distributorCount[p] = (distributorCount[p] ?? 0) + 1;
export const distributors = Object.keys(distributorCount)
  .filter((p) => distributorCount[p] >= 2)
  .sort((a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base' }));
/** Original languages other than English and French, the most common first: { code, count }. */
const languageCount = {};
for (const m of movies)
  if (m.language && !['en', 'fr'].includes(m.language))
    languageCount[m.language] = (languageCount[m.language] ?? 0) + 1;
export const otherLanguages = Object.entries(languageCount)
  .map(([code, count]) => ({ code, count }))
  .sort((a, b) => b.count - a.count || a.code.localeCompare(b.code));
/** Countries of production (ISO codes from TMDb) and how many films each has; the names come from Intl, per language. */
export const countryCount = {};
for (const c of movies.flatMap((m) => m.countries ?? []))
  countryCount[c] = (countryCount[c] ?? 0) + 1;
export const countries = Object.keys(countryCount);
export const plexCount = movies.filter((m) => m.plex).length;

/** The browser's language: the first of navigator.languages that is English or French, otherwise English. */
function browserLang() {
  for (const l of navigator.languages?.length ? navigator.languages : [navigator.language]) {
    const base = String(l).toLowerCase().split('-')[0];
    if (base === 'fr' || base === 'en') return base;
  }
  return 'en';
}

/** Mirror a choice in the URL (?lang=…) without adding a history entry. */
function syncParam(name, value) {
  try {
    const url = new URL(location.href);
    url.searchParams.set(name, value);
    // the URL comes from location.href, so it already contains the base path: resolve() would add it twice
    // eslint-disable-next-line svelte/no-navigation-without-resolve
    replaceState(url, {});
  } catch {
    // the router isn't ready (or this isn't a browser): the URL just isn't updated
  }
}

const byTitle = (a, b, lang) => collate(lang)(a.sortKey[lang], b.sortKey[lang]);
const SORTS = {
  title: byTitle,
  director: (a, b, lang) =>
    collate(lang)(a.directors[0] ?? '\uffff', b.directors[0] ?? '\uffff') || byTitle(a, b, lang),
  newest: (a, b, lang) => (b.year ?? 0) - (a.year ?? 0) || byTitle(a, b, lang),
  oldest: (a, b, lang) => (a.year ?? 9999) - (b.year ?? 9999) || byTitle(a, b, lang),
  longest: (a, b) => (b.runtime ?? 0) - (a.runtime ?? 0),
  shortest: (a, b) => (a.runtime ?? 9999) - (b.runtime ?? 9999)
};
export const sortOptions = Object.keys(SORTS);

const GENRES_FR = {
  Action: 'Action',
  Adventure: 'Aventure',
  Animation: 'Animation',
  Comedy: 'Comédie',
  Crime: 'Crime',
  Documentary: 'Documentaire',
  Drama: 'Drame',
  Family: 'Familial',
  Fantasy: 'Fantastique',
  History: 'Histoire',
  Horror: 'Horreur',
  Music: 'Musique',
  Mystery: 'Mystère',
  Romance: 'Romance',
  'Science Fiction': 'Science-Fiction',
  'TV Movie': 'Téléfilm',
  Thriller: 'Thriller',
  War: 'Guerre',
  Western: 'Western'
};

/** Languages some browsers can't name: "yue" (Cantonese, from TMDb's "cn") shows as "Yue" there. */
const LANGUAGE_NAMES = { yue: { en: 'Cantonese', fr: 'cantonais' } };

/** The card's blink (Card.svelte, .flash: 2 × 0.7s), then the details open. */
const BLINK_MS = 1400;
/**
 * Smooth-scrolls an element to the middle of the screen; resolves once scrolling has stopped (no scroll event for
 * 150ms, which also covers "already there" and Safari before `scrollend`).
 */
function scrollTo(el) {
  return new Promise((done) => {
    if (!el) return done();
    let idle;
    const wait = () => {
      clearTimeout(idle);
      idle = setTimeout(() => {
        removeEventListener('scroll', wait);
        done();
      }, 150);
    };
    addEventListener('scroll', wait, { passive: true });
    wait();
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
}

class App {
  lang = $state('en');

  // filters
  query = $state('');
  formats = $state([]); // any of FORMATS (a film matches when it comes in at least one of them)
  language = $state('all'); // all | en | fr | other
  subs = $state('any'); // any | en | fr | none
  picks = $state('all'); // all | recommended | fave
  plex = $state(false);
  seen = $state('all'); // all | unwatched (hides the films marked as watched on this device)
  genre = $state('');
  decade = $state('');
  saga = $state(''); // a saga id from `sagas`
  distributor = $state(''); // one of `distributors`
  country = $state(''); // an ISO code from `countries`
  sort = $state('title');
  filtersOpen = $state(false); // the filters, scrolled away under the search bar, drop down again from it
  size = $state('m'); // poster size in the grid: s | m (kept on this device)
  barFolded = $state(false); // the search bar is folded and carries the tools (size, sort, surprise)
  toolsAway = $state(false); // the tools above the grid are off the screen (phones then show them in the filters)

  setSize(v) {
    this.size = v;
    try {
      localStorage.setItem(SIZE_KEY, v);
    } catch {
      // storage blocked: the choice just doesn't survive a reload
    }
  }

  // borrow list (ids), the open film, the list panel, a short message, the film flashed by "surprise me"
  selection = $state([]);
  watched = $state([]); // ids of the films marked as watched (kept on the visitor's device)
  // phones: long-press a poster to start choosing several films (ids), then tap more; the set mode is "any chosen"
  bulk = $state([]);
  bulkSet = $derived(new Set(this.bulk));
  /** The chosen films that are in the current results (filters may have hidden some since). */
  bulkFilms = $derived(this.visible.filter((m) => this.bulkSet.has(m.id)));
  detail = $state(null);
  // dev server only: the posters picked in the popup (TMDb id -> { en?, fr? }), shown before the next sync
  posterPicks = $state({});
  trayOpen = $state(false);
  toast = $state(''); // the last message: kept after it is hidden, so the text is still there while it fades
  toastOn = $state(false);
  highlight = $state(null);

  t = (key, params) => translate(this.lang, key, params);
  get fmt() {
    return makeFormats(this.lang);
  }
  /** The poster file of a film in the page's language (English and French films keep their original one). */
  poster = (m) => this.posterPicks[m.id]?.[this.lang] ?? m.posters?.[this.lang] ?? m.posters?.en;

  /** Dev server only: save a poster choice for the page's language (null = back to the automatic one). */
  async pickPoster(m, path, fallback) {
    const res = await fetch('/__posters', {
      method: 'POST',
      body: JSON.stringify({ id: m.id, lang: this.lang, path })
    });
    if (!res.ok) throw new Error((await res.json()).error);
    this.posterPicks = { ...(await res.json()) };
    if (!path) this.posterPicks[m.id] = { ...this.posterPicks[m.id], [this.lang]: fallback };
  }

  /** Title in the page's language, with typographic apostrophes. */
  title = (m) => (m.titles[this.lang] ?? m.titles.en).replace(/'/g, '’');
  formatName = (f) => this.t(`format.${f}`);
  languageName = (code) => {
    if (LANGUAGE_NAMES[code]) return LANGUAGE_NAMES[code][this.lang];
    try {
      return new Intl.DisplayNames([this.lang], { type: 'language' }).of(code) ?? code;
    } catch {
      return code;
    }
  };
  /** What TMDb calls "XC" is Czechoslovakia (no ISO code for it, so Intl can't name it). */
  countryName = (code) => {
    if (code === 'XC') return this.lang === 'fr' ? 'Tchécoslovaquie' : 'Czechoslovakia';
    try {
      return new Intl.DisplayNames([this.lang], { type: 'region' }).of(code) ?? code;
    } catch {
      return code;
    }
  };
  genreName = (g) => (this.lang === 'fr' ? (GENRES_FR[g] ?? g) : g);
  sagaName = (id) => (sagaById.get(id)?.name[this.lang] ?? '').replace(/'/g, '’');

  // ── filtering ─────────────────────────────────────────────────────────
  /**
   * Does a film pass the filters? `skip` leaves one of the five selects out ('genre', 'saga', 'decade', 'country' or
   * 'distributor'): that is how a select counts its choices, against every other filter but itself.
   */
  matchesExcept = (m, skip) => {
    if (this.formats.length && !m.formats.some((f) => this.formats.includes(f))) return false;
    if (this.language === 'other') {
      if (['en', 'fr'].includes(m.language)) return false;
    } else if (this.language !== 'all' && m.language !== this.language) return false;
    if (this.subs === 'none') {
      if (m.subtitles.fr || m.subtitles.en) return false;
    } else if (this.subs !== 'any' && !m.subtitles[this.subs]) return false;
    if (this.picks === 'fave' ? m.tier !== 'fave' : this.picks === 'recommended' && !m.tier)
      return false;
    if (this.plex && !m.plex) return false;
    if (this.seen === 'unwatched' && this.isWatched(m)) return false;
    if (skip !== 'genre' && this.genre && !m.genres.includes(this.genre)) return false;
    if (skip !== 'decade' && this.decade && decadeOf(m) !== +this.decade) return false;
    if (skip !== 'saga' && this.saga && m.saga !== this.saga) return false;
    if (skip !== 'distributor' && this.distributor && !m.distributors?.includes(this.distributor))
      return false;
    if (skip !== 'country' && this.country && !m.countries?.includes(this.country)) return false;
    const words = norm(this.query).split(/\s+/).filter(Boolean);
    return words.every((w) => m.search.includes(w));
  };
  matches = (m) => this.matchesExcept(m, ''); // (a function of one argument: it is passed to filter())

  /** How many films each choice of the selects would show, given every OTHER active filter: { genre: { Drama: 12 }, ... }. */
  facets = $derived.by(() => {
    const out = { genre: {}, saga: {}, decade: {}, country: {}, distributor: {} };
    const add = (facet, key) => key && (out[facet][key] = (out[facet][key] ?? 0) + 1);
    for (const m of movies) {
      if (this.matchesExcept(m, 'genre')) m.genres.forEach((g) => add('genre', g));
      if (this.matchesExcept(m, 'saga')) add('saga', m.saga);
      if (this.matchesExcept(m, 'decade')) add('decade', decadeOf(m) && String(decadeOf(m)));
      if (this.matchesExcept(m, 'country')) m.countries?.forEach((c) => add('country', c));
      if (this.matchesExcept(m, 'distributor'))
        m.distributors?.forEach((d) => add('distributor', d));
    }
    return out;
  });

  visible = $derived.by(() => {
    const cmp = SORTS[this.sort];
    return movies.filter(this.matches).sort((a, b) => cmp(a, b, this.lang));
  });

  get activeFilters() {
    return (
      this.formats.length +
      (this.language !== 'all') +
      (this.subs !== 'any') +
      (this.picks !== 'all') +
      this.plex +
      (this.seen !== 'all') +
      !!this.genre +
      !!this.decade +
      !!this.saga +
      !!this.distributor +
      !!this.country +
      !!this.query.trim()
    );
  }
  resetFilters() {
    this.query = '';
    this.formats = [];
    this.language = 'all';
    this.subs = 'any';
    this.picks = 'all';
    this.plex = false;
    this.seen = 'all';
    this.genre = '';
    this.decade = '';
    this.saga = '';
    this.distributor = '';
    this.country = '';
  }
  /** A saga reads best in release order: picking one switches the sort (it can be changed back). */
  setSaga(id) {
    this.saga = id;
    if (id) this.sort = 'oldest';
  }
  toggleFormat(f) {
    this.formats = this.formats.includes(f)
      ? this.formats.filter((x) => x !== f)
      : [...this.formats, f];
  }

  /** Scroll to a random film of the current results and flash it. */
  // scroll to a random film, make it blink once there, then open its details
  #surprise = null; // the latest draw: a second click while one runs takes over
  async surprise() {
    const pool = this.visible;
    if (!pool.length) return;
    const m = pool[Math.floor(Math.random() * pool.length)];
    const draw = (this.#surprise = {});
    this.highlight = null;
    await scrollTo(document.getElementById(`m${m.id}`));
    if (this.#surprise !== draw) return;
    this.highlight = m.id;
    await new Promise((r) => setTimeout(r, BLINK_MS));
    if (this.#surprise !== draw) return;
    this.highlight = null;
    this.detail = m;
  }

  // ── borrow list ───────────────────────────────────────────────────────
  get picked() {
    return this.selection.map((id) => byId.get(id)).filter(Boolean);
  }
  isPicked = (m) => this.selection.includes(m.id);
  toggle(m) {
    this.selection = this.isPicked(m)
      ? this.selection.filter((id) => id !== m.id)
      : [...this.selection, m.id];
    this.save();
  }
  clearSelection() {
    this.selection = [];
    this.trayOpen = false;
    this.save();
  }
  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.selection));
    } catch {
      // private mode or storage blocked: the list just doesn't survive a reload
    }
  }

  // ── watched ───────────────────────────────────────────────────────────
  isWatched = (m) => this.watched.includes(m.id);
  toggleWatched(m) {
    this.watched = this.isWatched(m)
      ? this.watched.filter((id) => id !== m.id)
      : [...this.watched, m.id];
    this.saveWatched();
  }
  saveWatched() {
    try {
      localStorage.setItem(WATCHED_KEY, JSON.stringify(this.watched));
    } catch {
      // private mode or storage blocked: the marks just don't survive a reload
    }
  }

  // ── choosing several films (phones) ───────────────────────────────────
  get bulkMode() {
    return this.bulk.length > 0;
  }
  get allBulk() {
    return this.visible.length > 0 && this.bulkFilms.length === this.visible.length;
  }
  isBulk = (m) => this.bulkSet.has(m.id);
  startBulk(m) {
    if (!this.isBulk(m)) this.bulk = [...this.bulk, m.id];
  }
  /** Tapping the last chosen film again leaves the mode (it is "any film chosen"). */
  toggleBulk(m) {
    this.bulk = this.isBulk(m) ? this.bulk.filter((id) => id !== m.id) : [...this.bulk, m.id];
  }
  /** All the films of the current results, or none of them when they all are chosen already. */
  toggleAllBulk() {
    this.bulk = this.allBulk ? [] : this.visible.map((m) => m.id);
  }
  clearBulk() {
    this.bulk = [];
  }
  markBulkWatched() {
    const films = this.bulkFilms;
    if (!films.length) return;
    this.watched = [...new Set([...this.watched, ...films.map((m) => m.id)])];
    this.saveWatched();
    this.bulk = [];
    this.notify(this.t('bulk.done', { n: films.length }));
  }

  /** The list as plain text, in the page's language, ready to paste into any message. */
  listText() {
    const items = this.picked;
    const lines = items.map((m, i) => {
      const formats = [...m.formats.map(this.formatName), ...(m.plex ? ['Plex'] : [])].join(', ');
      return `${i + 1}. ${this.title(m)}${m.year ? ` (${m.year})` : ''}${formats ? ` – ${formats}` : ''}`;
    });
    const intro = this.t('share.intro', { n: items.length });
    return [intro, '', ...lines, ...(config.siteUrl ? ['', config.siteUrl] : [])].join('\n');
  }

  notify(message) {
    this.toast = message;
    this.toastOn = true;
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => (this.toastOn = false), 2600);
  }

  // ── language ──────────────────────────────────────────────────────────
  applyLang(l) {
    this.lang = l;
    if (typeof document !== 'undefined') document.documentElement.lang = l;
  }
  setLang(l) {
    this.applyLang(l);
    syncParam('lang', l);
  }

  /**
   * Initial state: ?lang=fr|en, else the page's own language (the /fr/ page), else the browser's; and the borrow list
   * saved on this device.
   */
  init(pageLang = null) {
    const lang = new URLSearchParams(location.search).get('lang')?.toLowerCase();
    this.applyLang(lang === 'fr' || lang === 'en' ? lang : (pageLang ?? browserLang()));
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
      this.selection = saved.filter((id) => byId.has(id));
    } catch {
      this.selection = [];
    }
    try {
      const saved = JSON.parse(localStorage.getItem(WATCHED_KEY) ?? '[]');
      this.watched = saved.filter((id) => byId.has(id));
    } catch {
      this.watched = [];
    }
    try {
      const size = localStorage.getItem(SIZE_KEY);
      if (['s', 'm'].includes(size)) this.size = size;
    } catch {
      // storage blocked
    }
    if (import.meta.env.DEV)
      fetch('/__posters')
        .then((r) => r.json())
        .then((picks) => (this.posterPicks = picks))
        .catch(() => {}); // not served by the dev server: the posters of the last sync stay
  }
}

export const app = new App();
