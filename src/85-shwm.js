// Optional SHWM integration; use the standard HA weather entity unless configured.
const SHWM_FORECAST_SENSOR = "sensor.shwm_weather_forecast";
const SHWM_LOCAL_KEYS = ["temperature", "humidity", "pressure", "condition", "wind_speed", "wind_bearing", "wind_gust_speed", "uv_index", "rain_total", "illuminance"];
function shwmWeatherEntity(config, hass, now = Date.now()) {
  const native = config?.entity;
  const hybrid = config?.shwm_weather_entity;
  if (!hybrid || hybrid === native) return native;
  const sensor = hass?.states?.[config.shwm_forecast_sensor || SHWM_FORECAST_SENSOR];
  const weather = hass?.states?.[hybrid];
  const attrs = sensor?.attributes;
  if (sensor?.state !== "ready" || !attrs || !weather || ["unknown", "unavailable", ""].includes(weather.state)) return native;
  if (!(Date.parse(attrs.valid_until) > now)) return native;
  const local = attrs.local_sensors;
  if (!local || !SHWM_LOCAL_KEYS.some(k => typeof local[k] === "string" && /^(sensor|weather)\.[a-zA-Z0-9_]+$/.test(local[k]))) return native;
  return hybrid;
}

// These are observations only; never inject cumulative rain or lux into forecast rows.
function shwmStationMetric(config, hass, key, now = Date.now()) {
  const attrs = hass?.states?.[config.shwm_forecast_sensor || SHWM_FORECAST_SENSOR]?.attributes;
  const id = attrs?.local_sensors?.[key];
  if (!id) return null;
  const state = hass.states[id];
  const age = now - Date.parse(state?.last_reported || state?.last_updated);
  const maxAge = Math.max(1, Math.min(1440, Number(attrs.local_max_age_min) || 30)) * 60000;
  if (!Number.isFinite(age) || age < -60000 || age > maxAge || !state || state.state === "" || state.state == null) return null;
  const value = Number(state.state);
  if (!Number.isFinite(value) || value < 0) return null;
  const unit = state.attributes?.unit_of_measurement;
  if (key === "rain_total" && ["mm", "in"].includes(unit)) return { value, unit };
  if (key === "illuminance" && ["lx", "klx"].includes(unit)) return { value, unit };
  return null;
}
function shwmExtraChanged(config, old, hass) {
  const id = config.shwm_forecast_sensor || SHWM_FORECAST_SENSOR;
  if (old.states[id] !== hass.states[id]) return true;
  const local = hass.states[id]?.attributes?.local_sensors || {};
  return ["rain_total", "illuminance"].some(k => local[k] && old.states[local[k]] !== hass.states[local[k]]);
}
function shwmMetricLabel(hass, key) {
  const pl = langOf(hass) === "pl";
  return key === "rain_total" ? (pl ? "Suma opadu" : "Rain total") : (pl ? "Natężenie światła" : "Illuminance");
}
