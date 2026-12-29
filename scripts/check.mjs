// New pages: internal links, HTML and accessibility at phone and desktop widths.
// The 2019 archive: links only. Links to other sites are listed, not tested.
import fs from 'node:fs';
import path from 'node:path';
import { AxeBuilder } from '@axe-core/playwright';
import { HtmlValidate } from 'html-validate';
import { dist, files, launch, resolve, serve } from './serve.mjs';

const widths = [375, 1440];

// Already broken on the 2019 site. Left alone so the pages look as they did.
const brokenIn2019 = new Set(['/archive/2019/stylebtn.css', '/archive/2019/Website Photo.JPG']);

const problems = new Set();
const external = new Set();

const pages = [...files].filter((f) => f.endsWith('.html')).sort();
const isArchive = (file) => file.startsWith('archive/');

const validator = new HtmlValidate({ extends: ['html-validate:recommended'] });
for (const file of pages.filter((f) => !isArchive(f))) {
  const report = await validator.validateString(fs.readFileSync(path.join(dist, file), 'utf8'));
  for (const result of report.results) {
    for (const m of result.messages) {
      problems.add(`${file}:${m.line} HTML: ${m.message} (${m.ruleId})`);
    }
  }
}

const server = await serve();
const browser = await launch();
const ids = new Map();
const fragments = [];

function broken(from, pathname, what) {
  if (!brokenIn2019.has(decodeURIComponent(pathname))) {
    problems.add(`${from} broken ${what}: ${decodeURIComponent(pathname)}`);
  }
}

for (const file of pages) {
  const url = `${server.origin}/${file.replace(/index\.html$/, '')}`;
  for (const width of isArchive(file) ? [1440] : widths) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    // Never leave this machine.
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => route.abort());
    // Catches what no tag lists, such as images named in CSS.
    page.on('response', (r) => {
      const { pathname } = new URL(r.url());
      if (r.status() >= 400 && r.url() !== url) broken(file, pathname, 'file');
    });
    await page.goto(url, { waitUntil: 'networkidle' });

    const links = await page.$$eval('a[href], link[href], img[src], script[src]', (els) =>
      els.map((el) => el.href || el.src),
    );
    for (const link of links) {
      const target = new URL(link);
      if (target.origin !== server.origin) {
        external.add(link);
        continue;
      }
      const to = resolve(target.pathname);
      if (!to) broken(file, target.pathname, 'link');
      else if (target.hash && !isArchive(file)) fragments.push([file, to, target.hash.slice(1)]);
    }

    if (!isArchive(file)) {
      ids.set(file, new Set(await page.$$eval('[id]', (els) => els.map((el) => el.id))));
      const { violations } = await new AxeBuilder({ page }).analyze();
      for (const v of violations) {
        const where = v.nodes.map((n) => n.target.join(' ')).join(', ');
        problems.add(`${file} at ${width}px, accessibility: ${v.help} (${v.id}) on ${where}`);
      }
    }
    await context.close();
  }
}

for (const [from, to, id] of fragments) {
  if (!ids.get(to)?.has(id)) problems.add(`${from} broken link: no #${id} in ${to}`);
}

await browser.close();
server.close();

console.log('Links to other sites (not tested):');
for (const link of [...external].sort()) console.log(`  ${link}`);

if (problems.size) {
  console.error(`\n${problems.size} problem(s):`);
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}
console.log(`\nChecked ${pages.length} pages. No problems.`);
