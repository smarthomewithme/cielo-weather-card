import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const flow=JSON.parse(readFileSync(new URL('../integration/node-red/shwm-weather-advisor.json',import.meta.url),'utf8'));
const get=name=>flow.find(n=>n.name===name);
const publisher=get('Publish through HA MQTT');
function harness(enabled=true){
  let time=Date.parse('2026-12-20T08:30:00Z'),status=[],store=new Map();
  const clock=class extends Date {static now(){return time;}};
  let active=enabled;
  const sandbox=vm.createContext({Date:clock,context:{get:k=>store.get(k),set:(k,v)=>store.set(k,v)},env:{get:k=>k==='MQTT_ENABLED'?active:undefined},node:{status:v=>status.push(v)}});
  const run=vm.runInContext('(function(msg){'+publisher.func+'})',sandbox);
  return {run,add:ms=>time+=ms,disable:()=>active=false,status};
}
const msg=(topic,payload='{}',retain=true)=>({topic,payload,retain,qos:1});
const batch=(...messages)=>({topic:'shwm/mqtt/batch',payload:messages});
const ack=req=>({_shwm_mqtt:req._shwm_mqtt,payload:null});
const result=r=>r?.[0];
test('flow reuses only the selected HA server; no independent broker, credentials or MQTT node',()=>{
  assert.equal(flow.filter(n=>['mqtt in','mqtt out','mqtt-broker'].includes(n.type)).length,0);
  const sub=flow.find(n=>n.type==='subflow');
  assert.equal(sub.env.find(e=>e.name==='MQTT_ENABLED').value,'true');
  assert.ok(!sub.env.some(e=>e.name==='MQTT_BROKER'));
  assert.equal(get('HA API · mqtt.publish').server,'${HA_SERVER}');
  assert.equal(get('HA refresh button').server,'${HA_SERVER}');
  const catchNode=get('MQTT publish errors');
  assert.deepEqual(catchNode.scope,[get('HA API · mqtt.publish').id]);
});
test('HA websocket publishes exact topic, payload, QoS and retain; empty retained payload is preserved',()=>{
  const h=harness();
  const req=result(h.run(batch(msg('homeassistant/sensor/example/config',''),msg('shwm/weather/state','ready'))));
  assert.deepEqual(JSON.parse(JSON.stringify(req.payload)),{protocol:'websocket',data:{type:'call_service',domain:'mqtt',service:'publish',service_data:{topic:'homeassistant/sensor/example/config',payload:'',qos:1,retain:true}}});
  const next=result(h.run(ack(req)));
  assert.equal(next.payload.data.service_data.payload,'ready');
  const done=h.run(ack(next));
  assert.equal(done[0],null);
  assert.equal(done[1].payload.status,'ha_accepted');
});
test('new batch waits for active messages; only newest pending batch is sent',()=>{
  const h=harness();
  const first=result(h.run(batch(msg('a'),msg('b'))));
  assert.equal(result(h.run(batch(msg('older')))),null);
  assert.equal(result(h.run(batch(msg('newest')))),null);
  const second=result(h.run(ack(first)));
  assert.equal(second.payload.data.service_data.topic,'b');
  const third=result(h.run(ack(second)));
  assert.equal(third.payload.data.service_data.topic,'newest');
});
test('service error produces diagnostics, throttles retries, and ignores late replies',()=>{
  const h=harness(),first=result(h.run(batch(msg('a'),msg('b'))));
  const fail=h.run({...ack(first),error:{message:'not found'}});
  assert.equal(fail[1].payload.status,'failed');
  assert.equal(result(h.run({topic:'tick'})),null);
  h.add(60000);
  const retry=result(h.run({topic:'tick'}));
  assert.notEqual(retry._shwm_mqtt,first._shwm_mqtt);
  assert.equal(retry.payload.data.service_data.topic,'a');
  assert.equal(h.run(ack(first)),null);
  const next=result(h.run(ack(retry)));
  assert.equal(next.payload.data.service_data.topic,'b');
});
test('timed-out publication recovers with a fresh token and newer pending forecast',()=>{
  const h=harness(),first=result(h.run(batch(msg('old'))));
  h.run(batch(msg('new')));
  h.add(60000); const timeout=h.run({topic:'tick'});
  assert.equal(timeout[1].payload.status,'failed');
  h.add(60000);const retry=result(h.run({topic:'tick'}));
  assert.equal(retry.payload.data.service_data.topic,'new');
  assert.equal(h.run(ack(first)),null);
});
test('disabled publication clears queues and ignores late acknowledgements',()=>{
  const h=harness(),first=result(h.run(batch(msg('a'),msg('b'))));h.disable();
  assert.equal(h.run(ack(first)),null);
  assert.equal(h.run({topic:'tick'}),null);
});
test('HA refresh button triggers on a recent press, not startup or stale state',()=>{
  const clock=class extends Date {static now(){return Date.parse('2026-12-20T08:30:00Z');}};
  const ctx=vm.createContext({Date:clock,env:{get:()=>true}});
  const f=vm.runInContext('(function(msg){'+get('Refresh on button press').func+'})',ctx);
  assert.equal(f({payload:'2026-12-20T08:29:59Z'}).topic,'refresh');
  assert.equal(f({payload:'2026-12-20T08:00:00Z'}),null);
  assert.equal(f({payload:'unavailable'}),null);
  assert.equal(get('HA refresh button').outputInitially,false);
});
test('forecast publisher emits a single complete batch including discovery and forecast attributes',()=>{
  const source=get('Weather consensus • MQTT').func;
  const start=source.indexOf('function mqtt('),end=source.indexOf('function fresh(');
  const ctx=vm.createContext({Date,cfg:{mqtt:true,id:'shwm_weather',prefix:'homeassistant',name:'SHWM Weather Advisor',interval:6*3600000,localTemp:'sensor.temp',localMaxAge:30},out:Array(9).fill(null),H:3600000});
  vm.runInContext(source.slice(start,end)+'\nthis.publish=publish;',ctx);
  const r={status:'ok',days:[{mean:7},{mean:8}],updated:'2026-12-20T08:00:00Z',weather_hourly:[{datetime:'2026-12-20T08:00:00Z',temperature:7}],weather_daily:[]};
  ctx.publish(r);
  const batch=ctx.out[8];assert.equal(batch.topic,'shwm/mqtt/batch');
  const p=batch.payload.find(x=>x.topic==='shwm/weather/shwm_weather/forecast_attributes');
  assert.equal(JSON.parse(p.payload).local_sensors.temperature,'sensor.temp');
  assert.equal(p.retain,true);
  assert.ok(batch.payload.some(x=>x.topic==='homeassistant/button/shwm_weather/refresh/config'));
  assert.ok(batch.payload.some(x=>x.topic==='shwm/weather/shwm_weather/availability'&&x.payload==='online'));
});
