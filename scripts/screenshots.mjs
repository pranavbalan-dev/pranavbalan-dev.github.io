// Full-page screenshots into screenshots/, which git ignores.
import fs from 'node:fs';
import path from 'node:path';
import { launch, root, serve } from './serve.mjs';

const shots = {
  home: '/',
  'cloud-dev-image': '/projects/cloud-dev-image/',
  'ai-brain': '/projects/ai-brain/',
  '404': '/no-such-page/',
  'archive-home': '/archive/2019/',
};
const out = path.join(root, 'screenshots');
fs.mkdirSync(out, { recursive: true });

const server = await serve();
const browser = await launch();
for (const width of [375, 1440]) {
  const height = width === 375 ? 812 : 900;
  for (const [name, url] of Object.entries(shots)) {
    // isMobile: pages without a viewport tag (the 2019 ones) zoom out as on a real phone.
    const page = await browser.newPage({ viewport: { width, height }, isMobile: width === 375 });
    await page.goto(server.origin + url, { waitUntil: 'networkidle' });
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    if (wide > width && name !== 'archive-home') console.warn(`${name} at ${width}px scrolls sideways (${wide}px)`);
    await page.screenshot({ path: path.join(out, `${name}-${width}.png`), fullPage: true });
    if (name === 'home') {
      // What a visitor sees after scrolling: the background stays put.
      await page.locator('#projects').scrollIntoViewIfNeeded();
      await page.evaluate(() => document.querySelector('#projects').scrollIntoView());
      await page.screenshot({ path: path.join(out, `home-scrolled-${width}.png`) });
    }
    await page.close();
  }
}
await browser.close();
server.close();
console.log(`Saved ${fs.readdirSync(out).length} screenshots to screenshots/`);
