// Run against the Expo web preview with node mobile/scripts/test-discovery-browser.mjs.
import { chromium, expect } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const browser = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const base = process.env.EXPO_TEST_URL || 'http://127.0.0.1:8082';
const output = process.env.EXPO_TEST_OUTPUT || '.scratch/explore-review';
await mkdir(output, { recursive: true });
try {
  await page.goto(base, { waitUntil: 'networkidle', timeout: 120000 });
  await page.getByRole('button', { name: 'Профил на Ферма Златна нива', exact: true }).waitFor();
  const farm = page.getByRole('tab', { name: 'Ферми', exact: true });
  const products = page.getByRole('tab', { name: 'Продукти', exact: true });
  const search = page.getByRole('textbox', { name: 'Търсене', exact: true });
  const nav = name => page.getByRole('tab', { name, exact: true });
  // Profile must remain usable in the backend-free fixture preview.
  await nav('Профил').click();
  await page.getByText('Разглеждаш като гост',{exact:true}).or(page.getByRole('button',{name:'Вход или регистрация',exact:true})).waitFor();
  await page.screenshot({path:output+'/profile-guest.png'});
  const login=page.getByRole('button',{name:'Вход или регистрация',exact:true});
  if(await login.isVisible()){
    await login.click();
    await page.getByText('Нямаш профил? Създай нов',{exact:true}).click();
    await page.getByText('Нов профил',{exact:true}).waitFor();
    await page.screenshot({path:output+'/signup-connected.png'});
    await page.getByRole('button',{name:'Затвори',exact:true}).last().click();
  }
  await nav('Разгледай').click();
  // One search controls farms, products and region counts.
  await search.fill('домати');
  await page.getByText('3 ферми · 3 продукта', { exact: true }).waitFor();
  await products.click();
  assert.equal(await search.inputValue(), 'домати');
  assert.equal(await page.getByRole('button', { name: /^Профил на / }).count(), 3);
  assert.equal(await page.getByText('Чушки', { exact: true }).count(), 0);
  await farm.click();
  assert.equal(await search.inputValue(), 'домати');
  await search.fill('');
  await page.getByText('31 ферми · 54 продукта', { exact: true }).waitFor();
  // Farm and product favourites are independent from opening the item.
  await page.getByRole('button', { name: 'Запази ферма Ферма Златна нива', exact: true }).click();
  await products.click();
  await page.getByRole('button', { name: 'Запази Домати · Ферма Златна нива', exact: true }).click();
  await nav('Любими').click();
  await products.click();
  assert.equal(await page.getByText('Домати', { exact: true }).count(), 1);
  await farm.click();
  assert.equal(await page.getByRole('button', { name: /^Профил на / }).count(), 1);
  // A farm catalogue opens its products and returns to the farm on close.
  await nav('Разгледай').click();
  await farm.click();
  await page.getByRole('button', { name: 'Всички продукти от Ферма Златна нива', exact: true }).click();
  await page.getByText('Всички продукти', { exact: true }).last().waitFor();
  await page.getByRole('button', { name: /^Домати/ }).last().click();
  await page.getByText('Домати · 2,88 €/кг', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Затвори', exact: true }).last().click();
  await page.getByText('Всички продукти', { exact: true }).last().waitFor();
  await page.getByRole('button', { name: 'Затвори', exact: true }).last().click();
  // Returning from another tab restores the same farm-list position.
  const farmResults = page.getByTestId('farm-results');
  await farmResults.evaluate(node => { node.scrollTop = 320; node.dispatchEvent(new Event('scroll')); });
  await expect.poll(() => farmResults.evaluate(node => node.scrollTop)).toBeGreaterThan(300);
  await nav('Любими').click();
  await nav('Разгледай').click();
  await expect.poll(() => farmResults.evaluate(node => node.scrollTop)).toBeGreaterThan(300);
  await farmResults.evaluate(node => { node.scrollTop = 0; node.dispatchEvent(new Event('scroll')); });
  // Expanded map shares the same view switch and search.
  await page.getByRole('button', { name: 'Разгъни картата', exact: true }).click();
  await page.getByRole('button', { name: 'Свий картата', exact: true }).waitFor();
  // The collapsed results sheet is opened explicitly before changing views.
  await page.getByRole('button', { name: /Цяла България, 31 производители/ }).click();
  await products.click();
  await expect(products).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('button', { name: 'Свий картата', exact: true }).click();
  assert.equal(await products.getAttribute('aria-selected'), 'true');
  const productResults = page.getByTestId('product-results');
  await productResults.evaluate(node => { node.scrollTop = 320; node.dispatchEvent(new Event('scroll')); });
  await expect.poll(() => productResults.evaluate(node => node.scrollTop)).toBeGreaterThan(300);
  await nav('Любими').click();
  await nav('Разгледай').click();
  await expect.poll(() => productResults.evaluate(node => node.scrollTop)).toBeGreaterThan(300);
  await productResults.evaluate(node => { node.scrollTop = 0; node.dispatchEvent(new Event('scroll')); });
  // Filters stay active when the view changes.
  await page.getByRole('button', { name: 'Филтри', exact: true }).click();
  await page.getByRole('checkbox', { name: 'Само налични', exact: true }).click();
  await page.getByRole('button', { name: /^Покажи резултатите/ }).click();
  await expect(page.getByText('Изчерпано', { exact: true })).toHaveCount(0);
  await farm.click();
  await expect(page.getByText('Изчерпано', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Нулирай филтрите', exact: true }).click();
  await farm.click();
  await page.locator('button[title]').first().waitFor({ state: 'attached' });
  await page.screenshot({ path: `${output}/farms.png` });
  for(const width of [320,356,1280]){
    await page.setViewportSize({width,height:844});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`farm horizontal overflow at ${width}`);
    await page.screenshot({path:`${output}/farms-${width}.png`});
  }
  await page.setViewportSize({width:390,height:844});
  await products.click();
  await page.screenshot({ path: `${output}/products.png` });
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `horizontal overflow at ${width}`);
    await page.screenshot({ path: `${output}/products-${width}.png` });
  }
  assert.deepEqual(errors, []);
  console.log('Discovery checks passed: shared search, both favourites, farm/product navigation, expanded map, both list positions, availability filters and responsive widths.');
} finally { await browser.close(); }
