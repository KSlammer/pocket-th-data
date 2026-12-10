// Feed parsing (Google News RSS + Reddit Atom), official detection, and merge/dedupe.
import assert from 'node:assert/strict';
import { parse, merge, ogImage, embeddable } from '../scripts/news.mjs';

const rss = `<rss><channel><item><title>TCG Pocket: Dual Fusion arrives Oct 29 &amp; more - Pokemon.com</title>
<link>https://news.google.com/rss/articles/abc</link><pubDate>Thu, 23 Oct 2026 01:00:00 GMT</pubDate>
<source url="https://www.pokemon.com">Pokemon.com</source></item>
<item><title><![CDATA[Best Mewtwo deck in Pocket - Game8]]></title><link>https://news.google.com/rss/articles/def</link>
<pubDate>Wed, 22 Oct 2026 01:00:00 GMT</pubDate><source url="https://game8.co">Game8</source></item></channel></rss>`;
const g = parse(rss, { kind: 'news' });
assert.deepEqual(g.map((i) => [i.title, i.source, i.kind]), [
  ['TCG Pocket: Dual Fusion arrives Oct 29 & more', 'Pokemon.com', 'official'],
  ['Best Mewtwo deck in Pocket', 'Game8', 'news'],
]);

const atom = `<feed><entry><title>I finally pulled the Crown Mew!</title><link href="https://www.reddit.com/r/PTCGP/comments/x/"/>
<updated>2026-10-22T10:00:00+00:00</updated><media:thumbnail url="https://preview.redd.it/x.jpg?width=640&amp;crop=smart" /><content type="html">&lt;p&gt;body&lt;/p&gt;</content></entry></feed>`;
const r = parse(atom, { kind: 'community', source: 'r/PTCGP' });
assert.deepEqual(r[0], { title: 'I finally pulled the Crown Mew!', link: 'https://www.reddit.com/r/PTCGP/comments/x/', date: '2026-10-22T10:00:00.000Z', source: 'r/PTCGP', kind: 'community', img: 'https://preview.redd.it/x.jpg?width=640&crop=smart' });

const now = Date.parse('2026-10-23T12:00:00Z');
const old = [{ ...g[1], th: 'เด็ค Mewtwo ที่ดีที่สุด' }, { title: 'Ancient', link: 'https://x.test/a', date: '2026-08-01T00:00:00.000Z' }];
const forum = { title: 'IS TWIZZLERS JUST LIQUORICE?', link: 'https://x.test/f', date: '2026-10-23T00:00:00.000Z', kind: 'official' };
const m = merge(old, [...g, { ...g[0], link: 'https://other/dup' }, ...r, forum], now);
assert.deepEqual(m.map((i) => i.title), ['TCG Pocket: Dual Fusion arrives Oct 29 & more', 'I finally pulled the Crown Mew!', 'Best Mewtwo deck in Pocket']);
assert.equal(m[2].th, 'เด็ค Mewtwo ที่ดีที่สุด'); // translation carried over, too-old item, off-topic thread and duplicate headline dropped
assert.equal(ogImage('<head><meta content="/img/a.jpg?x=1&amp;y=2" property="og:image"></head>', 'https://site.test/news/1'), 'https://site.test/img/a.jpg?x=1&y=2');
assert.equal(ogImage('<meta name="twitter:image" content="http://insecure.test/a.jpg">', 'https://s.test/'), null);
assert.equal(ogImage('<meta property="og:title" content="x">', 'https://s.test/'), null);
assert.equal(embeddable(new Headers({ 'cross-origin-resource-policy': 'same-origin' })), false);
assert.equal(embeddable(new Headers({ 'cross-origin-resource-policy': 'same-site' })), false);
assert.equal(embeddable(new Headers({ 'cross-origin-resource-policy': 'cross-origin' })), true);
assert.equal(embeddable(new Headers()), true);
console.log('news ok');
