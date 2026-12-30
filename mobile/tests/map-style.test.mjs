import test from 'node:test';
import assert from 'node:assert/strict';
import { createExpression, validateStyleMin } from '@maplibre/maplibre-gl-style-spec';
import { landscapeStyle, regionFill, regionBorder } from '../src/lib/map-style.ts';

test('the shared landscape style is valid for MapLibre and keeps selected regions translucent', () => {
  assert.deepEqual(validateStyleMin(landscapeStyle).map(error => error.message), []);
  assert.ok(!landscapeStyle.layers.some(layer=>layer['source-layer']==='boundary'),'provider borders must not overlap the bundled province lines');
  const line=createExpression(regionBorder('BG-22')['line-width'],'layers[0].paint.line-width');
  assert.equal(line.result,'success');
  assert.equal(line.value.evaluate({zoom:8},{type:2,properties:{codes:['BG-22','BG-23']}}),1.8);
  assert.equal(line.value.evaluate({zoom:8},{type:2,properties:{codes:['BG-04']}}),0.6);
  const expression = createExpression(regionFill('BG-04')['fill-opacity'], 'layers[0].paint.fill-opacity');
  assert.equal(expression.result, 'success');
  assert.equal(expression.value.evaluate({zoom: 8}, {type: 3, properties: {code: 'BG-03'}}), 0);
  const selected = expression.value.evaluate({zoom: 8}, {type: 3, properties: {code: 'BG-04'}});
  assert.ok(selected > 0 && selected < 0.2, 'selected regions must leave the detailed basemap visible');
});
