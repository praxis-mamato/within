// Live group classes (cohorts): the catalog, shared by the app, the /classes page's numbers and the
// claim-seat function. No imports, so it runs in both Deno and Node.

export interface CohortLink {
  title: string;
  about: string;
  url: string;
}

export interface Cohort {
  id: string;
  name: string;
  subtitle: string;
  hosts: string;
  /** Price in US cents. */
  amount: number;
  seats: number;
  /** Each class's start, ISO in UTC. */
  sessions: string[];
  minutes: number;
  /** The Stripe payment link that sells this cohort (live mode). */
  paymentLinkId: string;
  paymentLinkUrl: string;
  /** The video call for every class. */
  callUrl: string;
  /** Within membership that comes with a seat runs until this date. */
  membershipUntil: string;
  library: CohortLink[];
  weeks: string[];
}

export const COHORTS: Cohort[] = [
  {
    id: 'light-shadow-2027-02',
    name: 'Light & Shadow',
    subtitle: 'Know Yourself Through Sun, Moon & Rising',
    hosts: 'Maggie and Shannon',
    amount: 120000,
    seats: 6,
    // Tuesdays 8:30 pm Eastern (01:30 UTC the next day), Feb 2 to Mar 9, 2027.
    sessions: ['2027-02-03T01:30:00Z', '2027-02-10T01:30:00Z', '2027-02-17T01:30:00Z', '2027-02-24T01:30:00Z', '2027-03-03T01:30:00Z', '2027-03-10T01:30:00Z'],
    minutes: 90,
    paymentLinkId: 'plink_1UmeRkFE5pHE9OJKPDh0sT0H',
    paymentLinkUrl: 'https://buy.stripe.com/6oU3cvcdRgsd6Qa69B7IY00',
    callUrl: 'https://meet.google.com/agb-fcwf-cys',
    membershipUntil: '2027-06-09T23:59:00Z',
    library: [
      { title: 'The 12 zodiac sign archetypes', about: 'A goddess for each sign, with her light and her shadow.', url: 'https://www.canva.com/d/w2ldzjuXcFqG2mh' },
      { title: 'The elements and their colours', about: 'Fire, earth, air and water, sign by sign.', url: 'https://www.canva.com/d/BzHefLYoK0Qe0VL' },
      { title: 'The houses as rooms', about: 'The twelve houses, each furnished by its natural sign.', url: 'https://www.canva.com/d/fjIww4Orsnaa6q9' },
      { title: 'Handout: the four elements', about: 'One page to keep beside your chart.', url: 'https://www.canva.com/d/4yFMqJgVLSSsG47' },
      { title: 'Handout: know yourself', about: 'One page to keep beside your chart.', url: 'https://www.canva.com/d/vIhArz_yKVECCgs' },
      { title: 'Handout: know yourself (2)', about: 'One page to keep beside your chart.', url: 'https://www.canva.com/d/iE6GT9bHu_cVTpr' },
    ],
    weeks: [
      'Arriving, and your chart as a map',
      'The Sun: what lights you up',
      'The Moon: what you need to feel safe',
      'The Rising: how you meet the world',
      'The three together, and where they argue',
      'Living it, and the closing circle',
    ],
  },
];

export const cohortById = (id: unknown) => COHORTS.find((c) => c.id === id) ?? null;
export const cohortByPaymentLink = (id: unknown) => COHORTS.find((c) => c.paymentLinkId === id) ?? null;
/** The 1:1 reading that comes with every seat, booked like a live reading. */
export const COHORT_READING_PACKAGE = 'cohort-reading';
