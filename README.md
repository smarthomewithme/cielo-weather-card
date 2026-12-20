# Cielo Weather Card — SHWM

An independent fork of [Cielo Weather Card](https://github.com/fabioscarparo/cielo-weather-card) by Fabio Scarparo, adding optional support for local Home Assistant sensors and the [SHWM Weather Advisor](https://github.com/smarthomewithme/shwm-weather-advisor) forecast.

**Standard Cielo works without Node-RED, MQTT or a personal weather station.** SHWM is an optional additional data provider; the original Cielo project remains unchanged.

## Choose how to use Cielo

| Setup | Current weather | Forecast | Additional requirements |
| --- | --- | --- | --- |
| Cielo only | HA weather entity | HA weather entity | An existing `weather.*` entity |
| Cielo + a temperature sensor | Local temperature; other values from the SHWM model if available | SHWM | Node-RED, MQTT and your temperature entity |
| Cielo + a weather station | Configured local measurements; missing values from the SHWM model if available | SHWM | Node-RED, MQTT and your station's entities |

The last two setups use the same configuration. Add any sensors you have; leave the others blank. You do not need a specific brand of weather station.

## 1. Install the card through HACS

[![Open in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=smarthomewithme&repository=cielo-weather-card&category=plugin)

1. Open **HACS → Custom repositories** (three-dot menu).
2. Paste `https://github.com/smarthomewithme/cielo-weather-card` and select **Dashboard**.
3. Add the repository, open **Cielo Weather Card (SHWM)** and select **Download** (default branch).
4. Reload the browser, edit your dashboard and add **Cielo Weather Card (SHWM)**.

**Already using Fabio's Cielo?** Remove its HACS installation first and ensure its dashboard resource is no longer loaded. The two versions share the same custom-element name. Your existing card configuration can be reused; do not load both versions at the same time.

### Using Cielo without SHWM

In the visual editor, choose **Weather source → Cielo only (HA weather entity)** and select your existing weather entity. Save the card.

Equivalent card configuration:

```yaml
type: custom:cielo-weather-card
entity: weather.home
shwm_mode: native
```

Replace `weather.home` with your own entity. If you have no weather entities, add a weather integration such as [Met.no](https://www.home-assistant.io/integrations/met/). Cielo displays the data from that integration; it does not fetch a separate forecast in native mode.

**That's it.** If you only want standard Cielo, skip the rest of the setup.

## 2. Optional: use your own sensors with SHWM

### Requirements

- Home Assistant with the sensors you want to use.
- Node-RED with `node-red-contrib-home-assistant-websocket` and a connection to the same Home Assistant.
- Home Assistant's [MQTT integration](https://www.home-assistant.io/integrations/mqtt/) already connected to a broker, such as Mosquitto.
- Internet access for the forecast requests to Open-Meteo.

The flow uses the MQTT connection already configured in Home Assistant. **No broker address, port, username or password needs to be entered in Node-RED.** No template weather entity or additional Home Assistant YAML is required.

### Import and configure the flow

**[Download the Node-RED flow (JSON)](integration/node-red/shwm-weather-advisor.json)** using GitHub's download raw file button.

1. Open Node-RED → **Menu → Import**, select the downloaded JSON and import it.
2. Open **SHWM Weather — CONFIG**. Use your existing Home Assistant connection. If a server selector is shown, select your usual HA server. If no selector is shown but the flow is already connected, no change is necessary.
3. Leave **Publish forecast to Home Assistant** enabled (the default).
4. Enter the actual entity IDs of the sensors you want to use. Leave all unused fields blank (see examples below).
5. Click **Deploy**. The forecast starts automatically after about four seconds. The first four startup attempts are one minute apart if HA or the forecast is not ready yet.
6. In Home Assistant, open **Developer tools → States** and find `sensor.shwm_weather_forecast`. Wait for its state to be `ready`.

The flow also creates a device named **SHWM Weather Advisor** in the MQTT integration. You can manually trigger a new forecast with **Refresh now** in Node-RED or `button.shwm_weather_refresh` in HA, but normal operation does not require either button.

### Choose your sensor entities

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

These are examples, not mandatory entity names. Copy the real IDs from **Developer tools → States**. The optional **Current weather** field accepts a supported current-condition entity if you have one. Leave pressure, rain, wind or any other unavailable sensor field empty. One temperature sensor is enough.

After adding or changing sensors, click **Deploy** again. The flow automatically refreshes and publishes the updated configuration.

### Configure the Cielo card

1. Edit the card and choose **Weather source → Auto (SHWM + HA weather fallback)**.
2. Leave **SHWM forecast sensor (optional)** empty to auto-detect `sensor.shwm_weather_forecast`. If HA assigned a different entity ID, select it here.
3. **Weather entity (optional fallback)** can be left blank. Select a normal `weather.*` entity only if you want an independent fallback when SHWM is unavailable.
4. Save the card. The current weather view displays **SHWM** when the hybrid provider is active.

Minimal configuration with no native fallback:

```yaml
type: custom:cielo-weather-card
shwm_mode: auto
```

Optional fallback and custom forecast sensor:

```yaml
type: custom:cielo-weather-card
entity: weather.home
shwm_mode: auto
shwm_forecast_sensor: sensor.shwm_weather_forecast
```

Do not enter the SHWM forecast sensor in the weather-entity field: it is a `sensor.*` entity, not a `weather.*` entity.

## 3. How automatic selection works

| Situation | What Cielo uses |
| --- | --- |
| Cielo only, or Auto without configured local sensors | The normal HA weather entity, if configured |
| Auto with at least one configured local sensor and a valid SHWM forecast | Fresh local readings plus SHWM model values and forecast |
| A configured sensor is unavailable, invalid or stale | The SHWM model value for that metric, if available |
| The SHWM forecast is unavailable or expired | The normal HA weather entity, if configured; otherwise an unavailable message |

Local readings update current weather, not future forecasts. Rain total and illuminance are separate measured metrics, not predictions. SHWM refreshes the forecast every six hours and automatically recovers from eligible failures. The optional manual refresh is mainly useful for testing.

## 4. Troubleshooting and updates

| Symptom | What to check |
| --- | --- |
| Weather entity list is empty | No `weather.*` entity exists in this HA. Add a weather integration only for Cielo-only mode or optional independent fallback. SHWM can run without one. |
| No SHWM entities appear after deployment | Check that the selected HA is connected to its MQTT broker, publication is enabled, and the flow has successfully fetched a forecast. Inspect the **Weather data / diagnostics** debug output. |
| No Home Assistant server selector in CONFIG | If HA calls already work, leave the connection alone. If the flow reports connection errors, open **Edit subflow template** and select the same existing HA server in **Home Assistant API**, **HA API · mqtt.publish** and **HA refresh button**. Redeploy. |
| Forecast entity is `unavailable` | Allow startup retries. Use **Refresh now** to diagnose, then inspect forecast `status`, `reason` and source errors in the debug output. A transport status of `ha_accepted` alone does not prove that the forecast is valid. |
| Cielo is still using its native forecast | Set the source to Auto, ensure at least one actual local sensor ID is configured in Node-RED and verify the SHWM forecast sensor is `ready`. The current-hour forecast must also be valid. |
| SHWM options are missing from the card editor | Make sure the SHWM fork is installed, not the upstream Cielo resource. Redownload this repository in HACS and hard-refresh your browser. |

**Updating the card:** use HACS to redownload the current default branch. Your dashboard configuration is preserved. Refresh the browser to load the new JavaScript.

**Updating the optional flow:** when a new flow is announced, save your sensor configuration, stop or remove the older instance, import the updated JSON, restore your configuration and deploy. Do not run two Weather Advisor instances publishing to the same MQTT namespace.

## Status and credits

Version **0.1.16-shwm.6** is a public test candidate available from the default branch through HACS custom repositories. It is not an official upstream release or a verified stable version. The original Cielo project is not modified. See [test plan](docs/TEST-PLAN.md), [technical notes](README-SHWM.md), [status](docs/STATUS.md) and [changelog](CHANGELOG.md).

- [Original Cielo documentation](docs/UPSTREAM-README.md)
- [Cielo MIT license](LICENSE) · [Weather Advisor MIT license](integration/LICENSE)
