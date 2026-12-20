// Visual configuration editor backed by Home Assistant's ha-form schema renderer.

async function loadHaForm() {
  if (customElements.get("ha-form")) return;
  try {
    const helpers = await window.loadCardHelpers?.();
    const card = await helpers?.createCardElement({ type: "entities", entities: [] });
    await card?.constructor?.getConfigElement?.();
  } catch (err) {
    /* Fall back to YAML editing if ha-form cannot be loaded. */
  }
}

function editorSchema(hass, config) {
  const kiosk = config?.layout === "kiosk";
  const nativeOnly = config?.shwm_mode === "native";
  const showClock = config?.show_clock !== undefined ? Boolean(config.show_clock) : kiosk;
  const opt = (prefix, values) => values.map((value) => ({ value, label: t(hass, `${prefix}_${value}`) }));
  return [
    { name: "shwm_mode", selector: { select: { mode: "dropdown", options: [{ value: "auto", label: "Auto (SHWM + HA weather fallback)" }, { value: "native", label: "Cielo only (HA weather entity)" }] } } },
    ...(!nativeOnly ? [{ name: "shwm_forecast_sensor", selector: { entity: { filter: { domain: "sensor" } } } }] : []),
    { name: "entity", required: nativeOnly, selector: { entity: { filter: { domain: "weather" } } } },
    {
      type: "grid",
      name: "",
      schema: [
        { name: "name", selector: { text: {} } },
        { name: "layout", selector: { select: { mode: "dropdown", options: opt("layout", ["card", "kiosk"]) } } },
      ],
    },
    {
      name: "content",
      type: "expandable",
      flatten: true,
      title: t(hass, "section_content"),
      schema: [
        {
          type: "grid",
          name: "",
          schema: [
            { name: "show_metrics", selector: { boolean: {} } },
            { name: "show_hourly", selector: { boolean: {} } },
            { name: "show_daily", selector: { boolean: {} } },
            { name: "show_clock", selector: { boolean: {} } },
          ],
        },
        ...(showClock
          ? [
              {
                type: "grid",
                name: "",
                schema: [
                  { name: "clock_style", selector: { select: { mode: "dropdown", options: opt("clock_style", CLOCK_STYLES) } } },
                  { name: "clock_size", selector: { select: { mode: "dropdown", options: opt("clock_size", CLOCK_SIZES) } } },
                ],
              },
              ...(kiosk ? [] : [{ name: "swap_clock", selector: { boolean: {} } }]),
            ]
          : []),
        ...(kiosk
          ? [{ name: "weather_position", selector: { select: { mode: "dropdown", options: opt("weather_position", WEATHER_POSITIONS) } } }]
          : []),
        {
          name: "metrics",
          selector: {
            select: {
              multiple: true,
              reorder: true,
              mode: "list",
              options: METRIC_KEYS.map((value) => ({ value, label: t(hass, value) })),
            },
          },
        },
        {
          type: "grid",
          name: "",
          schema: [
            { name: "hours_to_show", selector: { number: { min: 6, max: 72, step: 1, mode: "box" } } },
            { name: "forecast_days", selector: { number: { min: 1, max: 14, step: 1, mode: "box" } } },
            { name: "decimals", selector: { number: { min: 0, max: 2, step: 1, mode: "box" } } },
          ],
        },
      ],
    },
    {
      name: "sky",
      type: "expandable",
      flatten: true,
      title: t(hass, "section_sky"),
      schema: [
        {
          type: "grid",
          name: "",
          schema: [
            { name: "scenery", selector: { select: { mode: "dropdown", options: opt("scenery", ["mountains", "hills", "none"]) } } },
            { name: "quality", selector: { select: { mode: "dropdown", options: opt("quality", ["auto", "low", "medium", "high", "cinema"]) } } },
          ],
        },
        ...(kiosk ? [] : [{ name: "sky_height", selector: { number: { min: 140, max: 420, step: 10, mode: "slider", unit_of_measurement: "px" } } }]),
        {
          type: "grid",
          name: "",
          schema: [
            { name: "animations", selector: { boolean: {} } },
            { name: "parallax", selector: { boolean: {} } },
            { name: "veil", selector: { boolean: {} } },
            { name: "metrics_blur", selector: { boolean: {} } },
          ],
        },
      ],
    },
  ];
}

