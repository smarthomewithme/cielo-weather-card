import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const context = { Date, Number, Math };
vm.createContext(context);
vm.runInContext(readFileSync(new URL('../src/85-shwm.js', import.meta.url),'utf8')+'\nthis.choose=shwmWeatherEntity;this.metric=shwmStationMetric;',context);
const choose=context.choose, metric=context.metric;
const now=Date.parse('2026-12-20T08:00:00Z');
const config={ entity:'weather.home',shwm_weather_entity:'weather.cielo_shwm_weather' };
function hass(local={},expiry=now+3600000,weatherState='cloudy') {
 return {states:{
  'sensor.shwm_weather_forecast':{state:'ready',attributes:{local_sensors:local,valid_until:new Date(expiry).toISOString(),local_max_age_min:30}},
  'weather.cielo_shwm_weather':{state:weatherState,attributes:{temperature:6.3}},
 }};
}
test('native card stays native without SHWM config',()=>assert.equal(choose({entity:config.entity},hass({temperature:'sensor.temp'}),now),config.entity));
test('no local sensors: native Cielo',()=>assert.equal(choose(config,hass(),now),config.entity));
test('temperature only: hybrid',()=>assert.equal(choose(config,hass({temperature:'sensor.temp'}),now),config.shwm_weather_entity));
test('full station: hybrid',()=>assert.equal(choose(config,hass({temperature:'sensor.temp',wind_speed:'sensor.wind',humidity:'sensor.humidity',uv_index:'sensor.uv'}),now),config.shwm_weather_entity));
test('absent MQTT sensor: native',()=>assert.equal(choose(config,{states:{}},now),config.entity));
test('expired forecast: native',()=>assert.equal(choose(config,hass({temperature:'sensor.temp'},now-1),now),config.entity));
test('unavailable hybrid weather: native',()=>assert.equal(choose(config,hass({temperature:'sensor.temp'},now+1,'unavailable'),now),config.entity));
test('unknown sensor value does not disable hybrid forecast: per-field fallback belongs to template',()=>assert.equal(choose(config,hass({temperature:'sensor.temp'}),now),config.shwm_weather_entity));
test('invalid configured entity ID: native',()=>assert.equal(choose(config,hass({temperature:'not-an-entity'}),now),config.entity));
test('rain total zero is valid, stale rain is hidden',()=>{
 const h=hass({rain_total:'sensor.rain'});
 h.states['sensor.rain']={state:'0',attributes:{unit_of_measurement:'mm'},last_reported:new Date(now-60000).toISOString()};
 assert.equal(metric(config,h,'rain_total',now).value,0);
 assert.equal(metric(config,h,'rain_total',now+31*60000),null);
});
test('lux uses measured value and units only',()=>{
 const h=hass({illuminance:'sensor.lux'});
 h.states['sensor.lux']={state:'2290',attributes:{unit_of_measurement:'lx'},last_updated:new Date(now).toISOString()};
 assert.equal(metric(config,h,'illuminance',now).value,2290);
 h.states['sensor.lux'].attributes.unit_of_measurement='W/m²';
 assert.equal(metric(config,h,'illuminance',now),null);
});
test('node-red function compiles and publishes all configured station fields',()=>{
 const flow=JSON.parse(readFileSync(new URL('../integration/node-red/shwm-weather-advisor.json',import.meta.url)));
 const fn=flow.find(n=>n.name==='Weather consensus • MQTT');
 assert.doesNotThrow(()=>new Function('msg','node','context','env',fn.func));
 for (const key of ['wind_speed','wind_bearing','wind_gust_speed','uv_index','illuminance','rain_total']) assert.match(fn.func,new RegExp(key+':cfg\\.'));
});
test('source switch tears down previous forecast and ignores late callbacks',async()=>{
 const vmContext=vm.createContext({HTMLElement:class{},Math,Date:class extends Date {static now(){return now;}},Number,Promise,console});
 const files=['70-icons','85-shwm','90-card'];
 vm.runInContext(files.map(f=>readFileSync(new URL('../src/'+f+'.js',import.meta.url),'utf8')).join('\n')+'\nthis.Card=CieloWeatherCard;this.normalizeForecast=()=>[];',vmContext);
 const proto=vmContext.Card.prototype;
 const card=Object.create(proto);
 Object.assign(card,{_config:config,_connected:true,_subToken:0,_unsubs:[],_forecast:{hourly:null,daily:null,twice_daily:null},_dataVersion:0,_updateAll(){},_hass:null});
 let requests=[],unsubscribed=[];
 function withConnection(h) {
   h.states['weather.home']={entity_id:'weather.home',state:'cloudy',attributes:{supported_features:2}};
   h.states['weather.cielo_shwm_weather'].entity_id='weather.cielo_shwm_weather';
   h.states['weather.cielo_shwm_weather'].attributes.supported_features=2;
   h.connection={subscribeMessage(cb,req){requests.push({cb,req});return Promise.resolve(()=>unsubscribed.push(req.entity_id));}};
   return h;
 }
 card.hass=withConnection(hass());
 await Promise.resolve();
 assert.equal(requests[0].req.entity_id,config.entity);
 card.hass=withConnection(hass({temperature:'sensor.temp'}));
 await Promise.resolve();
 assert.equal(requests[1].req.entity_id,config.shwm_weather_entity);
 assert.equal(unsubscribed[0],config.entity);
 requests[0].cb({forecast:[{temperature:666}]});
 assert.equal(card._forecast.hourly,null);
 card.hass=withConnection(hass({temperature:'sensor.temp'},now-1));
 await Promise.resolve();
 assert.equal(requests[2].req.entity_id,config.entity);
 assert.equal(unsubscribed[1],config.shwm_weather_entity);
});
