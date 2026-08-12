// Raw content pools and templates for the station news/log generation
// engine — space-station-content-design.md Part 5, sections 5.3-5.4 and
// 5.7-5.10, per space-station-phase7a-newspaper.md. Pure data; the
// generation logic (rolling, slot-filling, weighting) lives in
// engine/stationNews.ts.

// 5.3 — Crew morale events. All 60 approved as-is.
export const CREW_MORALE_EVENTS: string[] = [
  'A surprise real-coffee shipment turns the mess hall into a weeklong social hub.',
  "A crew member's homemade hot sauce goes viral station-wide and gets added to the menu.",
  'First-ever harvest of strawberries from the ag ring makes the rounds as a treat.',
  'An informal cook-off crowns a "chef of the month," winner exempt from kitchen duty.',
  'The long-broken ice cream machine finally gets fixed.',
  'A visiting chef (Earth exchange or goodwill visit) runs a one-night tasting menu.',
  'A zero-g racquetball court opens in the hub.',
  'An unexpectedly well-attended crew talent show becomes an annual tradition.',
  'Movie night gets a real projector after years of a fuzzy screen.',
  'An off-duty crew band forms and plays a surprise first gig.',
  'Karaoke night takes off, especially with security staff.',
  'A ring-vs-ring trivia tournament crowns "smartest ring" bragging rights.',
  'A new VR arcade cabinet gets a discounted after-hours crew rate.',
  'Silent-disco headsets solve the old noise complaints and dance night comes back.',
  'A 20-year veteran gets a proper send-off retirement party.',
  '"Employee of the month" board gets reinstated after crew ask for it back.',
  'A director publicly credits a crew member by name for a hard technical fix.',
  'The station hits a big safety-record milestone and gets a half-day off.',
  'A long-serving crew member\'s portrait goes up on a "founders wall."',
  'Two crew who met and married on-station get a small station-hosted ceremony.',
  'Crew vote to name a new ring\'s plaza after a beloved retired director.',
  'A suggestion-box idea actually gets implemented, visibly.',
  'Hot water pressure finally gets fixed in a long-neglected block.',
  'Station-wide mattress replacement after years of complaints.',
  'A quiet reading nook opens, informally run by a volunteer crew member.',
  'Personal-quarters lighting upgrade lets crew adjust color temp for sleep.',
  'A small-pet pilot program lets some crew keep an approved animal.',
  'Laundry turnaround time gets cut in half with new machines.',
  'A "quiet ring" gets informally designated for crew wanting distance from tourist noise.',
  'Gym equipment upgrade plus a popular new fitness instructor.',
  'A monthly newcomer mixer becomes a beloved fixture.',
  'A zero-g "cage ball" interdepartmental league forms.',
  'A crew-run language-exchange meetup takes off with immigrant crew.',
  'A station-wide "bring your kid to work" day.',
  'A quiet knitting/crochet circle turns out to be one of the most-attended clubs on the station.',
  'A veteran-rookie mentorship pairing gets informally credited with cutting early turnover.',
  'Crew throw a surprise welcome-back gathering for someone off a long mining tour.',
  'A weekly board-game night becomes a genuine institution.',
  "Earth issues a formal commendation for the station's safety or research record.",
  'A positive human-interest feature about the station runs on Earth news.',
  'Tourist reviews hit a milestone average rating; management thanks the staff.',
  'A Science & Education patent pays out big, and a cut goes to crew as a bonus.',
  'The station wins a (rare, faintly absurd) inter-station "best-run facility" vote.',
  'A warm first encounter with a new alien visitor group becomes a point of pride.',
  'An unplanned half-day is granted after a hard stretch, framed as thanks.',
  'A flexible "float day" banked-time-off policy gets introduced.',
  'A trial of reduced shift rotation in one department gets good feedback.',
  'A meditation/quiet room opens near a high-stress department like docking ops.',
  'A well-liked director holds an informal "ask me anything" session.',
  'The Station Director personally shows up at a shift change just to say thanks.',
  'A long-simmering grievance finally gets resolved fairly, and visibly.',
  'A cross-department shadowing program leaves people with more goodwill and fewer friction points.',
  'A blameless post-incident review process makes people feel safer reporting near-misses.',
  'A striking meteor shower turns into an impromptu star-watching party on the observation deck.',
  "An especially vivid pass over Earth's aurora draws a crowd to the windows.",
  'A prospector comes home with a solid (if not legendary) find and it becomes a small station-wide moment.',
  "A visiting alien teaches a surprisingly popular dance or game from their homeworld.",
  "The station's first baby in years is born, and a spontaneous gift drive follows.",
  "The tourist arcade's first five-star review gets read aloud at a morning meeting, to general delight.",
  'A volunteer "clean sweep" of a neglected common area turns into an impromptu party once it\'s done.',
];

