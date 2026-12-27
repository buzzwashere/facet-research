// Regenerates public/data/reports.json. Seeded, so the output is always the same.
// The cities are real places. The people, sources, and events are invented.
import { writeFileSync } from 'node:fs'

let seed = 20261227
const rand = () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const pick = (list) => list[Math.floor(rand() * list.length)]
/** Favors the start of the list, so some values are much more common than others. */
const pickSkewed = (list) => list[Math.floor(rand() ** 1.7 * list.length)]
const sample = (list, count) => {
  const rest = [...list]
  return Array.from({ length: count }, () => rest.splice(Math.floor(rand() * rest.length), 1)[0])
}

const cities = [
  ['London', 51.51, -0.13],
  ['New York', 40.71, -74.01],
  ['Paris', 48.86, 2.35],
  ['Washington', 38.91, -77.04],
  ['Tokyo', 35.68, 139.69],
  ['Berlin', 52.52, 13.4],
  ['Chicago', 41.88, -87.63],
  ['Los Angeles', 34.05, -118.24],
  ['Brussels', 50.85, 4.35],
  ['Manchester', 53.48, -2.24],
  ['Sydney', -33.87, 151.21],
  ['Toronto', 43.65, -79.38],
  ['Mumbai', 19.08, 72.88],
  ['São Paulo', -23.55, -46.63],
  ['Nairobi', -1.29, 36.82],
  ['Boston', 42.36, -71.06],
  ['Madrid', 40.42, -3.7],
  ['Seoul', 37.57, 126.98],
  ['Cape Town', -33.92, 18.42],
  ['Edinburgh', 55.95, -3.19],
].map(([name, lat, lon]) => ({ name, lat, lon }))

const people = [
  'Mara Ellingsworth', 'Tobias Renkfeld', 'Ines Cordovane', 'Desmond Achterby', 'Priya Valmonde',
  'Callum Strathbrook', 'Yuki Harunobe', 'Leonie Vasserman', 'Omar Belhadine', 'Greta Lindqvarn',
  'Rafael Montequina', 'Sinead Corrowan', 'Anton Dvorsakov', 'Noor Hashemira', 'Winston Aldergate',
  'Beatriz Solvanne', 'Kwame Osterfield', 'Hana Kirishawa', 'Lucian Thornquist', 'Amara Nwosuke',
]

const sources = ['Meridian Wire', 'The Daily Lantern', 'Northgate News', 'Harbor Press', 'Civic Ledger']

