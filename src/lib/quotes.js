// Lines from films, for the empty places of the site, in both page languages: the original line in English (French
// for Hiroshima mon amour), the French dubbing's in French, with the film's title in the page language.
// { line: { en, fr }, by: { en, fr }, film: { en, fr }, year, poster? } (poster: a tagline, not said in the film)

/** The empty borrow list: one of these at random, at each opening. */
export const EMPTY_LIST = [
  {
    line: {
      en: 'These aren’t the droids you’re looking for.',
      fr: 'Ce ne sont pas les droïdes que vous recherchez.'
    },
    by: { en: 'Obi-Wan Kenobi', fr: 'Obi-Wan Kenobi' },
    film: { en: 'Star Wars', fr: 'La Guerre des étoiles' },
    year: 1977
  },
  {
    line: {
      en: 'In space no one can hear you scream.',
      fr: 'Dans l’espace, personne ne vous entend crier.'
    },
    film: { en: 'Alien', fr: 'Alien' },
    year: 1979,
    poster: true
  },
  {
    line: {
      en: 'All those moments will be lost in time, like tears in rain.',
      fr: 'Tous ces moments se perdront dans l’oubli, comme les larmes dans la pluie.'
    },
    by: { en: 'Roy Batty', fr: 'Roy Batty' },
    film: { en: 'Blade Runner', fr: 'Blade Runner' },
    year: 1982
  },
  {
    line: { en: 'Nothing to see here!', fr: 'Circulez, il n’y a rien à voir !' },
    by: { en: 'Lt. Frank Drebin', fr: 'Lieutenant Frank Drebin' },
    film: {
      en: 'The Naked Gun: From the Files of Police Squad!',
      fr: 'Y a-t-il un flic pour sauver la reine ?'
    },
    year: 1988
  },
  {
    line: {
      en: 'You saw nothing in Hiroshima. Nothing.',
      fr: 'Tu n’as rien vu à Hiroshima. Rien.'
    },
    by: { en: 'Him', fr: 'Lui' },
    film: { en: 'Hiroshima mon amour', fr: 'Hiroshima mon amour' },
    year: 1959
  },
  {
    line: { en: 'There is no spoon.', fr: 'Il n’y a pas de cuillère.' },
    by: { en: 'Spoon Boy', fr: 'L’enfant à la cuillère' },
    film: { en: 'The Matrix', fr: 'Matrix' },
    year: 1999
  }
];

/** A page that doesn't exist: one of these at random. */
export const LOST = [
  {
    line: {
      en: 'I’m sorry, Dave. I’m afraid I can’t do that.',
      fr: 'Je suis désolé, Dave. Je crains de ne pas pouvoir faire ça.'
    },
    by: { en: 'HAL 9000', fr: 'HAL 9000' },
    film: { en: '2001: A Space Odyssey', fr: '2001, l’odyssée de l’espace' },
    year: 1968
  },
  {
    line: { en: 'Houston, we have a problem.', fr: 'Houston, on a un problème.' },
    by: { en: 'Jim Lovell', fr: 'Jim Lovell' },
    film: { en: 'Apollo 13', fr: 'Apollo 13' },
    year: 1995
  },
  {
    line: {
      en: 'Toto, I’ve a feeling we’re not in Kansas anymore.',
      fr: 'Toto, j’ai l’impression que nous ne sommes plus au Kansas.'
    },
    by: { en: 'Dorothy', fr: 'Dorothy' },
    film: { en: 'The Wizard of Oz', fr: 'Le Magicien d’Oz' },
    year: 1939
  },
  {
    line: { en: 'E.T. phone home.', fr: 'E.T. téléphone maison.' },
    by: { en: 'E.T.', fr: 'E.T.' },
    film: { en: 'E.T. the Extra-Terrestrial', fr: 'E.T. l’extra-terrestre' },
    year: 1982
  },
  {
    line: { en: 'I’ll be back.', fr: 'Je reviendrai.' },
    by: { en: 'The Terminator', fr: 'Le Terminator' },
    film: { en: 'The Terminator', fr: 'Terminator' },
    year: 1984
  }
];

/** One item of `list` at random. */
export const pick = (list) => list[Math.floor(Math.random() * list.length)];
