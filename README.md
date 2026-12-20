# Cielo Weather Card — SHWM experiment

[Cielo Weather Card](https://github.com/fabioscarparo/cielo-weather-card) by Fabio Scarparo, with optional local weather observations and the [SHWM Weather Advisor](https://github.com/smarthomewithme/shwm-weather-advisor) forecast.

This private experimental copy preserves the original card type, installation layout, visual design and native Home Assistant weather support. No Node-RED flow is required for standard Cielo.

## 1. Install Cielo

### HACS (standard installation)

> This repository is currently private. HACS requires a public GitHub repository, so these steps will work only if public distribution is authorized later. For private testing, use the single-file installation below.

1. In Home Assistant, open **HACS → Custom repositories**.
2. Enter `https://github.com/smarthomewithme/cielo-weather-card` and select **Dashboard** as the category.
3. Add the repository, open **Cielo Weather Card (SHWM)** and select **Download**.
4. Reload the browser, edit a dashboard and add the Cielo Weather Card. Select your normal `weather.*` entity.

[Open the HACS repository in Home Assistant](https://my.home-assistant.io/redirect/hacs_repository/?owner=smarthomewithme&repository=cielo-weather-card&category=plugin) (requires public access).

### Private testing (one file)

1. While signed in to GitHub, [download cielo-weather-card.js](dist/cielo-weather-card.js) using GitHub's download raw file button.
2. Copy it to `/config/www/cielo-weather-card.js` on your test Home Assistant.
3. Under **Settings → Dashboards → Resources**, add `/local/cielo-weather-card.js?v=0.1.16-shwm.3` as a JavaScript module.
4. Reload the browser and add the Cielo card. If the original Cielo resource is already loaded, replace it temporarily instead of loading both bundles: they use the same custom-element name.

The usual configuration is unchanged:

```yaml
type: custom:cielo-weather-card
entity: weather.home
```

Replace `weather.home` with your own weather entity. Keep it configured as a fallback.

## 2. Optional: use your own weather sensors

**[Download the Node-RED flow](integration/node-red/shwm-weather-advisor.json)** using GitHub's download raw file button.

Requirements: Node-RED with `node-red-contrib-home-assistant-websocket`, an existing Home Assistant server connection and an MQTT broker connected to Home Assistant. For testing, use an isolated test broker/namespace so the production Weather Advisor is not overwritten.

1. In Node-RED, open **Menu → Import**, select the downloaded JSON file and import it.
2. Open **SHWM Weather — CONFIG**.
3. Select your existing **Home Assistant** server, enable **MQTT / HA sensors** and select your existing **MQTT broker**.
4. Enter the entity IDs of the sensors you want to use. Leave all others blank.
5. Deploy and click **Refresh now**. Wait for `sensor.shwm_weather_forecast` to become `ready` in Home Assistant.

No additional Home Assistant YAML, template weather entity, custom integration, MQTT discovery file or second card is required.

| Optional field | Example entity ID |
| --- | --- |
| Temperature sensor | `sensor.outdoor_temperature` |
| Humidity sensor | `sensor.outdoor_humidity` |
| Pressure sensor | `sensor.outdoor_pressure` |
| Wind speed | `sensor.weather_station_wind_speed` |
| Wind bearing | `sensor.weather_station_wind_direction` |
| Wind gust | `sensor.weather_station_wind_gust` |
| UV index | `sensor.weather_station_uv_index` |
| Rain total | `sensor.weather_station_total_rain` |
| Illuminance | `sensor.weather_station_illuminance` |

These are examples, not required entity names. Use the actual IDs from your Home Assistant. You can also optionally supply a current-condition entity.

### How automatic selection works

| Configuration | Current weather | Hourly and daily forecast |
| --- | --- | --- |
| No local sensor configured | Original Cielo weather entity | Original Cielo weather entity |
| One or more sensors configured and SHWM forecast ready | Fresh configured observations, with missing/invalid/stale readings filled by the SHWM model where available | SHWM Weather Advisor |
| SHWM forecast unavailable or expired | Original Cielo weather entity | Original Cielo weather entity |

Temperature-only and full weather-station configurations are the same mode. Local observations do not overwrite future predictions. Rain total and illuminance are separate measured metrics, not forecast precipitation or solar irradiance. The card reads the published MQTT forecast and local HA entity states directly.

The visual editor defaults to **Weather source → Auto (Cielo + optional SHWM)**. Select **Cielo only** to opt out even if the flow is installed. If HA has assigned a different entity ID to the MQTT forecast, set **SHWM forecast sensor (optional)** to the actual sensor.

## Status and credits

Version **0.1.16-shwm.3** is a private test candidate. The original Cielo project is not modified. No public release or GitHub Pages deployment has been created. See the [test plan](docs/TEST-PLAN.md), [technical notes](README-SHWM.md), [status](docs/STATUS.md) and [changelog](CHANGELOG.md).

- [Original Cielo documentation](docs/UPSTREAM-README.md)
- [Cielo MIT license](LICENSE) · [Weather Advisor MIT license](integration/LICENSE)
