import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
const read=(p)=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const now=Date.parse('2026-12-20T08:30:00Z');
const ctx=vm.createContext({Date,Number,Math});
vm.runInContext(read('src/85-shwm.js')+'\nthis.payload=shwmPayload;this.data=shwmWeatherData;this.metric=shwmStationMetric;this.changed=shwmExtraChanged;',ctx);
const {payload,data,metric,changed}=ctx, config={entity:'weather.home'};
const forecastId='sensor.shwm_weather_forecast';
function hass(local={},expiry=now+3600000,state='ready') {
  return {states:{
    [forecastId]:{state,attributes:{local_sensors:local,valid_until:new Date(expiry).toISOString(),local_max_age_min:30,
      weather_hourly:[{datetime:'2026-12-20T08:00:00Z',temperature:8,humidity:77,wind_speed:10,wind_bearing:270,condition:'cloudy',pressure:1000,precipitation:0.2,visibility:3},
      {datetime:'2026-12-20T09:00:00Z',temperature:9,humidity:80,wind_speed:15,condition:'rainy'}],
      weather_daily:[{datetime:'2026-12-20T12:00:00Z',temperature:10,templow:3,condition:'cloudy'}]}},
    'weather.home':{entity_id:'weather.home',state:'sunny',attributes:{temperature:11,supported_features:2}},
  }};
}
function sensor(h,id,value,unit,age=0) {
  h.states[id]={state:String(value),attributes:{unit_of_measurement:unit},last_reported:new Date(now-age).toISOString()};
}
test('native mode ignores a configured SHWM station',()=>assert.equal(payload({...config,shwm_mode:'native'},hass({temperature:'sensor.temp'}),now),null));
test('no local sensors: native Cielo',()=>assert.equal(payload(config,hass(),now),null));
test('temperature only: local observation and model forecast',()=>{
  const h=hass({temperature:'sensor.temp'});
  sensor(h,'sensor.temp',6.3,'°C');
  const r=data(config,h,now);
  assert.equal(r.state.attributes.temperature,6.3);
  assert.equal(r.state.attributes.humidity,77);
  assert.equal(r.hourly[0].temperature,8);
  assert.equal(r.hourly[1].temperature,9);
  assert.equal(r.daily[0].temperature,10);
  assert.equal(h.states[forecastId].attributes.weather_hourly[0].temperature,8);
});
test('full station reads current observations, including zero, without a template entity',()=>{
  const h=hass({temperature:'sensor.temp',wind_speed:'sensor.wind',humidity:'sensor.humidity',uv_index:'sensor.uv',wind_bearing:'sensor.bearing',wind_gust_speed:'sensor.gust',pressure:'sensor.pressure',rain_total:'sensor.rain',illuminance:'sensor.lux'});
  sensor(h,'sensor.temp',6.3,'°C');sensor(h,'sensor.wind',1.1,'m/s');sensor(h,'sensor.humidity',83,'%');sensor(h,'sensor.uv',0,'');sensor(h,'sensor.bearing',355,'°');sensor(h,'sensor.gust',6.7,'km/h');sensor(h,'sensor.pressure',981,'hPa');sensor(h,'sensor.rain',0.8,'mm');sensor(h,'sensor.lux',2290,'lx');
  const a=data(config,h,now).state.attributes;
  assert.equal(a.temperature,6.3);assert.equal(a.humidity,83);assert.ok(Math.abs(a.wind_speed-3.96)<1e-8);
  assert.equal(a.wind_bearing,355);assert.equal(a.uv_index,0);assert.equal(a.wind_gust_speed,6.7);assert.equal(a.pressure,981);
  assert.equal(a.precipitation,0.2);assert.equal(metric(config,h,'rain_total',now).value,0.8);assert.equal(metric(config,h,'illuminance',now).value,2290);
});
test('missing native entity does not prevent hybrid data',()=>{const h=hass({temperature:'sensor.temp'});delete h.states['weather.home'];assert.equal(data(config,h,now).state.attributes.temperature,8);});
test('absent MQTT sensor: native',()=>assert.equal(payload(config,{states:{}},now),null));
test('expired forecast: native',()=>assert.equal(payload(config,hass({temperature:'sensor.temp'},now-1),now),null));
test('unavailable forecast: native',()=>assert.equal(payload(config,hass({temperature:'sensor.temp'},now+1,'unavailable'),now),null));
test('missing current forecast row: native',()=>{const h=hass({temperature:'sensor.temp'});h.states[forecastId].attributes.weather_hourly.shift();assert.equal(payload(config,h,now),null);});
test('stale, invalid, missing, or unavailable local measurements use model values',()=>{
  const h=hass({temperature:'sensor.temp',wind_speed:'sensor.wind',humidity:'sensor.humidity',pressure:'sensor.pressure'});
  sensor(h,'sensor.temp',5,'°C',31*60000);sensor(h,'sensor.wind',3,'W');sensor(h,'sensor.humidity','unavailable','%');
  const a=data(config,h,now).state.attributes;
  assert.equal(a.temperature,8);assert.equal(a.wind_speed,10);assert.equal(a.humidity,77);assert.equal(a.pressure,1000);
});
test('invalid configured entity ID: native',()=>assert.equal(payload(config,hass({temperature:'not-an-entity'}),now),null));
test('metric-to-imperial conversions are consistent for local values and forecast',()=>{
  const h=hass({temperature:'sensor.temp',wind_speed:'sensor.wind'});
  sensor(h,'sensor.temp',50,'°F');sensor(h,'sensor.wind',2,'m/s');
  Object.assign(h.states['weather.home'].attributes,{temperature_unit:'°F',wind_speed_unit:'mph',visibility_unit:'mi',precipitation_unit:'in'});
  const r=data(config,h,now);
  assert.equal(r.state.attributes.temperature,50);assert.equal(r.hourly[1].temperature,48.2);
  assert.ok(Math.abs(r.state.attributes.wind_speed-7.2/1.609344)<1e-8);
  assert.ok(Math.abs(r.state.attributes.visibility-3/1.609344)<1e-8);
});
test('rain total zero is valid, stale rain is hidden',()=>{
  const h=hass({rain_total:'sensor.rain'});sensor(h,'sensor.rain',0,'mm');
  assert.equal(metric(config,h,'rain_total',now).value,0);assert.equal(metric(config,h,'rain_total',now+31*60000),null);
});
test('lux uses measured value and units only',()=>{
  const h=hass({illuminance:'sensor.lux'});sensor(h,'sensor.lux',2290,'lx');assert.equal(metric(config,h,'illuminance',now).value,2290);h.states['sensor.lux'].attributes.unit_of_measurement='W/m²';assert.equal(metric(config,h,'illuminance',now),null);
});
test('local entity updates and MQTT updates invalidate view data',()=>{
  const h=hass({temperature:'sensor.temp'});sensor(h,'sensor.temp',5,'°C');
  const updated={states:{...h.states}};sensor(updated,'sensor.temp',6,'°C');
  assert.equal(changed(config,h,updated),true);assert.equal(changed({...config,shwm_mode:'native'},h,updated),false);
  assert.equal(changed(config,h,{states:{...h.states,[forecastId]:{...h.states[forecastId]}}}),true);
});
test('Node-RED function compiles and publishes optional station fields, freshness, and forecast rows',()=>{
  const flow=JSON.parse(read('integration/node-red/shwm-weather-advisor.json'));
  for (const f of flow.filter(n=>n.type==='function')) assert.doesNotThrow(()=>new Function('msg','node','context','env',f.func));
  const fn=flow.find(n=>n.name==='Weather consensus • MQTT');
  for(const key of ['wind_speed','wind_bearing','wind_gust_speed','uv_index','illuminance','rain_total']) assert.match(fn.func,new RegExp(key+':cfg\\.'));
  for(const key of ['weather_hourly','weather_daily','local_sensors','local_max_age_min','valid_until']) assert.ok(fn.func.includes(key));
  const params=flow.find(n=>n.type==='subflow').env;
  assert.ok(params.filter(p=>p.name.startsWith('OUTDOOR_')&&p.name.endsWith('_ENTITY')).every(p=>p.value===''));
});
test('HACS distribution uses the original card name and a single bundle',()=>{
  assert.equal(JSON.parse(read('hacs.json')).filename,'cielo-weather-card.js');
  assert.deepEqual(readdirSync(new URL('../dist/',import.meta.url)).filter(p=>p.endsWith('.js')),['cielo-weather-card.js']);
  assert.match(read('dist/cielo-weather-card.js'),/const CARD_TYPE = "cielo-weather-card"/);
});
test('hybrid provider removes native subscription, ignores late callback, and restores native when expired',async()=>{
  const vmContext=vm.createContext({HTMLElement:class{},Math,Date:class extends Date {static now(){return now;}},Number,Promise,console});
  vm.runInContext(['70-icons','85-shwm','90-card'].map(f=>read('src/'+f+'.js')).join('\n')+'\nthis.Card=CieloWeatherCard;',vmContext);
  const card=Object.create(vmContext.Card.prototype);
  Object.assign(card,{_config:config,_connected:true,_subToken:0,_unsubs:[],_forecast:{hourly:null,daily:null,twice_daily:null},_dataVersion:0,_updateAll(){},_hass:null});
  const requests=[],unsubscribed=[];
  const connection={subscribeMessage(cb,req){requests.push({cb,req});return Promise.resolve(()=>unsubscribed.push(req.entity_id));}};
  const withConnection=h=>({...h,connection});
  card.hass=withConnection(hass());await Promise.resolve();
  assert.equal(requests[0].req.entity_id,config.entity);
  card.hass=withConnection(hass({temperature:'sensor.temp'}));await Promise.resolve();
  assert.equal(requests.length,1);assert.equal(card._shwmActive,true);assert.equal(unsubscribed[0],config.entity);
  requests[0].cb({forecast:[{temperature:666}]});assert.equal(card._forecast.hourly,null);
  card.hass=withConnection(hass({temperature:'sensor.temp'},now-1));await Promise.resolve();
  assert.equal(requests.length,2);assert.equal(card._shwmActive,false);assert.equal(requests[1].req.entity_id,config.entity);
});
