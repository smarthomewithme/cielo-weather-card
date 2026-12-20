# SHWM provider — technical notes

The original `custom:cielo-weather-card` card supports both its native `weather.*` provider and an optional direct SHWM MQTT provider. There is one distribution file, `dist/cielo-weather-card.js`, and one optional Node-RED import.

## Optional card configuration

```yaml
type: custom:cielo-weather-card
entity: weather.home
shwm_mode: auto
shwm_forecast_sensor: sensor.shwm_weather_forecast
```

Both SHWM options are optional and have the defaults shown. Set `shwm_mode: native` to disable the SHWM provider; this requires an existing HA weather entity. In Auto mode, `entity` is optional. When it is omitted and SHWM is unavailable, the card explains that there is no fallback instead of inventing weather data.

The card activates the SHWM provider when the forecast sensor is ready, `valid_until` is in the future, at least one valid local entity ID is configured, and the forecast contains a numeric temperature for the current UTC hour. It reads `weather_hourly`, `weather_daily` and `local_sensors` from the MQTT sensor attributes and resolves those IDs directly against HA states.

Current observations must be numeric, plausible, have recognized units and have a fresh `last_reported` or `last_updated` timestamp. The default freshness limit is 30 minutes and is configurable in Node-RED. The card converts recognized units to the configured native weather entity's units (or HA unit system). Unsupported, stale and unavailable values do not override the forecast. Missing model values remain missing. Local precipitation totals and illuminance are only displayed as observations.

Native WebSocket forecast subscriptions are suspended in SHWM mode, restored on fallback, and protected against late callbacks from a previous subscription. No synthetic weather entity is created.

The flow uses AIFS and ICON temperature consensus and Open-Meteo Best Match for supported additional conditions. A valid single-family result can be used if the other family fails. The original Weather Advisor TTS output remains optional. No heating control is included. The flow needs internet access to Open-Meteo.

## Home Assistant MQTT transport

The flow sends its discovery configuration, forecast attributes, states, and availability through Home Assistant's existing MQTT integration using the websocket `call_service` command for `mqtt.publish`. It does not create its own broker connection. Messages are sent serially, and the newest pending forecast takes priority. HA service errors or timeouts cause a throttled retry. A successful service acknowledgement does not independently prove broker delivery; inspect the actual forecast sensor to verify it. MQTT discovery topics and unique IDs remain unchanged.

The optional HA refresh button is observed via HA state changes (default entity `button.shwm_weather_refresh`); the Node-RED inject button also works. Direct MQTT refresh-topic subscriptions were removed along with the independent MQTT broker connection.

## Automatic startup and configuration changes

The subflow starts its first forecast request on deployment (four-second startup inject). Its initialization marks the first periodic tick as a mandatory refresh, even if a cached forecast is still valid. A configuration fingerprint also detects sensor and provider changes. The first four startup attempts are one minute apart; after that, failed requests back off to fifteen minutes. Successful startup restores the six-hour schedule. Late replies from earlier runs are ignored, and changing the HA server, weather model region or optional weather source invalidates the old forecast cache. The manual refresh button remains available.

## Development

```sh
npm run build
npm test
node --check dist/cielo-weather-card.js
```

The generated bundle is committed for installation without compilation. The repository name, HACS filename and card type match the upstream distribution contract. CI is manually triggered; no publication is automatic.

Earlier private previews used a separate card name and an HA template. The compatibility alias remains for old dashboards, but the previous template and install package are obsolete and are not needed for this version.
