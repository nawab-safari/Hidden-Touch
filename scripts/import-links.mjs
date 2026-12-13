import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const target = resolve(root, 'public/archive-data.json');
const defaultSources = [
  { path: '/tmp/arena-coding-uploads/deeplinks categorized.txt', name: 'deeplinks categorized.txt', initialCategory: 'General archive', kind: 'categorized' },
  { path: '/tmp/arena-coding-uploads/deeplinks uncategorized.txt', name: 'deeplinks uncategorized.txt', initialCategory: 'Uncategorized & unchecked', kind: 'uncategorized' },
];
const categories = new Map([
  ['SEARCH ENGINES', 'Search engines'], ['WIKIS', 'Wikis'], ['Marketplaces and stores', 'Marketplaces & stores'],
  ['Hacking & Technology', 'Hacking & technology'], ['GAMES', 'Games'], ['VIDEO / MOVIE / SHOW', 'Video, movies & shows'],
  ['AUDIO', 'Audio'], ['BOOKS', 'Books'], ['CHANS / FORUMS / BOARDS / BBS', 'Forums & boards'],
  ['Porn & Erotica', 'Adult content'], ['BLOGS', 'Blogs'], ['SOCIAL NETWORKS', 'Social networks'],
  ['Chat & mail services', 'Chat & mail'], ['Journalists, whistle-blowers & Activists', 'Journalists & activists'],
  ['FOR HIRE', 'For hire'], ['Hosting services', 'Hosting services'], ['Media, music, movies, art, cartoons, comics etc*', 'Media & art'],
  ['PASTEBINS', 'Pastebins'], ['SITELISTS / DIRECTORY', 'Directories'], ['BETTING', 'Betting'],
  ['BTC / MIXERS / WASHERS', 'Crypto & mixers'], ['MISC', 'Miscellaneous'], ['Uncategorized & unchecked', 'Uncategorized & unchecked'],
]);

const clean = (value = '') => value.replace(/\u0000/g, '').replace(/\s+/g, ' ').replace(/^[\s?–—:>\-]+|[\s?–—:>\-]+$/g, '').trim();
const urlPattern = /\b(?:https?|ircs?):\/\/[^\s<>"']+/gi;
const danger = /\b(?:malware|trojan|bot[ -]?net|ransomware|dox(?:bin|xing)?|carding|carded|cloned? (?:cc|cards?|credit|paypal)|stolen|counterfeit|fake (?:id|passport|bill)|hacker for hire|hacking service|hackers? for hire|rent[ -]?a[ -]?hacker|ddos|exploit|0day|zero[ -]?day|crack(?:ed|ing)?|phish|scam|ponzi|fraud|guns?|ammo|weapons?|firearms?|cocaine|mdma|lsd|psychedelics?|drugs?|weed|cannabis|hash|blackmail|hitman|contract killer|assassin|credit[ -]?card dealer|ccs|cvv2|laundry|mixer|mixing|tumbling|anonymizer|multiplier|double(?:time| your)|100x|risk free money|gift cards|payment with bitcoin|free bitcoin|bitcoin generator)\b/i;
const caution = /\b(?:caution|clone\??|suspicious|uncensored|unchecked|untrusted|invite only|forbidden|leak(?:ed|s)?|hacked|hack(?:er|ing)?|darknet|dark web|deep web|hidden wiki|marketplace|market|casino|betting|adult|porn|erotic|xxx|cam(?:s)?|escort|fetish)\b/i;
const exploit = /\b(?:child porn(?:ography)?|child sexual|csam|preteen|pre-teen|little girls|jailbait|jail bait|boy vids|boy videos|boy stories|extreme boy|3d boys|loli advocacy|loli(?:ta)?(?:\s|$)|underage|under-age|minor(?:s)?|pedophil(?:e|ia)|paedophil(?:e|ia)|cp\??)\b|(?:^|[.\-])(?:jailbait|boyvids|boysop|3dboys|preteen|loli|childporn)/i;
const ambiguousExploit = /\b(?:girls released|boy(?:s)?|teen(?:s|age|ager)?|young (?:girls?|boys?))\b/i;

function classify(title, category, url) {
  const text = `${title} ${url}`;
  if (danger.test(text) || category === 'Marketplaces & stores' || category === 'Betting' || category === 'Crypto & mixers' || category === 'Adult content') return 'high';
  if (caution.test(text) || category === 'Wikis' || category === 'Directories' || category === 'For hire') return 'suspicious';
  return 'unverified';
}

function trimUrl(value) { return value.replace(/[.,;!]+$/g, '').replace(/[)\]}]+$/g, ''); }

export function canonicalUrl(value) {
  const parsed = new URL(value);
  return `${parsed.protocol}//${parsed.hostname.toLowerCase()}${parsed.port ? `:${parsed.port}` : ''}${parsed.pathname.replace(/\/$/, '')}${parsed.search}${parsed.hash}`;
}