// Each story: headline, abstract, and nouns that would appear in the article body.
// `x` is { place, person }. An optional last entry limits which cities fit.
const stories = {
  Politics: [
    [(x) => `${x.place} council approves housing budget`, (x) => `Councillors in ${x.place} passed a budget that puts new money into affordable housing. ${x.person}, who led the negotiations, called the vote a turning point after months of delay.`, ['housing', 'budget', 'council', 'vote', 'tenants', 'taxes', 'developers', 'deficit']],
    [(x) => `Voters in ${x.place} head to the polls`, (x) => `Polling stations opened early in ${x.place} for a closely watched election. Campaigners for ${x.person} said turnout would decide the result.`, ['election', 'turnout', 'ballots', 'campaign', 'candidates', 'polls', 'vote', 'coalition']],
    [(x) => `Climate bill divides lawmakers in ${x.place}`, (x) => `A bill to cut emissions from buildings has split the governing coalition. ${x.person} urged colleagues in ${x.place} to accept a slower timetable.`, ['climate', 'emissions', 'legislation', 'coalition', 'energy', 'lobbyists', 'vote', 'targets']],
    [(x) => `Trade talks resume in ${x.place}`, (x) => `Negotiators returned to ${x.place} to restart talks on tariffs. ${x.person} said a deal on farm goods was within reach.`, ['trade', 'tariffs', 'diplomacy', 'exports', 'farmers', 'treaty', 'negotiators', 'sanctions']],
    [(x) => `Transit funding inquiry opens in ${x.place}`, (x) => `A public inquiry will examine how money for rail upgrades was spent. ${x.person} is expected to give evidence in ${x.place} next week.`, ['inquiry', 'transit', 'railway', 'contracts', 'auditors', 'budget', 'evidence', 'taxes']],
  ],
  Sports: [
    [(x) => `Late goal sends ${x.place} into the final`, (x) => `A goal in stoppage time gave ${x.place} a place in the final. Captain ${x.person} praised a defense that held firm for most of the second half.`, ['football', 'final', 'goal', 'defense', 'stadium', 'supporters', 'coach', 'penalty']],
    [(x) => `Marathon record falls in ${x.place}`, (x) => `${x.person} broke the course record at the ${x.place} marathon in cool, still weather. Organizers said it was the largest field in the race's history.`, ['marathon', 'record', 'runners', 'race', 'training', 'weather', 'sponsors', 'medal']],
    [(x) => `${x.place} bids to host summer games`, (x) => `Officials in ${x.place} presented plans for new venues and an athletes' village. ${x.person}, who chairs the bid, said existing stadiums would cut the cost.`, ['olympics', 'stadium', 'athletes', 'budget', 'tourism', 'venues', 'bid', 'sponsors']],
    [(x) => `Star player signs with ${x.place} club`, (x) => `${x.person} has signed a three-year contract with a club in ${x.place}. The transfer ends a summer of speculation about the forward's future.`, ['transfer', 'contract', 'football', 'club', 'supporters', 'salary', 'coach', 'agent']],
    [(x) => `Tennis open begins in ${x.place} under new rules`, (x) => `Matches at the ${x.place} open will use a shorter tie-break this year. ${x.person} said the change would help players recover between rounds.`, ['tennis', 'tournament', 'rules', 'players', 'injuries', 'umpires', 'final', 'crowd']],
  ],
  Arts: [
    [(x) => `Lost painting goes on show in ${x.place}`, (x) => `A painting missing for eighty years has gone on display in ${x.place}. Curator ${x.person} traced it through a set of old auction records.`, ['painting', 'museum', 'exhibition', 'auction', 'curator', 'restoration', 'heritage', 'collectors']],
    [(x) => `${x.place} film festival opens with a debut`, (x) => `The ${x.place} film festival opened with a first feature by ${x.person}. The drama follows three sisters who inherit a failing cinema.`, ['film', 'festival', 'director', 'cinema', 'premiere', 'actors', 'audience', 'awards']],
    [(x) => `Theater reopens in ${x.place} after restoration`, (x) => `A century-old theater in ${x.place} has reopened after a long restoration. ${x.person} will direct the first production, a new comedy.`, ['theater', 'restoration', 'heritage', 'audience', 'architecture', 'director', 'donors', 'actors']],
    [(x) => `Novel set in ${x.place} wins book prize`, (x) => `${x.person} has won a major prize for a novel set in the back streets of ${x.place}. Judges praised its humor and its sense of place.`, ['novel', 'literature', 'prize', 'publisher', 'awards', 'readers', 'judges', 'translation']],
    [(x) => `Orchestra in ${x.place} names new conductor`, (x) => `${x.person} will lead the ${x.place} orchestra from next season. The conductor plans free concerts in schools across the city.`, ['orchestra', 'music', 'concert', 'conductor', 'schools', 'audience', 'donors', 'festival']],
  ],
  Business: [
    [(x) => `Chip maker plans factory near ${x.place}`, (x) => `A chip maker will build a factory outside ${x.place}, creating about two thousand jobs. Chief executive ${x.person} said construction would start in spring.`, ['factory', 'semiconductors', 'jobs', 'investment', 'exports', 'construction', 'energy', 'suppliers']],
    [(x) => `Rail strike disrupts ${x.place} commuters`, (x) => `Train services around ${x.place} were cut to a third as staff walked out over pay. Union leader ${x.person} said further strikes were planned.`, ['strike', 'railway', 'union', 'wages', 'commuters', 'transit', 'negotiators', 'jobs']],
    [(x) => `Shares slide after ${x.place} bank warns on profit`, (x) => `Shares in a ${x.place} bank fell sharply after it warned that profit would miss forecasts. ${x.person}, its finance chief, blamed rising loan losses.`, ['bank', 'shares', 'profit', 'loans', 'investors', 'inflation', 'regulators', 'markets']],
    [(x) => `Startup from ${x.place} raises money for battery recycling`, (x) => `A young company in ${x.place} has raised funds to recycle batteries from electric cars. Founder ${x.person} expects the first plant to open next year.`, ['startup', 'batteries', 'recycling', 'investment', 'energy', 'cars', 'factory', 'climate']],
    [(x) => `Tourism rebounds in ${x.place}`, (x) => `Hotels in ${x.place} report their busiest season in five years. ${x.person} of the visitors' bureau said long-haul travelers had returned.`, ['tourism', 'hotels', 'airlines', 'jobs', 'visitors', 'restaurants', 'investment', 'inflation']],
  ],
  Science: [
    [(x) => `Telescope team in ${x.place} spots distant planet`, (x) => `Astronomers in ${x.place} have found a rocky planet orbiting a dim star. ${x.person}, who led the study, said its size was close to Earth's.`, ['planet', 'telescope', 'astronomy', 'orbit', 'star', 'research', 'satellite', 'data']],
    [(x) => `${x.place} lab grows coral that resists heat`, (x) => `Researchers in ${x.place} have bred coral that survives warmer water. ${x.person} said field trials would begin within a year.`, ['coral', 'climate', 'ocean', 'research', 'laboratory', 'temperature', 'species', 'conservation']],
    [(x) => `Robot surgeon passes early trial in ${x.place}`, (x) => `A robot completed simple operations without help in a trial in ${x.place}. ${x.person} cautioned that wider use was still years away.`, ['robot', 'surgery', 'research', 'hospital', 'software', 'patients', 'safety', 'engineers']],
    [(x) => `Ancient settlement found under ${x.place} car park`, (x) => `Archaeologists in ${x.place} have uncovered homes from a settlement two thousand years old. ${x.person} said the pottery points to long-distance trade.`, ['archaeology', 'pottery', 'heritage', 'trade', 'excavation', 'museum', 'settlement', 'research']],
  ],
  Health: [
    [(x) => `${x.place} hospital opens early diagnosis center`, (x) => `A hospital in ${x.place} has opened a center to speed up cancer diagnosis. ${x.person} said most patients would have results within a week.`, ['hospital', 'cancer', 'patients', 'diagnosis', 'nurses', 'funding', 'screening', 'research']],
    [(x) => `Flu cases climb in ${x.place}`, (x) => `Doctors in ${x.place} are treating twice as many flu cases as last winter. Health officer ${x.person} urged older residents to get a vaccine.`, ['flu', 'vaccine', 'hospital', 'patients', 'winter', 'schools', 'outbreak', 'nurses']],
    [(x) => `Nurses in ${x.place} vote on new contract`, (x) => `Nurses in ${x.place} will vote on a contract that limits night shifts. ${x.person}, who speaks for the union, said safe staffing was the main issue.`, ['nurses', 'union', 'wages', 'contract', 'hospital', 'vote', 'staffing', 'patients']],
    [(x) => `Clean air zone cuts asthma visits in ${x.place}`, (x) => `Hospital visits for asthma have dropped since ${x.place} limited older cars. ${x.person} said children had benefited the most.`, ['asthma', 'pollution', 'cars', 'children', 'hospital', 'emissions', 'traffic', 'research']],
  ],
  Weather: [
    [(x) => `Storm brings flooding to ${x.place}`, (x) => `Heavy rain flooded streets and closed schools in ${x.place}. Emergency chief ${x.person} asked residents to avoid travel overnight.`, ['storm', 'flood', 'rain', 'rescue', 'schools', 'traffic', 'drainage', 'insurance']],
    [(x) => `Heat wave strains power supply in ${x.place}`, (x) => `Demand for cooling pushed the ${x.place} power grid close to its limit. ${x.person} said the city would open public cooling centers.`, ['heatwave', 'energy', 'temperature', 'electricity', 'hospital', 'climate', 'drought', 'water']],
    [(x) => `Snow closes ${x.place} airport`, (x) => `Flights from ${x.place} were canceled after a night of heavy snow. Airport manager ${x.person} expected runways to reopen by evening.`, ['snow', 'airport', 'flights', 'travelers', 'winter', 'airlines', 'traffic', 'ice'], (city) => city.lat > 40],
  ],
}

