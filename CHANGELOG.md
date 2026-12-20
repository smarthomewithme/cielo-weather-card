# Changelog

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
