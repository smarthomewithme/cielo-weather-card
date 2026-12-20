// Defer custom element registration until Home Assistant initializes its element
// registry; registering too early can trigger "Custom element doesn't exist" errors.

const defineCielo = () => {
  const registry = window.customElements;
  if (!registry.get(CARD_TYPE)) registry.define(CARD_TYPE, CieloWeatherCard);
  if (!registry.get(EDITOR_TYPE)) registry.define(EDITOR_TYPE, CieloWeatherCardEditor);
  // Compatibility with earlier private previews; a distinct subclass avoids duplicate registration.
  if (!registry.get("cielo-shwm-weather-card")) registry.define("cielo-shwm-weather-card", class extends CieloWeatherCard {});
};

if (window.customElements.get("home-assistant") || window.customElements.get("hc-main")) {
  defineCielo();
} else {
  Promise.race([
    window.customElements.whenDefined("home-assistant"),
    window.customElements.whenDefined("hc-main"),
    new Promise((resolve) => setTimeout(resolve, 30000)),
  ]).then(defineCielo);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === CARD_TYPE)) {
  window.customCards.push({
    type: CARD_TYPE,
    name: "Cielo Weather Card (SHWM)",
    description: "A living sky for any weather entity, with astronomical sun and moon tracking, volumetric clouds, precipitation, and an interactive forecast.",
    preview: true,
    documentationURL: "https://github.com/smarthomewithme/cielo-weather-card",
  });
}

console.info(`%c CIELO-SHWM-WEATHER-CARD %c ${VERSION} `, "color: #fff; background: #3a72c3; font-weight: 500", "");