// 5.4 — Comic newspaper rumors, explicitly not-serious.
export const NEWSPAPER_RUMORS: string[] = [
  "A crew member swears their houseplant has started responding to morning meeting announcements before they're made.",
  'Someone in Docking Operations reports a supply crate that was definitely, certainly, one hundred percent empty when it arrived, and is now full of oranges.',
  'A tourist claims to have seen a station from a "future" visit, matching no current construction plans.',
  'The station cat (if any ring has one) is rumored to actually run Logistics.',
  'A vending machine on the entertainment ring is rumored to grant wishes, but only for correct exact change.',
  'An unconfirmed sighting of a second, identical version of the Station Director, seen doing an excellent job in two rings at once.',
];

// 5.4 — recurring community-board categories, played straight.
export const MISSING_PET_ANIMALS = ['cat', 'dog', 'giant lizard', 'parrot', 'ferret', 'rabbit', 'tortoise'];
export const ESCAPED_AG_ANIMALS = ['chicken', 'cow', 'pig', 'goat', 'kangaroo', 'koala', 'penguin', 'horse'];
export const ESCAPED_PREDATORS = ['lion', 'bear'];

// 5.7 — recurring club/hobby notices, each just needing a day/time slot.
export const CLUB_NOTICES = [
  'Poker tournament',
  'Chess club',
  'Morse code/ham radio licensing class',
  'Garden club',
  'Cozy mystery book club',
  'Thriller book club',
  'Romance book club',
  'Young adult book club',
  'History book club',
  'Memoir book club',
];
const CLUB_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const CLUB_TIMES = ['0800', '1200', '1600', '1800', '1900', '2000', '2100'];

export function rollClubDayTime(): string {
  const day = CLUB_DAYS[Math.floor(Math.random() * CLUB_DAYS.length)];
  const time = CLUB_TIMES[Math.floor(Math.random() * CLUB_TIMES.length)];
  return `${day}s at ${time}`;
}

// 5.7 — one-time/occasional special events, same name-pool-slot pattern as
// crew morale events. `requiredRingType`, when set, means the event only
// rolls if that ring is active.
import type { RingType } from '../types';

export const SPECIAL_EVENTS: { template: string; needsWinner: boolean; requiredRingType: RingType | null }[] = [
  { template: 'Cattle drive scheduled in the agriculture ring — humans and aliens asked to clear corridors for the herd and ranch hands.', needsWinner: false, requiredRingType: 'agriculture' },
  { template: "Weekly nudist club meeting and volleyball tournament on the entertainment ring's outermost-rim sun deck.", needsWinner: false, requiredRingType: 'entertainment' },
  { template: 'All-you-can-eat pizza event announced.', needsWinner: false, requiredRingType: null },
  { template: 'All-you-can-eat sauerkraut event announced.', needsWinner: false, requiredRingType: null },
  { template: 'Ugliest dog contest — {winner} entered and took home the ribbon.', needsWinner: true, requiredRingType: null },
  { template: 'Ugliest human contest — {winner} won, to their apparent delight.', needsWinner: true, requiredRingType: null },
  { template: 'Frog jumping contest — {winner}\'s frog took the crown.', needsWinner: true, requiredRingType: null },
  { template: 'Turtle race — {winner}\'s turtle finished first, eventually.', needsWinner: true, requiredRingType: null },
  { template: 'Pie eating contest — {winner} finished first and regrets nothing.', needsWinner: true, requiredRingType: null },
  { template: "Kite flying scheduled in the research ring's wind tunnel.", needsWinner: false, requiredRingType: 'science-education' },
  { template: 'Weekly soccer league games continue in the entertainment ring.', needsWinner: false, requiredRingType: 'entertainment' },
];

// 5.7 — facilities/incident notices, templated with ring/level/location slots.
export function buildToiletBackupNotice(ringName: string, level: number): string {
  return `Toilets backed up in ${ringName}, Level ${level} — guests are directed to another level's facilities until repairs are complete.`;
}

export const SUN_DECK_PICKPOCKET_NOTICE =
  'Nudists at the sun deck are reporting pickpocketing. Guests are asked to secure valuables, wherever they might be keeping them.';