// Events away from any town. These have coordinates and no place name.
const remoteStories = [
  ['Weather', () => 'Storm strengthens over open water', (x) => `Forecasters are tracking a storm that gained strength overnight. ${x.person} said ships in the area had been told to change course.`, ['storm', 'ocean', 'ships', 'forecast', 'wind', 'satellite', 'rescue', 'rain']],
  ['Weather', () => 'Wildfire spreads through remote forest', (x) => `A wildfire has burned through forest far from the nearest town. ${x.person}, who is leading the crews, said wind was the main concern.`, ['wildfire', 'forest', 'wind', 'drought', 'rescue', 'smoke', 'firefighters', 'climate']],
  ['Science', () => 'Research ship maps unknown seabed ridge', (x) => `A survey ship has mapped a ridge that was missing from existing charts. ${x.person} said the data would improve tsunami models.`, ['ocean', 'research', 'ships', 'seabed', 'data', 'species', 'satellite', 'earthquake']],
  ['Science', () => 'Moderate earthquake recorded', (x) => `Sensors picked up a moderate earthquake away from populated areas. Seismologist ${x.person} said no damage had been reported.`, ['earthquake', 'data', 'sensors', 'research', 'rescue', 'tremors', 'geology', 'safety']],
  ['Sports', () => 'Solo sailor passes halfway point', (x) => `${x.person} has passed the halfway point of a solo voyage. The sailor reported a broken rudder but plans to continue.`, ['sailing', 'race', 'ocean', 'record', 'wind', 'ships', 'safety', 'sponsors']],
]

