// Optional SHWM provider. Forecast rows are never overwritten by observations.
const SHWM_FORECAST_SENSOR = "sensor.shwm_weather_forecast";
const SHWM_LOCAL_KEYS = ["temperature", "humidity", "pressure", "condition", "wind_speed", "wind_bearing", "wind_gust_speed", "uv_index", "rain_total", "illuminance"];
const SHWM_CONDITIONS = ["clear-night", "cloudy", "exceptional", "fog", "hail", "lightning", "lightning-rainy", "partlycloudy", "pouring", "rainy", "snowy", "snowy-rainy", "sunny", "windy", "windy-variant"];
const SHWM_WIND = { "km/h": 1, kmh: 1, "m/s": 3.6, mph: 1.609344, kn: 1.852, kt: 1.852, "ft/s": 1.09728 };
const SHWM_PRESSURE = { hPa: 1, mbar: 1, Pa: .01, kPa: 10, bar: 1000, mmHg: 1.333223874, inHg: 33.8638866667 };
const SHWM_LENGTH = { km: 1, mi: 1.609344, m: .001 };
const SHWM_RAIN = { mm: 1, in: 25.4 };
const SHWM_ENTITY = /^(sensor|weather)\.[a-zA-Z0-9_]+$/;
const shwmNum = value => typeof value === "number" && Number.isFinite(value) ? value : undefined;
function shwmPayload(config, hass, now = Date.now()) {
  if (config?.shwm_mode === "native") return null;
  const sensor = hass?.states?.[config?.shwm_forecast_sensor || SHWM_FORECAST_SENSOR];
  const attrs = sensor?.attributes;
  if (sensor?.state !== "ready" || !attrs || !(Date.parse(attrs.valid_until) > now)) return null;
  const local = attrs.local_sensors;
  if (!local || !SHWM_LOCAL_KEYS.some(k => typeof local[k] === "string" && SHWM_ENTITY.test(local[k]))) return null;
  if (!Array.isArray(attrs.weather_hourly)) return null;
  const hour = Math.floor(now / 3600000) * 3600000;
  const current = attrs.weather_hourly.find(row => row && Date.parse(row.datetime) === hour && shwmNum(row.temperature) !== undefined);
  if (!current) return null;
  return { attrs, current };
}
function shwmFreshState(attrs, hass, key, now) {
  const id = attrs?.local_sensors?.[key];
  if (typeof id !== "string" || !SHWM_ENTITY.test(id)) return null;
  const state = hass?.states?.[id];
  const age = now - Date.parse(state?.last_reported || state?.last_updated);
  const maxAge = Math.max(1, Math.min(1440, Number(attrs.local_max_age_min) || 30)) * 60000;
  if (!state || !Number.isFinite(age) || age < -60000 || age > maxAge || state.state == null || String(state.state).trim() === "") return null;
  return state;
}
function shwmObserved(attrs, hass, key, now) {
  const state = shwmFreshState(attrs, hass, key, now);
  if (!state) return undefined;
  if (key === "condition") return SHWM_CONDITIONS.includes(state.state) ? state.state : undefined;
  const unit = state.attributes?.unit_of_measurement;
  let v = Number(state.state);
  if (!Number.isFinite(v)) return undefined;
  switch (key) {
    case "temperature":
      if (unit === "°F") v = (v - 32) * 5 / 9;
      else if (unit === "K") v -= 273.15;
      else if (unit !== "°C") return undefined;
      return v >= -100 && v <= 75 ? v : undefined;
    case "humidity": return unit === "%" && v >= 0 && v <= 100 ? v : undefined;
    case "pressure":
      v *= SHWM_PRESSURE[unit];
      return v >= 250 && v <= 1100 ? v : undefined;
    case "wind_speed":
    case "wind_gust_speed":
      v *= SHWM_WIND[unit];
      return v >= 0 && v <= 500 ? v : undefined;
    case "wind_bearing": return ["°", "deg", "degree"].includes(unit) && v >= 0 && v <= 360 ? v : undefined;
    case "uv_index": return [undefined, null, "", "index", "UV index", "UVI"].includes(unit) && v >= 0 && v <= 30 ? v : undefined;
    default: return undefined;
  }
}
function shwmUnits(hass, native) {
  const a = native?.attributes || {}, u = hass.config?.unit_system || {};
  function pick(value, supported, fallback) { return supported.includes(value) ? value : fallback; }
  return {
    temperature_unit: pick(a.temperature_unit || u.temperature, ["°C", "°F", "K"], "°C"),
    wind_speed_unit: pick(a.wind_speed_unit || u.wind_speed, Object.keys(SHWM_WIND), "km/h"),
    pressure_unit: pick(a.pressure_unit || u.pressure, Object.keys(SHWM_PRESSURE), "hPa"),
    visibility_unit: pick(a.visibility_unit || u.length, Object.keys(SHWM_LENGTH), "km"),
    precipitation_unit: pick(a.precipitation_unit || u.accumulated_precipitation, Object.keys(SHWM_RAIN), "mm"),
  };
}
function shwmConvertRow(row, units) {
  const result = {};
  const temp = v => units.temperature_unit === "°F" ? v * 9 / 5 + 32 : units.temperature_unit === "K" ? v + 273.15 : v;
  const factors = {
    wind_speed: SHWM_WIND[units.wind_speed_unit], wind_gust_speed: SHWM_WIND[units.wind_speed_unit],
    pressure: SHWM_PRESSURE[units.pressure_unit], visibility: SHWM_LENGTH[units.visibility_unit],
    precipitation: SHWM_RAIN[units.precipitation_unit],
  };
  if (typeof row.datetime === "string") result.datetime = row.datetime;
  if (SHWM_CONDITIONS.includes(row.condition)) result.condition = row.condition;
  if (typeof row.is_daytime === "boolean") result.is_daytime = row.is_daytime;
  for (const key of ["temperature", "templow", "apparent_temperature", "dew_point", "wind_speed", "wind_gust_speed", "pressure", "visibility", "precipitation", "humidity", "wind_bearing", "uv_index", "cloud_coverage", "precipitation_probability"]) {
    const value = shwmNum(row[key]);
    if (value === undefined) continue;
    result[key] = ["temperature", "templow", "apparent_temperature", "dew_point"].includes(key) ? temp(value) : factors[key] ? value / factors[key] : value;
  }
  return result;
}
function shwmWeatherData(config, hass, now = Date.now()) {
  const payload = shwmPayload(config, hass, now);
  if (!payload) return null;
  const {attrs, current} = payload;
  const native = hass.states[config.entity];
  const units = shwmUnits(hass, native);
  const observed = {...current};
  for (const key of SHWM_LOCAL_KEYS) {
    if (key === "rain_total" || key === "illuminance") continue;
    const value = shwmObserved(attrs, hass, key, now);
    if (value !== undefined) observed[key] = value;
  }
  const normalized = shwmConvertRow(observed, units);
  const state = {
    entity_id: config.entity,
    state: normalized.condition || "unknown",
    attributes: {...normalized, ...units, friendly_name: native?.attributes?.friendly_name || hass.config?.location_name || "SHWM Weather"},
  };
  const rows = list => (Array.isArray(list) ? list : []).filter(r => r && Number.isFinite(Date.parse(r.datetime)) && shwmNum(r.temperature) !== undefined).map(r => shwmConvertRow(r, units));
  return { state, hourly: rows(attrs.weather_hourly), daily: rows(attrs.weather_daily) };
}
// Local totals and light are observations only, never forecast precipitation or radiation.
function shwmStationMetric(config, hass, key, now = Date.now()) {
  const attrs = hass?.states?.[config.shwm_forecast_sensor || SHWM_FORECAST_SENSOR]?.attributes;
  const state = shwmFreshState(attrs, hass, key, now);
  if (!state) return null;
  const value = Number(state.state);
  if (!Number.isFinite(value) || value < 0) return null;
  const unit = state.attributes?.unit_of_measurement;
  if (key === "rain_total" && ["mm", "in"].includes(unit)) return { value, unit };
  if (key === "illuminance" && ["lx", "klx"].includes(unit)) return { value, unit };
  return null;
}
function shwmExtraChanged(config, old, hass) {
  if (config.shwm_mode === "native") return false;
  const id = config.shwm_forecast_sensor || SHWM_FORECAST_SENSOR;
  if (old.states[id] !== hass.states[id]) return true;
  const local = hass.states[id]?.attributes?.local_sensors || {};
  return SHWM_LOCAL_KEYS.some(k => local[k] && old.states[local[k]] !== hass.states[local[k]]);
}
function shwmMetricLabel(hass, key) {
  return key === "rain_total" ? "Rain total" : "Illuminance";
}