// 5.7 — bear sightings: curated 25-entry pool.
export const BEAR_SIGHTINGS_CURATED: string[] = [
  'Bear in the kitchen.',
  "Bear in someone's shower.",
  'Bear at the pub, demanding beer.',
  'Bear in the swimming pool.',
  'Bear spectating a chess match.',
  'Bear paw prints in spilled flour at the bakery.',
  "Bear at the nudist club's ping-pong table.",
  'Bear seen stealing a pot of coffee.',
  'Bear showing up for zero-g flying lessons.',
  'Bear in the dining hall, microwaving a burrito.',
  'Bear makes a reservation to winter on the hotel deck.',
  'Bear rummaging through the pantry in Agriculture.',
  'Bear found asleep in a broom closet on Docking.',
  'Bear attending a book club meeting, silent but attentive.',
  'Bear riding the elevator up and down, declining to exit.',
  'Bear browsing the cookbook section of the library.',
  'Bear in the front row at movie night.',
  'Bear "helping" with the harvest in the agriculture ring.',
  'Bear waiting in line at the pizza counter.',
  'Bear spotted filling out a job application at Logistics.',
  'Bear found in the vending machine alcove, unclear how.',
  'Bear attempting to join the soccer match, no penalty called.',
  'Bear discovered napping in a docking bay cargo net.',
  'Bear seen at garden club, judged the tomatoes unkindly.',
  'Bear in the sauna, entertainment ring.',
  'Bear found operating (poorly) a treadmill.',
];

// 5.7 — bear mad-lib generator: "Bear sighted {activity} {location}."
export const BEAR_ACTIVITIES: string[] = [
  'napping in', 'rummaging through', 'browsing', 'waiting in line at',
  'attempting to operate the equipment at', '"helping" with the work at', 'spectating at',
  'hiding in', 'raiding', 'critiquing the produce at', 'requesting a room at',
  'stealing snacks from', 'wandering through', 'inspecting', 'snacking at',
  'applying for a job at', 'taking a bath in', 'joining the match at',
  'exploring', 'sleeping at',
];

export const BEAR_LOCATIONS: string[] = [
  'the kitchen', 'the pub', 'the swimming pool', 'the bakery', 'the library',
  'the docking bay', 'the agriculture ring', 'the Logistics office', 'the vending machine alcove',
  'the soccer field', 'the sauna', 'the elevator', 'chess club', 'book club',
  'the pizza counter', 'the hotel deck', 'the research ring wind tunnel', 'the zero-g hub',
  'movie night', 'the garden club meeting',
];

export function rollBearMadLib(): string {
  const activity = BEAR_ACTIVITIES[Math.floor(Math.random() * BEAR_ACTIVITIES.length)];
  const location = BEAR_LOCATIONS[Math.floor(Math.random() * BEAR_LOCATIONS.length)];
  return `Bear sighted ${activity} ${location}.`;
}

// 5.7 — the overheard parrot: a weighted line pool, "Read more books!" heaviest.
export const PARROT_LINES: { text: string; weight: number }[] = [
  { text: 'Read more books!', weight: 6 },
  { text: 'Workers of the ring, unite!', weight: 1 },
  { text: 'The means of production belong to the crew!', weight: 1 },
  { text: 'Back to work, comrade!', weight: 1 },
  { text: 'Pizza! Beer! Now!', weight: 1 },
  { text: 'I refuse to be caged, this is a metaphor!', weight: 1 },
  { text: 'Polly wants a raise!', weight: 1 },
  { text: 'Solidarity forever, or at least until dinner!', weight: 1 },
  { text: 'Somebody water the ferns!', weight: 1 },
  { text: "Objection! Sustained! I don't know what that means!", weight: 1 },
  { text: 'The rent is too high, and so am I!', weight: 1 },
  { text: 'Read more books, seriously!', weight: 2 },
  { text: 'Tell the Station Director I said hello, and also read more books!', weight: 1 },
];

// 5.9 — the canonical hard-coded paired entry, verbatim, filed under the
// orbital suite guest category.
export const TOWEL_REVIEW_PART_1 =
  "Before I got here, I demanded that the bath towels in my suite match the bed sheets and blankets, color Fresh Lemon #fffa6b, but when I arrived they were Stale Lemon #fffc69! I was shocked and mortified. There is no excuse for such a blatant and I must say hostile mistake! It took six days to boost the correct color towels into orbit, one entire day to match my suite's orbit, and four hours before the bell hop finally knocked at my hatch with the right towels, sheets, and blankets! Zero stars! Stay at the AI Station: it never makes mistakes!";

