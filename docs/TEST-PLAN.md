# Home Assistant test plan

Use the test HA system and an isolated MQTT instance or namespace. Do not overwrite the production Weather Advisor configuration.

1. Add the public repository as a HACS custom Dashboard repository and download the card. Ensure the original and modified bundles are not loaded together. Add the usual Cielo card with a real weather entity.
2. With no flow or no configured sensors, compare the card to native Cielo and check its native hourly and daily forecast.
3. Import the optional flow, select your test HA server (with an existing MQTT integration), enter only the temperature sensor, deploy and wait for automatic refresh. Confirm the MQTT forecast sensor is ready, the local temperature is displayed and the forecast is from SHWM.
4. Add the station's humidity, wind speed, bearing, gust, UV, rain total and illuminance sensors. Confirm current readings agree with HA; leave unprovided sensors blank. Rain total and light should not appear as future predictions.
5. Make one local sensor unavailable (or wait past the configured freshness limit). Verify only that measurement falls back to the SHWM model where available.
6. Stop the forecast flow and wait until the MQTT state becomes unavailable or the forecast validity expires. Confirm native Cielo resumes. Restore the flow and confirm automatic hybrid recovery.
7. Select Cielo only in the visual editor. Confirm it remains native regardless of MQTT state.
8. Compare °C / °F and supported wind units where available. Inspect browser and Node-RED logs for errors.
9. Verify both the HA refresh button and Node-RED Refresh now work. Temporarily disconnect the test MQTT integration and verify the transport reports errors, retries without flooding, and recovers after reconnect. Confirm the forecast sensor is actually ready (a service acknowledgement alone is not delivery proof).

Verify deployment with existing cached data, startup with HA temporarily unavailable, and adding a sensor followed by Deploy without pressing Refresh now. Confirm the forecast entity attributes contain the new sensor IDs.

With SHWM ready and no native weather entity, verify Auto mode saves and renders with the optional fallback blank. Switch to Cielo only: the SHWM selector should disappear and the card should explain the missing weather entity. Add a regular weather integration and confirm native mode works.

Record actual observations and failures. Automated unit tests do not substitute for the live HA, HACS and radio-station checks.