export function parseLinks(input, options = {}) {
  const { source = 'deeplinks categorized.txt', initialCategory = 'General archive', kind = 'categorized', withheldKeys = new Set() } = options;
  const entries = [];
  const occurrences = new Map();
  let category = initialCategory;
  let rawCount = 0;
  let withheld = 0;
  let rawLine = 0;

  for (const line of input.split(/\r?\n/)) {
    rawLine += 1;
    const content = line.trim();
    if (categories.has(content)) { category = categories.get(content); continue; }
    const matches = [...content.matchAll(urlPattern)];
    if (!matches.length) continue;

    for (const match of matches) {
      rawCount += 1;
      const url = trimUrl(match[0]);
      let parsed;
      try { parsed = new URL(url); } catch { continue; }
      if (!['http:', 'https:', 'irc:', 'ircs:'].includes(parsed.protocol) || !parsed.hostname) continue;
      const prefix = clean(content.slice(0, match.index));
      const suffix = clean(content.slice(match.index + match[0].length));
      const heading = prefix && !/^link collection by$/i.test(prefix) ? prefix : suffix;
      const key = canonicalUrl(url);
      const name = heading || `Unlabeled endpoint ${String(entries.length + 1).padStart(3, '0')}`;
      const ambiguous = ambiguousExploit.test(name) && !/\b(?:18|adult|education|school|community|chat|forum|scout)\b/i.test(name) && (category === 'Adult content' || kind === 'uncategorized');
      if (exploit.test(`${name} ${url}`) || ambiguous || (category === 'Adult content' && /(?:boys|child|loli|jailbait|underage|preteen)/i.test(`${name} ${url}`))) {
        withheld += 1;
        withheldKeys.add(key);
        continue;
      }
      const explicitAdult = /\b(?:porn|erotic|fetish|scat|xxx|sex(?:y)?|pee(?:ing)?|fappening|nude|nordic|nigger|pussy|girls released|hidden cam|live hardcore|sisters|dildo|boobjobs|nordic scandinavian|hard dick|masturbate|horny|adult comics)\b/i.test(name);
      const title = explicitAdult ? `Adult content reference ${String(entries.length + 1).padStart(3, '0')}` : name;
      const entry = {
        id: String(entries.length + 1).padStart(3, '0'),
        sourceSequence: rawCount,
        title: title.length > 125 ? `${title.slice(0, 122)}…` : title,
        url,
        hostname: parsed.hostname,
        category,
        risk: classify(title, category, url),
        protocol: parsed.protocol.replace(':', ''),
        duplicate: occurrences.has(key),
        source,
        sources: [source],
        kind,
        line: rawLine,
      };
      occurrences.set(key, true);
      entries.push(entry);
    }
  }

  return { source, kind, rawCount, withheld, unique: occurrences.size, entries };
}

export function mergeLinkSources(sources) {
  const entries = [];
  const seen = new Map();
  const withheldKeys = new Set();
  const sourceStats = [];
  let rawCount = 0;
  let overlap = 0;
  let duplicateSkipped = 0;

  sources.forEach((source, sourceIndex) => {
    const parsed = parseLinks(source.input, { source: source.name, kind: source.kind, initialCategory: source.initialCategory, withheldKeys });
    rawCount += parsed.rawCount;
    const stats = { name: source.name, kind: source.kind, rawCount: parsed.rawCount, withheld: parsed.withheld, added: 0, overlap: 0, duplicateSkipped: 0 };
    for (const entry of parsed.entries) {
      const key = canonicalUrl(entry.url);
      if (seen.has(key)) {
        const existing = seen.get(key);
        if (sourceIndex > 0) {
          if (!existing.sources.includes(source.name)) { existing.sources.push(source.name); stats.overlap += 1; overlap += 1; }
          else { stats.duplicateSkipped += 1; duplicateSkipped += 1; }
          continue;
        }
      }
      const record = { ...entry, id: String(entries.length + 1).padStart(3, '0'), sources: [source.name] };
      if (record.title.startsWith('Unlabeled endpoint ')) record.title = `Unlabeled endpoint ${record.id}`;
      if (record.title.startsWith('Adult content reference ')) record.title = `Adult content reference ${record.id}`;
      entries.push(record);
      stats.added += 1;
      if (!seen.has(key)) seen.set(key, record);
    }
    sourceStats.push(stats);
  });

  const safeEntries = entries.filter((entry) => !withheldKeys.has(canonicalUrl(entry.url)));
  for (const entry of entries) if (withheldKeys.has(canonicalUrl(entry.url))) {
    const stats = sourceStats.find((source) => source.name === entry.source);
    if (stats) stats.added -= 1;
  }
  safeEntries.forEach((entry, index) => {
    entry.id = String(index + 1).padStart(3, '0');
    if (entry.title.startsWith('Unlabeled endpoint ')) entry.title = `Unlabeled endpoint ${entry.id}`;
    if (entry.title.startsWith('Adult content reference ')) entry.title = `Adult content reference ${entry.id}`;
  });
  return { sources: sources.map((source) => source.name), sourceStats, rawCount, withheld: withheldKeys.size, overlap, duplicateSkipped, unique: new Set(safeEntries.map((entry) => canonicalUrl(entry.url))).size, entries: safeEntries };
}

async function main() {
  const requested = process.argv.slice(2);
  const sources = requested.length ? requested.map((path, index) => ({ path, name: path.split('/').pop(), kind: index === 0 ? 'categorized' : 'uncategorized', initialCategory: index === 0 ? 'General archive' : 'Uncategorized & unchecked' })) : defaultSources;
  const loaded = [];
  for (const source of sources) {
    const buffer = await readFile(source.path);
    loaded.push({ ...source, input: new TextDecoder('windows-1252').decode(buffer) });
  }
  const data = mergeLinkSources(loaded);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, `${JSON.stringify(data, null, 2)}\n`);
  console.log(`Imported ${data.entries.length} entries (${data.unique} unique URLs); ${data.sourceStats.at(-1)?.added || 0} added from the latest source; ${data.overlap} cross-source overlaps skipped; ${data.withheld} explicit or potential child-exploitation references withheld.`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((error) => { console.error(error.message); process.exitCode = 1; });
