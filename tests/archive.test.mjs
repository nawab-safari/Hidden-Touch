import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseLinks, mergeLinkSources } from '../scripts/import-links.mjs';
import { filterEntries } from '../src/archive.js';
import { filterSpecimens } from '../src/specimens.js';

const data = JSON.parse(await readFile(new URL('../public/archive-data.json', import.meta.url), 'utf8'));
const specimens = JSON.parse(await readFile(new URL('../public/data/specimens.json', import.meta.url), 'utf8'));
const specimenMirror = JSON.parse(await readFile(new URL('../data/specimens.json', import.meta.url), 'utf8'));
const specimenRoot = JSON.parse(await readFile(new URL('../specimens.json', import.meta.url), 'utf8'));

test('published archive preserves sequence and includes both supplied sources', () => {
  assert.equal(data.entries.length, 5319);
  assert.equal(data.sources.length, 2);
  assert.equal(data.sourceStats[1].added, 3670);
  assert.deepEqual(data.entries.map((entry) => Number(entry.id)), data.entries.map((_, index) => index + 1));
  assert.equal(new Set(data.entries.map((entry) => entry.id)).size, data.entries.length);
  assert.ok(data.entries.every((entry) => entry.title && entry.url && entry.category && entry.sources.length));
  assert.ok(data.entries.some((entry) => entry.duplicate));
  assert.ok(data.entries.some((entry) => entry.kind === 'uncategorized'));
  assert.ok(data.entries.every((entry) => entry.risk !== 'safe'));
});

test('published archive only contains supported URL schemes and no explicit child-exploitation references', () => {
  assert.ok(data.entries.every((entry) => ['http:', 'https:', 'irc:', 'ircs:'].includes(new URL(entry.url).protocol)));
  assert.equal(data.withheld, 20);
  assert.ok(data.entries.every((entry) => !/child porn|preteen|jailbait|boy vids|loli advocacy/i.test(entry.title)));
});

test('importer creates headings, tracks categories and repeated URLs, and assigns heuristic risk', () => {
  const sample = `SEARCH ENGINES\nLibrary https://library.example.invalid/\nhttps://unknown.example.invalid/ ?\nWIKIS\nHidden Wiki http://wiki.example.invalid/\nHacking & Technology\nRent-A-Hacker http://service.example.invalid/\nLibrary https://library.example.invalid/`;
  const parsed = parseLinks(sample);
  assert.equal(parsed.entries.length, 5);
  assert.equal(parsed.entries[0].risk, 'unverified');
  assert.equal(parsed.entries[1].title, 'Unlabeled endpoint 002');
  assert.equal(parsed.entries[2].category, 'Wikis');
  assert.equal(parsed.entries[2].risk, 'suspicious');
  assert.equal(parsed.entries[3].risk, 'high');
  assert.equal(parsed.entries[4].duplicate, true);
});

test('importer withholds explicit child-exploitation references without retaining their addresses', () => {
  const parsed = parseLinks('Child pornography https://explicit.example.invalid/\nLibrary https://library.example.invalid/');
  assert.equal(parsed.withheld, 1);
  assert.equal(parsed.entries.length, 1);
  assert.equal(parsed.entries[0].id, '001');
  assert.equal(parsed.entries[0].url, 'https://library.example.invalid/');
  assert.equal(JSON.stringify(parsed).includes('explicit.example.invalid'), false);
});

test('merge preserves categorized repeats, skips cross-source overlap, and appends new links', () => {
  const merged = mergeLinkSources([
    { name: 'categorized.txt', kind: 'categorized', initialCategory: 'General archive', input: 'A https://a.example.invalid/\nA https://a.example.invalid/' },
    { name: 'uncategorized.txt', kind: 'uncategorized', initialCategory: 'Uncategorized & unchecked', input: 'A https://a.example.invalid/\nB https://b.example.invalid/' },
  ]);
  assert.equal(merged.entries.length, 3);
  assert.equal(merged.overlap, 1);
  assert.equal(merged.entries[0].sources.length, 2);
  assert.equal(merged.entries[1].duplicate, true);
  assert.equal(merged.entries[2].title, 'B');
});

test('search and risk filters are case insensitive and can be combined', () => {
  const entries = [
    { id: '001', title: 'Hidden Wiki', url: 'https://wiki.example.invalid', category: 'Wikis', risk: 'suspicious', kind: 'categorized', sources: ['categorized.txt'] },
    { id: '002', title: 'Library', url: 'https://library.example.invalid', category: 'Books', risk: 'unverified', kind: 'uncategorized', sources: ['uncategorized.txt'] },
  ];
  assert.equal(filterEntries(entries, 'all', 'WIKI').length, 1);
  assert.equal(filterEntries(entries, 'suspicious', 'wiki').length, 1);
  assert.equal(filterEntries(entries, 'high', 'wiki').length, 0);
  assert.equal(filterEntries(entries, 'all', '', 'uncategorized').length, 1);
  assert.equal(filterEntries(entries, 'all', '', 'categorized').length, 1);
  assert.equal(filterEntries(entries, 'all', '', 'all', 'Wikis').length, 1);
});

test('fictional specimens are complete, reserved, and mirrored', () => {
  assert.equal(specimens.length, 12);
  assert.deepEqual(specimens, specimenMirror);
  assert.deepEqual(specimens, specimenRoot);
  assert.deepEqual(specimens.map((specimen) => specimen.id), Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(3, '0')));
  assert.equal(new Set(specimens.map((specimen) => specimen.category)).size, 6);
  assert.equal(new Set(specimens.map((specimen) => specimen.risk)).size, 3);
  assert.ok(specimens.every((specimen) => specimen.fakeDomain.endsWith('.invalid') && specimen.redFlags.length >= 2 && specimen.redFlags.length <= 4 && specimen.image.endsWith('.webp')));
});

test('fictional specimen filters combine category, risk, and text', () => {
  assert.equal(filterSpecimens(specimens, 'Phishing Clone', 'harmful').length, 1);
  assert.equal(filterSpecimens(specimens, 'all', 'verified-safe').length, 2);
  assert.equal(filterSpecimens(specimens, 'all', 'all', 'mirror gate').length, 1);
});
