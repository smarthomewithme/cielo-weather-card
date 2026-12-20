# Status

- Candidate: 0.1.16-shwm.4.
- Distribution: public default branch, HACS custom Dashboard repository, original card type and one generated JavaScript file.
- Optional component: standalone SHWM Weather Advisor Node-RED JSON.
- MQTT transport: through the selected Home Assistant server's existing MQTT integration, with no separate Node-RED broker credentials.
- Local tests: 43 passed, including provider selection, unit conversion, stale measurements, zero values, forecast separation, MQTT service batching/retry, and native subscription recovery.
- Real Home Assistant / HACS / Node-RED end-to-end testing: pending on the owner's isolated test system.
- No separate GitHub Release or Pages deployment. The upstream project and license are preserved.