export const TOWEL_REVIEW_PART_2 =
  'Dear guests and crew. With much sorrow we inform you that a terrible and mysterious accident has been suffered by one of our private suite guests. Somehow this guest managed to open the inner door of an air lock; managed to seal the door behind her; managed to key in the secret distress override codes; and managed to punch the emergency decompression hatch-blowing switch. Radar has been tracking a human-size object heading away from the station, and barring outer orbit events, it will reach the Oort Cloud in approximately 6.63 × 10⁴ years from now. If inclined, send your prayers and thoughts to Galactic Longitude +140 degrees, 35 minutes, 12.3 seconds, Galactic Latitude -1 degrees 29 minutes 49.7 seconds. Our loss is k Per HIP 14382\'s gain. Eventually.';

// 5.10 / economics.md section 19 — celebrity suite guest reviews, tagged
// with a 0-8 dot rating. Where the review text explicitly states a star
// count (out of an implied 5), the dot value is that count scaled onto
// the 0-8 range (round(stars/5*8)); Venus and towel are the doc's two
// explicit zero-dot anchors. Reviews with no explicit star count are
// hand-rated to match their tone. This mapping is an implementation
// choice — the doc gives the text and the two anchors, not a full table.
export const CELEBRITY_SUITE_REVIEWS: { text: string; dots: number }[] = [
  {
    text:
      'Venus in the upper left quadrant of the bedroom ceiling was too bright, disturbing my sleep. Station Director refused to either rotate my suite, or move the planet. One star! I would give zero if Google would let me!',
    dots: 0,
  },
  { text: TOWEL_REVIEW_PART_1, dots: 0 },
  {
    text: 'The Milky Way view was acceptable. The sommelier recommended a Martian vintage I found pedestrian. Three stars.',
    dots: 5,
  },
  { text: 'Adequate. I have stayed in worse orbital facilities. The chandelier flickered twice.', dots: 4 },
  {
    text: 'The staff maintained appropriate discretion. The synthetic pepperoni was surprisingly authentic. Five stars.',
    dots: 8,
  },
  {
    text: 'I did not appreciate the bear sighting notice slipped under my door. Nevertheless, the pool was exceptional.',
    dots: 5,
  },
  { text: 'I requested the station stop rotating. They declined. Deducting one star.', dots: 2 },
  {
    text: 'The zero-gravity hub flying lesson was not included in my suite fee. I found this surprising and said so.',
    dots: 3,
  },
  { text: 'The mattress was adequate. I have slept on better mattresses in lower orbit.', dots: 4 },
  {
    text: 'Someone in an adjacent suite was playing a steel drum band at what I can only describe as an unreasonable hour.',
    dots: 2,
  },
  {
    text: "The station's rotation speed is slightly faster than I prefer. No one seemed interested in my opinion on this.",
    dots: 3,
  },
  { text: 'My breakfast arrived eleven minutes late. I timed it.', dots: 3 },
  { text: 'The view of Earth is lovely but it does keep moving.', dots: 5 },
  {
    text: 'I asked for still water. They brought sparkling. I did not complain at the time but I am complaining now.',
    dots: 3,
  },
  {
    text: 'The other guests in the tourist ring were visible through my window. I did not care for this.',
    dots: 2,
  },
  {
    text: 'The bear, if it was indeed a bear, had no business being in the corridor outside my suite at 3am. Four stars.',
    dots: 6,
  },
  {
    text: 'Perfectly pleasant. I would return if the coffee were hotter, the music quieter, and the staff less cheerful.',
    dots: 5,
  },
  {
    text: 'My late husband always said one should never stay anywhere one cannot complain about. This makes that difficult. Five stars.',
    dots: 8,
  },
  {
    text: 'I was assured this was the finest suite on the station. I have no way to verify this and it bothers me slightly.',
    dots: 4,
  },
  {
    text: 'The towels were folded into the shape of a small spacecraft. I appreciate the effort but prefer a simple rectangle.',
    dots: 5,
  },
  {
    text: 'Exceptional in every regard. I have already told seventeen people not to come here so I can keep it to myself.',
    dots: 8,
  },
];

