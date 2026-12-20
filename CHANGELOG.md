# Changelog

## 0.1.16-shwm.6 — SHWM without a native weather entity

- Make the native weather entity optional in Auto mode and required only in Cielo-only mode.
- Hide the SHWM sensor selector in Cielo-only mode and rebuild the editor schema when source mode changes.
- Explain missing sources and optional fallback directly in the editor and card.
- Preserve the Node-RED flow unchanged.

## 0.1.16-shwm.5 — automatic startup

- Force forecast refresh on deployment and when sensor/configuration fields change.
- Retry initial failures every minute for the first four attempts, then use the normal fifteen-minute failure backoff.
- Reject stale responses from previous runs and invalidate cache on provider changes.
- Remove deprecated MQTT Discovery `object_id` option; preserve `default_entity_id` and unique IDs.
- Clarify card editor source selection and native/fallback entity field.

## 0.1.16-shwm.4 — public test candidate

- Publish the repository for standard HACS custom-dashboard installation from the default branch.
- Reuse the selected Home Assistant server’s MQTT integration via `mqtt.publish` instead of a separate broker connection.
- Enable forecast publication by default; remove MQTT host and broker configuration from Node-RED.
- Serialize MQTT discovery and forecast calls, report HA service failures, and retry with the latest forecast.
- Preserve the HA refresh button through its default entity state and the Node-RED manual refresh.
- Update English documentation and add transport regression tests.

## 0.1.16-shwm.3 — private test candidate

- Restored the original Cielo card type and HACS-compatible single-bundle distribution.
- Read optional SHWM forecasts and local HA measurements directly, removing the template weather entity and YAML installation requirement.
- Automatically use native Cielo when there are no configured observations or the SHWM forecast is unavailable or expired.
- Preserve future forecast rows when showing local measurements. Convert supported units and validate freshness, including valid zero values.
- Retain the prior private card type as a compatibility alias.
- Keep the optional Node-RED flow as a standalone download. Remove obsolete ZIP, package and template installation files.
- Provide English installation, configuration and testing documentation.
- Keep the repository private; HACS installation remains blocked by repository visibility.

## 0.1.16-shwm.2 / .1

Earlier private experiments used a separate card type and an additional Home Assistant template. Superseded by this version; retained in Git history.

## 0.1.16

Original Cielo Weather Card by Fabio Scarparo.
