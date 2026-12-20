"""Offline Jinja rendering of the actual HA template. No HA runtime required."""
from datetime import datetime, timezone, timedelta
from pathlib import Path
import math
import yaml
from jinja2 import Environment, StrictUndefined
NOW = datetime(2026,12,20,8,tzinfo=timezone.utc)
def stamp(x,default=0):
    try: return x.timestamp() if isinstance(x,datetime) else datetime.fromisoformat(x.replace('Z','+00:00')).timestamp()
    except Exception: return default
class States:
    def __init__(self): self.data={}
    def __getitem__(self,key): return self.data.get(key)
    def __call__(self,key): return getattr(self.data.get(key),'state','unknown')
states=States()
class State:
    def __init__(self,v,unit,age=0):
        self.state=str(v);self.attributes={'unit_of_measurement':unit};self.last_reported=NOW-timedelta(minutes=age);self.last_updated=self.last_reported
def attr(entity,key): return states.data[entity].attributes.get(key) if entity in states.data else None
env=Environment(undefined=StrictUndefined)
env.globals.update(states=states,state_attr=attr,as_timestamp=stamp,now=lambda:NOW)
cfg={}
row={'temperature':9,'humidity':70,'pressure':990,'wind_speed':17,'wind_bearing':250,'wind_gust_speed':38,'uv_index':2,'condition':'cloudy'}
w=yaml.safe_load((Path(__file__).parent.parent/'integration/home-assistant/weather-template.yaml').read_text())[0]['weather'][0]
def val(key): return env.from_string(w[key]).render(cfg=cfg,current=row,max_age=30).strip()
def check(key,expected):
    got=val(key)
    if isinstance(expected,(int,float)): assert math.isclose(float(got),expected,abs_tol=0.11),(key,got,expected)
    else: assert got==expected,(key,got,expected)
for key in row: check(key,row[key])
for key,value,unit,expect in [('temperature',44.6,'°F',7),('humidity',83,'%',83),('pressure',98.1,'kPa',981),('wind_speed',1.1,'m/s',4),('wind_gust_speed',6.7,'km/h',6.7),('wind_bearing',317,'°',317),('uv_index',0,None,0)]:
    id='sensor.'+key; cfg[key]=id; states.data[id]=State(value,unit);check(key,expect)
    states.data[id]=State(value,unit,31);check(key,row[key])
    states.data[id]=State('unavailable',unit);check(key,row[key])
    states.data.pop(id);check(key,row[key])
# A real zero is not false or missing.
cfg['wind_speed']='sensor.wind';states.data['sensor.wind']=State(0,'km/h');check('wind_speed',0)
states.data['sensor.wind']=State(5,'W');check('wind_speed',row['wind_speed'])
cfg['condition']='weather.station';states.data['weather.station']=State('rainy',None);check('condition','rainy')
states.data['weather.station']=State('rainy',None,40);check('condition','cloudy')
print('Template checks passed: native model, fresh local values, unit conversion, stale/invalid/missing states, zero, condition fallback')