/** Details that only reports of one type have. The values follow the story order above. */
const topics = {
  Politics: ['policyArea', ['Housing', 'Elections', 'Climate', 'Trade', 'Transport']],
  Sports: ['sport', ['Football', 'Athletics', 'Olympics', 'Football', 'Tennis']],
  Arts: ['artForm', ['Visual art', 'Film', 'Theater', 'Literature', 'Music']],
  Business: ['industry', ['Technology', 'Transport', 'Finance', 'Energy', 'Tourism']],
  Science: ['field', ['Astronomy', 'Marine biology', 'Robotics', 'Archaeology']],
  Health: ['healthTopic', ['Cancer care', 'Infectious disease', 'Workforce', 'Air quality']],
  Weather: ['hazard', ['Flood', 'Heat wave', 'Snow']],
}
const remoteTopics = ['Storm', 'Wildfire', 'Oceanography', 'Geology', 'Sailing']
const extras = {
  Politics: ['governmentLevel', ['Local', 'National', 'International']],
  Weather: ['alertLevel', ['Advisory', 'Watch', 'Warning']],
}

const priorityOf = () => {
  const r = rand()
  return r < 0.2 ? 'high' : r < 0.6 ? 'medium' : 'low'
}
const round = (n) => Math.round(n * 100) / 100
const NEWEST = Date.UTC(2026, 11, 27, 12)
const DAY = 86_400_000

const reports = []

function add(type, topic, title, abstract, nouns, location, place) {
  const lead = pickSkewed(people)
  const others = sample(people.filter((p) => p !== lead), Math.floor(rand() * 3))
  const x = { place, person: lead }
  reports.push({
    type,
    title: title(x),
    abstract: abstract(x),
    keywords: sample(nouns, 4 + Math.floor(rand() * 2)),
    priority: priorityOf(),
    people: [lead, ...others],
    source: pickSkewed(sources),
    publishedAt: new Date(NEWEST - rand() ** 2 * 90 * DAY).toISOString(),
    location,
    details: { [topics[type][0]]: topic },
  })
}

for (const [type, list] of Object.entries(stories)) {
  for (const [i, [title, abstract, nouns, fits = () => true]] of list.entries()) {
    // Different cities for each repeat, so no headline appears twice.
    const chosen = new Set()
    while (chosen.size < 7) chosen.add(pickSkewed(cities.filter(fits)))
    for (const city of chosen) add(type, topics[type][1][i], title, abstract, nouns, { ...city }, city.name)
  }
}

for (const [i, [type, title, abstract, nouns]] of remoteStories.entries()) {
  for (const city of sample(cities, 6)) {
    const lat = round(city.lat + (rand() - 0.5) * 5)
    const lon = round(city.lon + (rand() - 0.5) * 5)
    add(type, remoteTopics[i], title, abstract, nouns, { name: null, lat, lon }, null)
  }
}

for (const report of reports) {
  const extra = extras[report.type]
  if (extra) report.details[extra[0]] = pick(extra[1])
}

reports.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
const withIds = reports.map((report, i) => ({ id: `NR-${reports.length - i + 1000}`, ...report }))

const file = new URL('../public/data/reports.json', import.meta.url)
writeFileSync(file, JSON.stringify(withIds, null, 2) + '\n')
console.log(`Wrote ${withIds.length} reports`)