// economics.md section 19 — celebrity guest mad-lib check-in template.
export const CELEBRITY_TITLE_POOL = [
  'Dr.', 'Dame', 'Sir', 'The Honorable', 'Professor', 'Chef',
  'Admiral (retired)', 'His Excellency', 'Maestro', 'Coach',
];
export const CELEBRITY_FIRST_NAMES = [
  'Valentina', 'Rodrigo', 'Oksana', 'Percival', 'Bettina', 'Kwame', 'Isadora',
  'Thaddeus', 'Luminița', 'Beaumont', 'Xiulan', 'Octavia', 'Desmond', 'Fatimah', 'Barnabas',
];
export const CELEBRITY_LAST_NAMES = [
  'Voss-Whitmore', 'Delacroix-Singh', 'Okonkwo', 'Flambeau', 'Tretiak', 'Abernathy',
  'Goldschmidt', 'Nkemdirim', 'Szymańska', 'Carruthers', 'Beausoleil', 'Nakashima-Park',
  'Throckmorton', 'Mbeki-Laurent', 'Finsterwald',
];
export const CELEBRITY_PROFESSIONS_BY_SUITE: Record<1 | 2 | 3 | 4, string[]> = {
  4: [
    'former head of state (undisclosed nation)', 'retired Supreme Court Justice',
    'heir to the Voss-Whitmore mining fortune', 'Academy Award–winning film director', 'galactic-class sommelier',
  ],
  1: [
    'three-time world chess champion', 'renowned asteroid geologist',
    'bestselling novelist of the Blood and Silk series', 'Olympic zero-g gymnastics gold medalist',
    'Martian colony liaison (unofficial)', 'celebrated neurosurgeon',
  ],
  2: [
    'three-time world chess champion', 'renowned asteroid geologist',
    'bestselling novelist of the Blood and Silk series', 'Olympic zero-g gymnastics gold medalist',
    'Martian colony liaison (unofficial)', 'celebrated neurosurgeon',
  ],
  3: [
    'beloved soap opera villain (seventeen consecutive years)', 'the inventor of synthetic pepperoni',
    'notorious art forger (acquitted)', "the solar system's most expensive divorce attorney",
  ],
};

// General tourist reviews (lighter cadence, tourist-arcade ring) — no
// curated pool exists in the design docs for these, unlike the celebrity
// suite pool; built as a small generic template set spanning the dot
// range, in the same spirit as the bear mad-lib generator.
export const GENERAL_TOURIST_REVIEW_FRAGMENTS: { text: string; dots: number }[] = [
  { text: 'Loved the view of Earth from our room. Staff were friendly the whole stay.', dots: 8 },
  { text: 'Fantastic trip overall — the zero-g activities were a highlight for the kids.', dots: 7 },
  { text: 'Really enjoyed ourselves. Food could have had more variety, but no real complaints.', dots: 6 },
  { text: 'A solid vacation. Rooms were clean, service was prompt.', dots: 5 },
  { text: 'It was fine. Nothing stood out, good or bad.', dots: 4 },
  { text: 'Line for the observation deck was longer than expected. Otherwise okay.', dots: 3 },
  { text: 'Our room was not ready at check-in and nobody seemed to know why.', dots: 2 },
  { text: 'Noisy corridors at night and a billing mixup we had to sort out ourselves.', dots: 1 },
  { text: 'Would not recommend. Multiple issues went unresolved during our stay.', dots: 0 },
];

// space-station-phase7a-addendum-fidgewick.md — Fidgewick is an
// established station resident from turn one (not a Phase 8 discovery).
// Items he's caught making off with, per the addendum's exact list.
export const FIDGEWICK_POCKET_PICKING_ITEMS: string[] = [
  'keys',
  'a pass card',
  'a security code',
  'a pair of glasses',
  'a wedding ring',
  'a comb',
];

// A single narrative moment, not a recurring template — fires at most
// once per game (station.fidgewickToxicDiscoveryFired).
export const FIDGEWICK_TOXIC_DISCOVERY_TEXT =
  "A member of the medical staff brushed against Fidgewick during a routine duct inspection and came away with a mild rash and a strange metallic taste that lingered for hours. Station medical has quietly updated the wiki: whatever Fidgewick actually is, direct skin contact is now discouraged station-wide. He seems unbothered by the news.";

// Occasional guest-suite incident, connected to the suite vacancy state
// from the re-rental addendum — a vacant suite is when this plausibly
// happens.
export function buildFidgewickShowerIncidentText(suiteNumber: number): string {
  return `Housekeeping arrived to prep Orbital Suite ${suiteNumber} for its next guest and found the shower freshly used and the towels in complete disarray. No sign of who — or what — had been there. Fidgewick, presumably, again.`;
}
