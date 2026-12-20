# Status

- Candidate: 0.1.16-shwm.6.
- Distribution: public default branch, HACS custom Dashboard repository, original card type and one generated JavaScript file.
- Optional component: standalone SHWM Weather Advisor Node-RED JSON.
- MQTT transport: through the selected Home Assistant server's existing MQTT integration, with no separate Node-RED broker credentials.
- Local tests: 55 passed, including provider selection, unit conversion, stale measurements, zero values, forecast separation, MQTT service batching/retry, automatic startup/config changes, and native subscription recovery.
- Live test: owner confirmed MQTT entity creation, manual refresh, and SHWM card rendering without a native weather entity. The new optional fallback field and source-specific editor behavior await live verification. Node-RED is unchanged in this candidate.
- No separate GitHub Release or Pages deployment. The upstream project and license are preserved.