class CieloWeatherCardEditor extends HTMLElement {
  setConfig(config) {
    this._config = config;
    this._render();
  }

  set hass(hass) {
    const langChanged = this._hass?.language !== hass?.language;
    this._hass = hass;
    if (langChanged) this._schema = null;
    this._render();
  }

  connectedCallback() {
    loadHaForm()
      .then(() => customElements.whenDefined("ha-form"))
      .then(() => this._render());
  }

  _render() {
    if (!this._hass || !this._config || !customElements.get("ha-form")) return;
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.addEventListener("value-changed", (ev) => {
        const config = { ...ev.detail.value };
        // Keep a custom SHWM sensor when its field is hidden in native mode.
        if (config.shwm_mode === "native" && !("shwm_forecast_sensor" in config) && this._config.shwm_forecast_sensor) config.shwm_forecast_sensor = this._config.shwm_forecast_sensor;
        const prevLayout = this._config.layout || DEFAULTS.layout;
        const nextLayout = config.layout || DEFAULTS.layout;
        // Preserve layout-specific show_clock default when switching layout without an explicit override.
        if (prevLayout !== nextLayout && this._config.show_clock === undefined) delete config.show_clock;
        for (const [key, value] of Object.entries(DEFAULTS)) {
          if (JSON.stringify(config[key]) === JSON.stringify(value)) delete config[key];
        }
        if (config.show_clock === (nextLayout === "kiosk")) delete config.show_clock;
        for (const key of Object.keys(config)) if (config[key] === "" || config[key] === undefined) delete config[key];
        this._config = config;
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
      });
      this.appendChild(this._form);
    }
    // Rebuild the ha-form schema whenever the active language, layout, clock visibility, or source mode changes.
    const kiosk = this._config.layout === "kiosk";
    const showClock = this._config.show_clock !== undefined ? Boolean(this._config.show_clock) : kiosk;
    const key = `${langOf(this._hass)}|${kiosk}|${showClock}|${this._config.shwm_mode === "native"}`;
    if (this._schemaKey !== key) {
      this._schema = editorSchema(this._hass, this._config);
      this._schemaKey = key;
    }
    this._form.hass = this._hass;
    this._form.data = { ...DEFAULTS, show_clock: kiosk, ...this._config };
    this._form.schema = this._schema;
    this._form.computeLabel = (s) => {
      if (s.name === "shwm_mode") return "Weather source";
      if (s.name === "shwm_forecast_sensor") return "SHWM forecast sensor (optional)";
      if (s.name === "entity") return this._config.shwm_mode === "native" ? t(this._hass, "editor_entity", null) : "Weather entity (optional fallback)";
      return t(this._hass, `editor_${s.name}`, null) ?? s.name;
    };
    this._form.computeHelper = (s) => {
      if (s.name === "shwm_forecast_sensor") return "Auto-detected: sensor.shwm_weather_forecast. Select only to override.";
      if (s.name === "entity") {
        const hasWeather = Object.keys(this._hass.states || {}).some(id => id.startsWith("weather."));
        if (this._config.shwm_mode === "native") return hasWeather ? "Select a Home Assistant weather entity." : "No weather entities found. Add a weather integration or choose Auto to use SHWM.";
        return hasWeather ? "Optional: select a weather entity to use if SHWM is unavailable." : "No weather entities found. Leave blank to use SHWM alone.";
      }
      return t(this._hass, `helper_${s.name}`, null);
    };
  }
}
