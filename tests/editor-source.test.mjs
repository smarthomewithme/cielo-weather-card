import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../src/95-editor.js',import.meta.url),'utf8');
const sandbox=vm.createContext({HTMLElement:class{},t:(_,k)=>k,CLOCK_STYLES:[],CLOCK_SIZES:[],WEATHER_POSITIONS:[],METRIC_KEYS:[]});
const schema=vm.runInContext(source+'\neditorSchema',sandbox);
const hass={states:{'sensor.shwm_weather_forecast':{state:'ready'}}};
test('Auto mode has an optional weather selector even if no weather entities exist',()=>{
  const fields=schema(hass,{});
  assert.equal(fields.find(s=>s.name==='entity').required,false);
  assert.equal(fields.find(s=>s.name==='entity').selector.entity.filter.domain,'weather');
  assert.equal(fields.find(s=>s.name==='shwm_forecast_sensor').selector.entity.filter.domain,'sensor');
});
test('Cielo only requires a weather entity and hides irrelevant SHWM sensor selector',()=>{
  const fields=schema(hass,{shwm_mode:'native'});
  assert.equal(fields.find(s=>s.name==='entity').required,true);
  assert.equal(fields.some(s=>s.name==='shwm_forecast_sensor'),false);
});
test('switching provider invalidates editor schema cached for previous mode',()=>{
  assert.ok(source.includes('|${this._config.shwm_mode === "native"}'));
});
test('no fallback has a clear provider-specific message in the card',()=>{
  const s=readFileSync(new URL('../src/90-card.js',import.meta.url),'utf8');
  assert.match(s,/Cielo only needs a Home Assistant weather entity/);
  assert.match(s,/SHWM forecast is not ready and no fallback weather entity is configured/);
});
