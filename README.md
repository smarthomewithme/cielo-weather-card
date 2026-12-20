# Cielo Weather Card — SHWM

[Cielo Weather Card](https://github.com/fabioscarparo/cielo-weather-card) by Fabio Scarparo, with optional local weather observations and the [SHWM Weather Advisor](https://github.com/smarthomewithme/shwm-weather-advisor) forecast.

This independent experimental fork preserves the original card type, installation layout, visual design and native Home Assistant weather support. No Node-RED flow is required for standard Cielo.

## 1. Install Cielo

### HACS (recommended)

[![Open in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=smarthomewithme&repository=cielo-weather-card&category=plugin)

1. In Home Assistant, open **HACS → Custom repositories**.
2. Enter `https://github.com/smarthomewithme/cielo-weather-card` and select **Dashboard** as the category.
3. Add the repository, open **Cielo Weather Card (SHWM)** and select **Download** (the default branch).
4. Reload the browser, edit a dashboard and add the Cielo Weather Card. Select your normal `weather.*` entity if you want native Cielo or an independent fallback for SHWM.

If the original Cielo is already installed, remove its HACS installation first and ensure its dashboard resource is no longer loaded. The two versions use the same custom-element name. Existing card configurations can be reused.

The usual configuration is unchanged:

```yaml
type: custom:cielo-weather-card
entity: weather.home
```

Replace `weather.home` with your own weather entity. If you have configured the optional SHWM flow and at least one local sensor, you can leave the weather entity unset:

```yaml
type: custom:cielo-weather-card
shwm_mode: auto
```

No separate weather integration is required in this configuration. Without a fallback, the card displays an unavailable message if the SHWM forecast stops. **Cielo only** requires a regular HA weather integration, such as Met.no.

## 2. Optional: use your own weather sensors

**[Download the Node-RED flow](integration/node-red/shwm-weather-advisor.json)** using GitHub's download raw file button.

Requirements: Node-RED with `node-red-contrib-home-assistant-websocket`, an existing Home Assistant server connection, and the MQTT integration already configured in that Home Assistant instance (Mosquitto or another supported broker). The flow uses HA’s existing broker connection through `mqtt.publish` automatically. **No MQTT broker address, port, username or password is required in Node-RED.** For testing, use a separate HA/MQTT environment.

1. In Node-RED, open **Menu → Import**, select the downloaded JSON file and import it.
2. Open **SHWM Weather — CONFIG**.
3. Select your existing **Home Assistant** server. Leave **Publish forecast to Home Assistant** enabled (the default).
4. Enter the entity IDs of the sensors you want to use. Leave all others blank.
5. Deploy. The flow starts automatically after about four seconds, including after changing sensor configuration. If HA is not ready yet, the first four attempts retry every minute. Wait for `sensor.shwm_weather_forecast` to become `ready` in Home Assistant.

No additional Home Assistant YAML, template weather entity, custom integration, MQTT broker node, MQTT discovery file or second card is required. If the flow reports MQTT publication errors, check that **Settings → Devices & services → MQTT** is configured and connected in the selected Home Assistant. The flow retries failed publication batches automatically. The HA refresh button uses its default entity ID, `button.shwm_weather_refresh`; the Node-RED **Refresh now** inject button remains available if that entity has been renamed. When upgrading an earlier flow, stop/remove the older instance before importing and deploying the replacement.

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
| No local sensor configured | Original Cielo weather entity (if configured) | Original Cielo weather entity (if configured) |
| One or more sensors configured and SHWM forecast ready | Fresh configured observations, with missing/invalid/stale readings filled by the SHWM model where available | SHWM Weather Advisor |
| SHWM forecast unavailable or expired | Original Cielo weather entity (if configured) | Original Cielo weather entity (if configured) |

Temperature-only and full weather-station configurations are the same mode. Local observations do not overwrite future predictions. Rain total and illuminance are separate measured metrics, not forecast precipitation or solar irradiance. The card reads the published MQTT forecast and local HA entity states directly.

The visual editor defaults to **Weather source → Auto (SHWM + HA weather fallback)**. The separate **SHWM forecast sensor (optional)** field is auto-detected by default. **Weather entity (optional fallback)** can be left blank in Auto mode; select a regular `weather.*` entity only if independent fallback is desired. The MQTT forecast belongs to the `sensor.*` domain and is not selectable in the weather-entity field. Select **Cielo only (HA weather entity)** to opt out even if the flow is installed; in this mode a weather entity is required and the SHWM selector is hidden. If HA has assigned a different entity ID to the MQTT forecast, set **SHWM forecast sensor (optional)** to the actual sensor.

## Status and credits

Version **0.1.16-shwm.6** is a public test candidate available from the default branch through HACS custom repositories. It is not an official upstream release or a verified stable version. The original Cielo project is not modified. GitHub Pages remains disabled. See the [test plan](docs/TEST-PLAN.md), [technical notes](README-SHWM.md), [status](docs/STATUS.md) and [changelog](CHANGELOG.md).

- [Original Cielo documentation](docs/UPSTREAM-README.md)
- [Cielo MIT license](LICENSE) · [Weather Advisor MIT license](integration/LICENSE)
