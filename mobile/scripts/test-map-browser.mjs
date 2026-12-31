// Run with the Expo web server on port 8082. Online checks require access to OpenFreeMap.
import { chromium, expect } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const browser = await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const base=process.env.EXPO_TEST_URL||'http://127.0.0.1:8082';
const output=process.env.EXPO_TEST_OUTPUT||'.scratch/explore-review';
await mkdir(output,{recursive:true});
try {
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  page.setDefaultTimeout(15000);
  const errors=[],resources=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.url().includes('tiles.openfreemap.org')&&response.ok())resources.push(response.url())});
  await page.goto(base,{waitUntil:'networkidle',timeout:120000});
  await page.locator('button[title]').first().waitFor({state:'attached'});
  await expect(page.getByRole('button',{name:'Свий картата',exact:true})).toHaveCount(0);
  await expect(page.locator('[data-map-mode]')).toHaveAttribute('data-map-mode','landscape');
  await expect(page.locator('[data-map-ready]')).toHaveAttribute('data-map-ready','true',{timeout:20000});
  const overview=await page.locator('.maplibregl-canvas').boundingBox();
  assert.ok(overview.height>=250,'the initial map has room to browse');
  const markers=await page.locator('button[title]').evaluateAll(nodes=>nodes.map(node=>({rect:node.getBoundingClientRect().toJSON(),count:parseInt(node.textContent)||1})));
  assert.equal(markers.reduce((sum,pin)=>sum+pin.count,0),31,'overview retains all eligible farms');
  for(let i=0;i<markers.length;i++)for(let j=0;j<i;j++){
    const a=markers[i].rect,b=markers[j].rect;
    assert.ok(Math.abs(a.x-b.x)>=48||Math.abs(a.y-b.y)>=48,'overview touch targets must not overlap');
  }

  await page.getByRole('button',{name:'Цяла България',exact:true}).click();
  await page.getByText('В радиус',{exact:true}).click();
  await page.getByText('10 км',{exact:true}).click();
  await page.getByText('Велико Търново',{exact:true}).last().click();
  await expect(page.locator('[data-map-ready]')).toHaveAttribute('data-map-ready','true',{timeout:20000});
  await page.getByRole('button',{name:'Приближи',exact:true}).click();
  await page.locator('button[title="Ферма Златна нива, Велико Търново"]').waitFor({state:'attached'});
  await expect(page.locator('[data-map-ready]')).toHaveAttribute('data-map-ready','true',{timeout:20000});
  assert.ok(resources.some(url=>url.includes('/planet/')&&url.endsWith('.pbf')),'real vector tiles load');
  assert.ok(resources.some(url=>url.includes('/fonts/')&&url.endsWith('/1024-1279.pbf')),'Cyrillic map labels load');
  // Drag, wheel and pinch operate inside the compact card without opening the full map.
  const canvas=page.locator('.maplibregl-canvas'),box=await canvas.boundingBox();
  const farmPin=page.locator('button[title="Ферма Златна нива, Велико Търново"]');
  const otherPin=page.locator('button[title="Пчелин Слънчева долина, Горна Оряховица"]');
  const separation=async()=>{const a=await farmPin.boundingBox(),b=await otherPin.boundingBox();return Math.hypot(a.x-b.x,a.y-b.y)};
  const before=await farmPin.getAttribute('style');
  await page.mouse.move(box.x+30,box.y+80);
  await page.mouse.down();
  await page.mouse.move(box.x+90,box.y+80,{steps:10});
  await page.mouse.up();
  await expect.poll(()=>farmPin.getAttribute('style')).not.toBe(before);
  await page.getByRole('button',{name:'Търси в тази зона',exact:true}).waitFor();
  await expect(page.getByRole('button',{name:'Свий картата',exact:true})).toHaveCount(0);
  const originalDistance=await separation();
  await page.mouse.move(box.x+30,box.y+80);
  await page.mouse.wheel(0,-160);
  await expect.poll(separation).toBeGreaterThan(originalDistance*1.1);
  await expect(page.getByTestId('farm-results')).toHaveJSProperty('scrollTop',0);
  const beforePinch=await separation(),cdp=await page.context().newCDPSession(page);
  const touches=gap=>[{x:box.x+55-gap,y:box.y+80},{x:box.x+55+gap,y:box.y+80}];
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:touches(15)});
  for(const gap of [20,30,40])await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:touches(gap)});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await expect.poll(separation).toBeGreaterThan(beforePinch*1.2);
  await expect(page.locator('[data-map-ready]')).toHaveAttribute('data-map-ready','true',{timeout:20000});
  const mapZoom=async()=>Number(await page.locator('[data-map-mode]').getAttribute('data-map-zoom'));
  const pinchedIn=await mapZoom();
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:touches(40)});
  for(const gap of [30,20,15])await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:touches(gap)});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await expect.poll(mapZoom).toBeLessThan(pinchedIn-0.1);
  await cdp.detach();
  await expect(page.getByRole('button',{name:'Свий картата',exact:true})).toHaveCount(0);
  // Panning does not silently change the current location filter or farm count.
  await expect(page.getByText('2 ферми · 5 продукта',{exact:true})).toBeVisible();
  // Finishing a pinch must return scrolling to the results list.
  await page.mouse.move(40,650);
  await page.mouse.wheel(0,180);
  await expect.poll(()=>page.getByTestId('farm-results').evaluate(node=>node.scrollTop)).toBeGreaterThan(100);
  await page.getByTestId('farm-results').evaluate(node=>node.scrollTop=0);
  await expect.poll(()=>page.getByTestId('farm-results').evaluate(node=>node.scrollTop)).toBe(0);
  await page.screenshot({path:output+'/compact-map-gestures.png'});
  // Reset the local scope for the visual reference screenshots.
  await page.getByRole('button',{name:'Велико Търново · 10 км',exact:true}).click();
  await page.getByText('В радиус',{exact:true}).click();
  await page.getByText('Велико Търново',{exact:true}).last().click();
  await expect(page.locator('[data-map-ready]')).toHaveAttribute('data-map-ready','true',{timeout:20000});
  await page.getByRole('button',{name:'Приближи',exact:true}).click();
  await expect(page.locator('[data-map-ready]')).toHaveAttribute('data-map-ready','true',{timeout:20000});
  await page.screenshot({path:output+'/reference-farms-local.png'});
  const distanceBeforeSwitch=await separation();
  await page.getByRole('tab',{name:'Продукти',exact:true}).click();
  await page.getByTestId('product-results').waitFor();
  await page.locator('button[title="Ферма Златна нива, Велико Търново"]').waitFor({state:'attached'});
  await expect(page.locator('[data-map-ready]')).toHaveAttribute('data-map-ready','true',{timeout:20000});
  await expect.poll(separation).toBeCloseTo(distanceBeforeSwitch,0);
  await page.screenshot({path:output+'/reference-products-local.png'});
  // A compact marker opens the farm preview without losing the zoom.
  await page.getByRole('button',{name:'Ферма Златна нива, Велико Търново',exact:true}).click();
  await page.getByRole('button',{name:'Покажи всички ферми',exact:true}).waitFor();
  await expect(page.locator('[data-map-ready]')).toHaveAttribute('data-map-ready','true',{timeout:20000});
  await expect.poll(separation).toBeCloseTo(distanceBeforeSwitch,0);
  const selected=page.locator('button[title="Ферма Златна нива, Велико Търново"]');
  assert.ok(await selected.evaluate(node=>[...node.querySelectorAll('div')].some(child=>getComputedStyle(child).backgroundColor==='rgb(241, 138, 36)')),'selected farm is orange');
  // Expanding and collapsing preserve the camera as well.
  await page.getByRole('button',{name:'Разгъни картата',exact:true}).click();
  await page.getByRole('button',{name:'Свий картата',exact:true}).waitFor();
  await expect(page.locator('[data-map-ready]')).toHaveAttribute('data-map-ready','true',{timeout:20000});
  await expect.poll(separation).toBeCloseTo(distanceBeforeSwitch,0);
  await page.getByRole('button',{name:'Свий картата',exact:true}).click();
  await page.getByRole('button',{name:'Разгъни картата',exact:true}).waitFor();
  await expect(page.locator('[data-map-ready]')).toHaveAttribute('data-map-ready','true',{timeout:20000});
  await expect.poll(separation).toBeCloseTo(distanceBeforeSwitch,0);
  await page.screenshot({path:output+'/reference-selected-farm.png'});
  await page.getByText('Резултати · Велико Търново · 10 км',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Търси в тази зона',exact:true}).click();
  await page.getByText('Резултати · Зона около Велико Търново',{exact:true}).waitFor();
  await page.screenshot({path:output+'/map-visible-area.png'});
  assert.deepEqual(errors,[]);
  await page.close();
  // An unavailable online source must leave the bundled map and browsing usable.
  const offline=await browser.newPage({viewport:{width:390,height:844}});
  await offline.route('https://tiles.openfreemap.org/**',route=>route.abort());
  await offline.goto(base,{waitUntil:'domcontentloaded',timeout:120000});
  await expect(offline.locator('[data-map-mode]')).toHaveAttribute('data-map-mode','offline',{timeout:25000});
  await offline.getByText('Опростена карта',{exact:true}).waitFor();
  await offline.getByRole('button',{name:'Всички продукти от Ферма Златна нива',exact:true}).waitFor();
  await offline.screenshot({path:output+'/map-offline.png'});
  await offline.close();
  console.log('Map checks passed: compact drag/wheel/pinch, zoom controls, farm selection, real tiles, Cyrillic labels and offline fallback.');
} finally {await browser.close()}
