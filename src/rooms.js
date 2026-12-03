// Content and look for each of the five halls.
// Halls 1–3 are historical; halls 4–5 are written from the museum's 2046 vantage point.
// (Room spacing is computed from hall.glb's length in main.js.)
//
// Each hall has:
//   items    – lines shown on the big wall screen (they light up as you approach)
//   exhibits – four pedestals; walk up to one and press E (or tap) to examine it.
//              `icon` picks the hologram shape (see HOLOGRAMS in exhibits.js).

export const ROOMS = [
  {
    years: '2006 – 2013',
    title: 'The Connected Pocket',
    light: 0x7fb8ff,
    fog: { color: 0x0b1424, density: 0.045 },
    items: [
      '2007 · The smartphone goes mainstream',
      '2008 · Large Hadron Collider switches on',
      '2012 · Higgs boson discovered',
      '2012 · CRISPR-Cas9 gene editing described',
    ],
    exhibits: [
      { year: '2007', title: 'The smartphone', icon: 'phone',
        text: 'A phone, a camera, a map and the whole web fit into one pocket. Within a decade, most of humanity was online.' },
      { year: '2008', title: 'Large Hadron Collider', icon: 'ring',
        text: 'A 27 km ring under the French–Swiss border starts smashing protons together to probe the smallest pieces of matter.' },
      { year: '2012', title: 'The Higgs boson', icon: 'atom',
        text: 'Physicists find the particle that explains why other particles have mass, nearly fifty years after it was predicted.' },
      { year: '2012', title: 'CRISPR-Cas9', icon: 'dna',
        text: 'A bacterial defence system becomes a precise tool for editing DNA, opening the door to new medicines.' },
    ],
  },
  {
    years: '2014 – 2021',
    title: 'Listening to the Universe',
    light: 0xb48cff,
    fog: { color: 0x150c24, density: 0.05 },
    items: [
      '2015 · Gravitational waves detected',
      '2015 · Reusable orbital rocket lands',
      '2019 · First image of a black hole',
      '2020 · mRNA vaccines · AlphaFold',
    ],
    exhibits: [
      { year: '2015', title: 'Gravitational waves', icon: 'wave',
        text: 'Two black holes merge 1.3 billion light-years away, and LIGO feels space itself ripple, as Einstein predicted.' },
      { year: '2015', title: 'A rocket lands itself', icon: 'rocket',
        text: 'An orbital booster flies back and lands upright. Reusable rockets make reaching space far cheaper.' },
      { year: '2019', title: 'A black hole, seen', icon: 'blackhole',
        text: 'Eight telescopes across the planet act as one Earth-sized dish to photograph the shadow of a black hole in M87.' },
      { year: '2020', title: 'mRNA vaccines & AlphaFold', icon: 'protein',
        text: 'Vaccines are designed in days, and an AI predicts how proteins fold, solving a fifty-year-old puzzle of biology.' },
    ],
  },
  {
    years: '2022 – 2029',
    title: 'Machines That Speak',
    light: 0xffb36b,
    fog: { color: 0x22140a, density: 0.04 },
    items: [
      '2022 · James Webb sees the early cosmos',
      '2022 · Fusion ignition achieved',
      '2023 · Language models reach the public',
      '2020s · Solar becomes the cheapest power',
    ],
    exhibits: [
      { year: '2022', title: 'James Webb Space Telescope', icon: 'mirror',
        text: 'A golden, folding mirror a million miles from Earth sees galaxies that formed shortly after the Big Bang.' },
      { year: '2022', title: 'Fusion ignition', icon: 'sun',
        text: 'For the first time, a fusion experiment releases more energy than the lasers put into it: a small sun, for an instant.' },
      { year: '2023', title: 'Machines that speak', icon: 'brain',
        text: 'Language models move from labs into everyday life, writing, translating and explaining for hundreds of millions.' },
      { year: '2020s', title: 'The cheapest power', icon: 'solar',
        text: 'Solar panels become the cheapest source of electricity in history, and are installed faster than anything before.' },
    ],
  },
  {
    years: '2030 – 2037',
    title: 'The Green Turn',
    light: 0x6dffb0,
    fog: { color: 0x07201a, density: 0.05 },
    items: [
      'Grids run mostly on renewables',
      'Humans return to the Moon to stay',
      'Gene therapies cure inherited diseases',
      'AI co-authors scientific discovery',
    ],
    exhibits: [
      { year: '2032', title: 'The renewable grid', icon: 'wind',
        text: 'Sun, wind and giant batteries now carry most of the world’s grids. Smokestacks become museum pieces.' },
      { year: '2033', title: 'A home on the Moon', icon: 'moon',
        text: 'A small crewed base at the lunar south pole stays inhabited year-round, mining ice for water and fuel.' },
      { year: '2035', title: 'One-shot cures', icon: 'dna',
        text: 'Gene therapies cure sickle-cell disease and dozens of inherited conditions with a single treatment.' },
      { year: '2036', title: 'AI as a lab partner', icon: 'brain',
        text: 'Teams of scientists and AI systems design new materials and drugs in weeks instead of decades.' },
    ],
  },
  {
    years: '2038 – 2046',
    title: 'Toward Other Worlds',
    light: 0xff6b8b,
    fog: { color: 0x240a12, density: 0.035 },
    items: [
      'First crewed mission to Mars',
      'Commercial fusion reaches the grid',
      'Global life expectancy passes 80',
      'And the next forty years begin…',
    ],
    exhibits: [
      { year: '2039', title: 'Footprints on Mars', icon: 'planet',
        text: 'Six astronauts land in Jezero crater after a seven-month journey. Billions watch the first step live.' },
      { year: '2041', title: 'Fusion on the grid', icon: 'sun',
        text: 'The first commercial fusion plant sends steady, clean power into the grid, decades after “thirty years away”.' },
      { year: '2044', title: 'Eighty, everywhere', icon: 'heart',
        text: 'Thanks to vaccines, clean water and cheap diagnostics, global life expectancy passes 80 years.' },
      { year: '2046', title: 'Your turn', icon: 'spark',
        text: 'Every hall in this museum started with someone curious. The next forty years are waiting to be built.' },
    ],
  },
];
