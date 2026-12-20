import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const flow=JSON.parse(readFileSync(new URL('../integration/node-red/shwm-weather-advisor.json',import.meta.url),'utf8'));
const main=flow.find(n=>n.name==='Weather consensus • MQTT');
const start=flow.find(n=>n.name==='Start on deploy · every minute');
const TIME=Date.parse('2026-12-20T08:30:00Z');
function harness(){
  let now=TIME;const store=new Map(),envs={HA_SERVER:'ha-1',MQTT_ENABLED:true,LANGUAGE:'en',ICON_MODE:'global',DISCOVERY_PREFIX:'homeassistant'};
  const clock=class extends Date {static now(){return now;}};
  const ctx=vm.createContext({Date:clock,context:{get:k=>store.get(k),set:(k,v)=>store.set(k,v)},env:{get:k=>envs[k]},node:{status(){}}});
  const run=vm.runInContext('(function(msg){'+main.func+'})',ctx);
  const init=()=>vm.runInContext(main.initialize,ctx);
  return {run,init,add:ms=>now+=ms,set:(k,v)=>envs[k]=v,state:()=>store.get('state'),tick:()=>run({topic:'tick'}),store};
}
const HA_CONFIG={latitude:0,longitude:0,time_zone:'UTC',language:'en',unit_system:{temperature:'°C'}};
function complete(h,request){
  const token=request._run;
  let r=h.run({_shwm:'config',_run:token,payload:HA_CONFIG});
  assert.equal(r[1]._shwm,'aifs');
  const times=Array.from({length:7*24},(_,i)=>(Date.parse('2026-12-19T00:00:00Z')+i*3600000)/1000);
  const body={hourly:{time:times,temperature_2m:times.map(()=>7)},hourly_units:{temperature_2m:'°C'}};
  r=h.run({_shwm:'aifs',_run:token,payload:body,statusCode:200});
  assert.equal(r[1]._shwm,'global');
  r=h.run({_shwm:'global',_run:token,payload:body,statusCode:200});
  assert.equal(r[1]._shwm,'conditions');
  r=h.run({_shwm:'conditions',_run:token,payload:{hourly:{time:times,weather_code:times.map(()=>3),is_day:times.map(()=>1)},hourly_units:{}},statusCode:200});
  assert.equal(r[6].payload.status,'ok');
  assert.equal(r[8].payload.find(x=>x.topic==='shwm/weather/shwm_weather/availability').payload,'online');
  return r;
}
test('deployment starts forecast automatically and steady state avoids duplicate requests',()=>{
  assert.equal(start.once,true);assert.equal(start.onceDelay,4);
  const h=harness();h.init();const first=h.tick()[0];assert.equal(first.payload.data.type,'get_config');
  complete(h,first);assert.equal(h.state().startup,false);h.add(60000);assert.equal(h.tick()[0],null);
});
test('deploy with a fresh cached forecast forces an immediate refresh',()=>{
  const h=harness();h.init();const first=h.tick()[0];complete(h,first);
  h.add(10000);h.init();const second=h.tick()[0];assert.notEqual(first._run,second._run);
  complete(h,second);
});
test('adding or changing local sensor IDs starts refresh and publishes the new references',()=>{
  const h=harness();h.init();complete(h,h.tick()[0]);
  h.set('OUTDOOR_TEMP_ENTITY','sensor.new_temperature');
  h.set('OUTDOOR_WIND_SPEED_ENTITY','sensor.station_wind');
  h.add(60000);const second=h.tick()[0];const r=complete(h,second);
  const attr=JSON.parse(r[8].payload.find(x=>x.topic==='shwm/weather/shwm_weather/forecast_attributes').payload);
  assert.equal(attr.local_sensors.temperature,'sensor.new_temperature');
  assert.equal(attr.local_sensors.wind_speed,'sensor.station_wind');
  assert.equal(attr.local_sensors.humidity,'');
});
test('startup while HA is unavailable retries automatically in one minute and recovers',()=>{
  const h=harness();h.init();const first=h.tick()[0];
  const failed=h.run({_shwm:'config',_run:first._run,error:{message:'not connected'}});
  assert.equal(failed[7].payload.status,'unavailable');
  h.add(30000);assert.equal(h.tick()[0],null);h.add(30000);
  const second=h.tick()[0];assert.notEqual(second._run,first._run);complete(h,second);
});
test('startup failure retries are bounded, then back off to fifteen minutes',()=>{
  const h=harness();h.init();
  for(let i=0;i<4;i++){const req=h.tick()[0];assert.ok(req);h.run({_shwm:'config',_run:req._run,error:{message:'offline'}});h.add(60000);}
  assert.equal(h.tick()[0],null);h.add(14*60000);assert.ok(h.tick()[0]);
});
test('late response from a previous deployment cannot modify new request',()=>{
  const h=harness();h.init();const first=h.tick()[0];h.init();const second=h.tick()[0];
  assert.notEqual(first._run,second._run);
  assert.equal(h.run({_shwm:'config',_run:first._run,payload:HA_CONFIG}),null);
  complete(h,second);
});
test('new provider must not reuse cached data from the old Home Assistant server',()=>{
  const h=harness();h.init();complete(h,h.tick()[0]);h.set('HA_SERVER','ha-2');h.init();
  const req=h.tick()[0];assert.ok(req);assert.equal(h.state().last,null);
});
test('card editor visibly distinguishes SHWM sensor and regular fallback weather entity',()=>{
  const s=readFileSync(new URL('../src/95-editor.js',import.meta.url),'utf8');
  assert.ok(s.indexOf('name: "shwm_forecast_sensor"')<s.indexOf('name: "entity", required: nativeOnly'));
  assert.ok(s.includes('Weather entity (optional fallback)'));
  assert.ok(s.includes('No weather entities found. Leave blank to use SHWM alone.'));
});
