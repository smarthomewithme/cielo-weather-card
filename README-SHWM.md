# Cielo + SHWM experiment · 0.1.16-shwm.2

Private integration experiment based on Fabio Scarparo's MIT-licensed Cielo Weather Card 0.1.16 and SHWM Weather Advisor 1.5 RC10. The original Cielo source, license and credit are retained. This private imported repository preserves the original Cielo history and assets. The experimental build is distinct from the original Cielo bundle, which remains available for comparison. Base upstream commit: d3b0beda96ade4fbfa884d874f89145078117f74.

Upstream:
- https://github.com/fabioscarparo/cielo-weather-card
- https://github.com/smarthomewithme/shwm-weather-advisor

## How it works

The experimental card uses a distinct custom element, `custom:cielo-shwm-weather-card`, so it can be installed alongside the original. It starts with the normal HA weather entity. SHWM is optional:

* No local sensor entity IDs in the Node-RED CONFIG: use original Cielo source.
* At least one local entity ID and fresh SHWM forecast: use the weather template entity. Each current measurement uses its own valid and fresh local observation, otherwise the corresponding SHWM forecast value. The hourly/daily forecast always comes from the forecast engine, not copied from live sensors.
* An expired or unavailable SHWM forecast/weather entity makes the card switch back to native Cielo automatically. When SHWM recovers it switches back, clearing previous forecast subscriptions to avoid mixing data.
* Sensor freshness defaults to 30 minutes; adjust **Sensor max age (minutes)** in CONFIG for reporting frequency. HA's report timestamp is preferred, with last-updated as a fallback. No fake zero for missing sensors. Zero wind, UV or rainfall is a valid observation.
* Rain total and illuminance are measured-only and shown separately in the current view; accumulated rain is not forecast precipitation. If missing/stale they are hidden. Wind gust is displayed automatically in current view when configured. No claim is made about battery/solar source from undecoded RF flags.

## Manual test install (HA, not deployed automatically)

For the complete Polish installation guide and ready-made download, see [INSTALL-PL.md](INSTALL-PL.md). The package variant is available in `integration/home-assistant/packages/cielo_shwm_weather.yaml` (use it OR the list-item template below, never both).

1. Back up the current Node-RED flow. Use the provided `integration/node-red/shwm-weather-advisor.json` as an update to the existing Advisor, NOT a second concurrently deployed copy: it shares the original node IDs, MQTT topics and discovery IDs. Preserve/re-enter existing CONFIG server, MQTT broker, preferences, optional model and sensors; enable MQTT. Press Refresh now after config changes. Verify `sensor.shwm_weather_forecast` is ready and its attributes include `local_sensors` and `valid_until`.
2. Append the list item from `integration/home-assistant/weather-template.yaml` to the existing template configuration (or root of the template include). Do not duplicate the top-level template key. This is a separate weather entity with unique_id `cielo_shwm_weather`; it doesn't replace `weather.pogodynka`. Validate configuration in HA before reloading templates/restarting. Check actual entity ID in HA.
3. Copy `dist/cielo-shwm-weather-card.js` to `/config/www/`. Add a Lovelace resource `/local/cielo-shwm-weather-card.js?v=0.1.16-shwm.2` of type JavaScript module. Keep the existing Cielo resource unchanged. 
4. Add a new experimental card using the example below. Select your normal weather entity and the hybrid template entity. The optional forecast sensor defaults to `sensor.shwm_weather_forecast`. Change it only if your entity ID differs (the HA template source must then match).

```yaml
type: custom:cielo-shwm-weather-card
entity: weather.home
shwm_weather_entity: weather.cielo_shwm_weather
shwm_forecast_sensor: sensor.shwm_weather_forecast
decimals: 1
```

All weather entities above are examples; check actual IDs first. To use native Cielo only, omit both SHWM fields.

## Node-RED CONFIG: optional sensors

Enter entity IDs in the CONFIG subflow instance, not in the card. Leave unused fields empty. Use any compatible Home Assistant sensors, not only the SHWM ESP reader.

| CONFIG field | Actual measurement | Accepted units |
|---|---|---|
| OUTDOOR_TEMP_ENTITY | Outdoor temperature | °C, °F, K |
| OUTDOOR_HUMIDITY_ENTITY | Outdoor relative humidity | % |
| OUTDOOR_PRESSURE_ENTITY | Atmospheric pressure | hPa, mbar, Pa, kPa, bar, mmHg, inHg |
| CURRENT_WEATHER_ENTITY | Current condition (optional) | HA weather state |
| OUTDOOR_WIND_SPEED_ENTITY | Average/current wind speed | km/h, m/s, mph, kn, ft/s |
| OUTDOOR_WIND_BEARING_ENTITY | Meteorological wind direction | °, deg |
| OUTDOOR_WIND_GUST_ENTITY | Gust speed | km/h, m/s, mph, kn, ft/s |
| OUTDOOR_UV_ENTITY | UV index | no unit, UVI, index |
| OUTDOOR_RAIN_TOTAL_ENTITY | Cumulative rainfall | mm, in |
| OUTDOOR_ILLUMINANCE_ENTITY | Illuminance | lx, klx |

The forecast uses the existing AIFS + ICON temperature consensus and Open-Meteo Best Match for other fields, with optional HA forecast comparison. Hourly template horizon is 72 hours (Cielo default display 24); daily forecast remains limited by the source. It doesn't treat the optional HA forecast comparison as a third independent temperature family.

## Verification

Run `npm run package:ha` to rebuild the bundle, generate the HA package from the canonical template, and create the installation ZIP and SHA-256 file. Run `npm test` (30 tests), including upstream tests and the experiment's native/temperature/full-station/failure/source-switch and station-extra tests. The template rendering test requires Python 3, PyYAML and Jinja2: `python3 tests/test_template.py`. Run `python3 tests/test_install_package.py` with the same Python dependencies to validate the installed package against canonical sources. Neither simulated tests nor YAML parsing constitute validation on a running Home Assistant. Before release, test real HA entity IDs, MQTT payload refresh, weather.get_forecasts, card rendering in dashboard and fallback by temporarily disabling a selected sensor. ESP firmware isn't modified.

This code is experimental; retain the existing dashboard/flow backup and original Cielo. No HACS release has been published. The original upstream Pages publishing workflow is replaced with a manual, non-deploying check. Validation is manual, and no Actions run is required for the local test build.
