# Status

- Candidate: 0.1.16-shwm.5.
- Distribution: public default branch, HACS custom Dashboard repository, original card type and one generated JavaScript file.
- Optional component: standalone SHWM Weather Advisor Node-RED JSON.
- MQTT transport: through the selected Home Assistant server's existing MQTT integration, with no separate Node-RED broker credentials.
- Local tests: 51 passed, including provider selection, unit conversion, stale measurements, zero values, forecast separation, MQTT service batching/retry, automatic startup/config changes, and native subscription recovery.
- Live test: owner confirmed the previous version creates MQTT entities and works after manual refresh. Automatic startup and editor changes await live verification on the isolated test system.
- No separate GitHub Release or Pages deployment. The upstream project and license are preserved.
