// Playwright may be loaded from an isolated npm cache without adding an app dependency.
/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
/* eslint-enable @typescript-eslint/no-require-imports */

const base = process.env.PORTFOLIO_URL || 'http://127.0.0.1:3127';

async function main() {
  const browser = await chromium.launch(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {});
  try {
    for (const [width, reduced] of [[320, false], [390, false], [390, true], [768, false], [1024, false], [1440, false]]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: reduced ? 'reduce' : 'no-preference', hasTouch: width === 390 });
      await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
      const response = await page.goto(base, { waitUntil: 'networkidle' });
      assert.equal(response.status(), 200);
      await page.evaluate(() => document.fonts.ready);
      const dimensions = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
      assert.ok(dimensions.scroll <= dimensions.client + 1, JSON.stringify(dimensions));
      assert.match(await page.locator('h1').innerText(), /Andika\s+Putra Perdana/);
      assert.equal(await page.locator('h1 span').last().evaluate(el => getComputedStyle(el).color), 'rgb(240, 68, 68)', 'Hero uses the brighter red accent');
      const scene = page.getByRole('group', { name: '3D scene controls' });
      const object = page.locator('[data-scene-object]');
      assert.equal(await object.locator('.cube-tile[data-lit]').first().evaluate(el => getComputedStyle(el, '::after').backgroundColor), 'rgb(240, 68, 68)', 'Cube lights use the same accent');
      assert.deepEqual(await object.evaluate(el => {
        const stage = getComputedStyle(el.closest('[data-scene-drag]').parentElement);
        const canvas = getComputedStyle(el.closest('main'));
        return [stage.backgroundImage, stage.backgroundColor, stage.borderTopWidth, canvas.backgroundImage.includes('radial-gradient')];
      }), ['none', 'rgba(0, 0, 0, 0)', '0px', true], 'The cube sits directly on the page gradient, without a panel');
      assert.match(await page.locator('.cube-scene').evaluate(el => getComputedStyle(el, '::before').backgroundImage), /^radial-gradient/, 'The floating cube casts a soft shadow');
      const tiles = await object.locator('.cube-face:not(.cube-cap) .cube-tile:not([data-lit])').evaluateAll(els => els.map(el => getComputedStyle(el).backgroundImage));
      assert.ok(new Set(tiles).size > 1, 'The cube sides are lit differently');
      assert.equal(await object.locator('[data-cube-slice]').count(), 3, 'The cube has three separate layers');
      const transform = () => object.evaluate(el => el.style.transform);
      const initial = await transform();
      await scene.getByRole('button', { name: 'Rotate right' }).press('Enter');
      await page.waitForFunction(initial => document.querySelector('[data-scene-object]').style.transform !== initial, initial);
      await scene.getByRole('button', { name: 'Reset view' }).press('Enter');
      await page.waitForFunction(initial => document.querySelector('[data-scene-object]').style.transform === initial, initial);
      const target = page.locator('[data-scene-drag]');
      await target.scrollIntoViewIfNeeded();
      const orbit = object.locator('[data-cube-orbit]');
      const pauseCube = scene.getByRole('button', { name: 'Pause cube motion' });
      if (reduced) {
        assert.equal(await orbit.evaluate(el => getComputedStyle(el).animationName), 'none');
        assert.equal(await pauseCube.isVisible(), false);
      } else {
        await page.waitForFunction(() => ['cube-orbit', 'cube-turn'].every(name =>
          document.querySelector('[data-cube-orbit]').getAnimations({ subtree: true }).some(a => a.animationName === name && a.playState === 'running')));
        await pauseCube.press('Enter');
        await page.waitForFunction(() => document.querySelector('[data-cube-orbit]').getAnimations({ subtree: true }).every(a => a.playState === 'paused'));
        await scene.getByRole('button', { name: 'Play cube motion' }).press('Enter');
        await page.waitForFunction(() => getComputedStyle(document.querySelector('[data-cube-orbit]')).animationPlayState === 'running');
      }
      const box = await target.boundingBox();
      const x = box.x + box.width / 2, y = box.y + box.height / 2;
      if (width === 390) {
        const cdp = await context.newCDPSession(page);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        for (let offset = 10; offset <= 70; offset += 10) {
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + offset, y: y + offset / 4 }] });
          await page.waitForTimeout(25);
        }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await cdp.detach();
      } else {
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + 70, y + 20, { steps: 12 });
        await page.mouse.up();
      }
      await page.waitForFunction(initial => /rotateY/.test(document.querySelector('[data-scene-object]').style.transform) && document.querySelector('[data-scene-object]').style.transform !== initial, initial);

      if (width === 390 && !reduced) {
        await target.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        const area = await target.boundingBox();
        const center = { x: area.x + area.width / 2, y: area.y + area.height / 2 };
        const before = await page.evaluate(() => window.scrollY);
        const cdp = await context.newCDPSession(page);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [center] });
        for (let offset = 15; offset <= 120; offset += 15) {
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...center, y: center.y - offset }] });
        }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await cdp.detach();
        await page.waitForFunction(before => window.scrollY > before + 40, before, { timeout: 2500 });
      }

      const track = page.locator('[data-tech-track]');
      await track.evaluate(el => el.parentElement.scrollIntoView({ block: 'center', behavior: 'instant' }));
      assert.equal(await track.evaluate(el => getComputedStyle(el).animationName), reduced ? 'none' : 'marquee');
      if (!reduced) {
        const pause = page.getByRole('button', { name: 'Pause running text' });
        assert.equal((await pause.innerText()).trim(), '', 'Marquee control should be icon-only');
        await pause.press('Enter');
        await page.waitForFunction(() => getComputedStyle(document.querySelector('[data-tech-track]')).animationPlayState === 'paused');
        const play = page.getByRole('button', { name: 'Play running text' });
        if (width === 390) await play.tap();
        else await play.click();
        await page.waitForFunction(() => getComputedStyle(document.querySelector('[data-tech-track]')).animationPlayState === 'running');
      } else {
        assert.equal(await page.getByRole('button', { name: 'Pause running text' }).isVisible(), false);
      }
      if (process.env.PORTFOLIO_SHOTS && !reduced && [390, 1440].includes(width)) {
        await page.evaluate(() => document.activeElement.blur());
        await track.locator('..').locator('..').screenshot({ path: `${process.env.PORTFOLIO_SHOTS}/portfolio-marquee-${width}.png` });
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        await page.screenshot({ path: `${process.env.PORTFOLIO_SHOTS}/portfolio-motion-hero-${width}.png`, animations: 'disabled' });
      }
      const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'Download CV' }).first().click()]);
      assert.equal(download.suggestedFilename(), 'cv.pdf');
      const pdf = await context.request.get(new URL('/assets/cv.pdf', base).href);
      assert.equal((await pdf.body()).subarray(0, 4).toString(), '%PDF');
      await page.getByRole('link', { name: 'View work' }).click();
      await page.waitForURL('**/#work');
      const projects = page.locator('#work');
      const articles = projects.locator('article');
      const mlops = projects.getByRole('button', { name: 'AI & MLOps', exact: true });
      const moving = await mlops.evaluate(async button => {
        const cards = [...button.closest('section').querySelectorAll('article')];
        button.click();
        for (let frame = 0; frame < 12; frame++) {
          await new Promise(requestAnimationFrame);
          if (cards.some(card => card.isConnected && /^translate/.test(card.parentElement.parentElement.style.transform))) return true;
        }
        return false;
      });
      assert.equal(moving, !reduced, 'Existing project cards should slide only when motion is enabled');
      if (width === 390 && !reduced) {
        await projects.getByRole('button', { name: 'All work', exact: true }).click();
        await page.waitForFunction(() => [...document.querySelectorAll('#work article')].every(el => !/^translate/.test(el.parentElement.parentElement.style.transform)));
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.waitForFunction(() => !document.querySelector('[data-cube-orbit]').getAnimations().length);
        assert.equal(await mlops.evaluate(async button => {
          button.click();
          for (let frame = 0; frame < 12; frame++) {
            await new Promise(requestAnimationFrame);
            if ([...button.closest('section').querySelectorAll('article')].some(card => /^translate/.test(card.parentElement.parentElement.style.transform))) return true;
          }
          return false;
        }), false, 'Project reflow honors reduced motion without a reload');
        await page.emulateMedia({ reducedMotion: 'no-preference' });
      }
      for (const [label, count] of [['Academic', 2], ['AI & MLOps', 6], ['Tools & Web', 2], ['All work', 9]]) {
        const button = projects.getByRole('button', { name: label, exact: true });
        await button.click();
        assert.equal(await button.getAttribute('aria-pressed'), 'true');
        assert.equal(await articles.count(), count);
      }
      const projectLinks = await articles.locator('a').evaluateAll(links => links.map(link => [link.href, link.target]));
      assert.equal(projectLinks.length, 15);
      assert.ok(projectLinks.every(([href, target]) => href.startsWith('https://') && target === '_blank'));
      if (process.env.PORTFOLIO_SHOTS && !reduced && [390, 1440].includes(width)) {
        await projects.evaluate(el => el.scrollIntoView({ behavior: 'instant', block: 'start' }));
        await page.screenshot({ path: `${process.env.PORTFOLIO_SHOTS}/portfolio-work-${width}.png`, animations: 'disabled' });
      }
      const experience = page.locator('#experience');
      await experience.getByRole('button', { name: 'Leadership' }).click();
      assert.equal(await experience.locator('h3').count(), 2);
      await experience.getByRole('button', { name: 'Technical & AI' }).click();
      assert.equal(await experience.locator('h3').count(), 4);
      const contact = page.locator('#contact');
      await contact.getByRole('button', { name: 'Copy email' }).click();
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'andikaputh1@gmail.com');
      const form = contact.getByRole('button', { name: 'or use the short form' });
      await form.scrollIntoViewIfNeeded();
      const formBox = await form.boundingBox();
      const point = { x: formBox.x + formBox.width / 2, y: formBox.y + formBox.height / 2 };
      const touch = width === 390 ? await context.newCDPSession(page) : null;
      if (touch) {
        await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
      } else {
        await page.mouse.move(point.x, point.y);
        await page.mouse.down();
      }
      await page.waitForFunction(({ selector, reduced }) => {
        const el = document.querySelector(selector);
        const { scale, opacity } = getComputedStyle(el);
        return scale === (reduced ? 'none' : '0.97') && opacity === '0.9';
      }, { selector: '#contact button:last-of-type', reduced }, { timeout: 2000 });
      if (touch) {
        await touch.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
        await touch.detach();
        assert.equal(await form.getAttribute('data-pressed'), null);
      } else {
        await page.mouse.move(1, 100);
        await page.mouse.up();
      }
      await form.click();
      const dialog = page.getByRole('dialog');
      await dialog.waitFor();
      if (!reduced) assert.ok(await dialog.evaluate(el => [...el.getAnimations(), ...el.parentElement.getAnimations()].some(a => a.playState === 'running')), 'Dialog animates in');
      await page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
      await page.waitForFunction(() => getComputedStyle(document.querySelector('.contact-overlay')).display === 'none');
      assert.equal(await form.evaluate(el => el === document.activeElement), true);
      const nav = page.getByRole('navigation').filter({ visible: true });
      if (width === 390) {
        const dock = page.getByRole('navigation', { name: 'Page section navigation' });
        const overview = dock.getByRole('link', { name: 'Overview' });
        await overview.tap();
        await page.waitForFunction(() => window.scrollY === 0);
        const dash = dock.locator('[data-dock-indicator]');
        assert.equal(await dash.count(), 1, 'Dock keeps a single moving indicator');
        const about = dock.getByRole('link', { name: 'About' });
        const before = await dash.evaluate(el => el.getBoundingClientRect().x);
        await about.tap();
        await page.waitForFunction(() => document.querySelector('a[href="#about"][aria-current]'));
        const glides = await dash.evaluate(el => el.getAnimations().some(animation => animation.transitionProperty === 'translate'));
        assert.equal(glides, !reduced, 'Dock indicator respects reduced motion');
        await dash.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)));
        const [marker, link] = await Promise.all([dash.boundingBox(), about.boundingBox()]);
        assert.ok(marker.x > before);
        assert.ok(Math.abs(marker.x + marker.width / 2 - link.x - link.width / 2) < 1);
      }
      const anchors = nav.locator('a[href^="#"]');
      for (const link of await anchors.all()) {
        const href = await link.getAttribute('href');
        assert.equal(await page.locator(href).count(), 1);
        await link.click();
        assert.equal(new URL(page.url()).hash, href);
      }
      assert.deepEqual(errors, []);
      console.log(`${width}px (${reduced ? 'reduced' : 'standard'} motion): layout, 3D mouse/touch/keyboard, marquee, PDF, project reflow, experience filters, clipboard, dialog, ${await anchors.count()} nav links; no console errors`);
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });