/*!
 * Cielo Weather Card __VERSION__
 * A living sky for Home Assistant weather entities.
 * Generated from src/ via build.mjs. Edit the source modules rather than this bundle.
 */
const VERSION = "__VERSION__";
const CARD_TYPE = "cielo-weather-card";
const EDITOR_TYPE = "cielo-weather-card-editor";

const CLOCK_SIZES = ["small", "medium", "large", "xlarge"];
const CLOCK_STYLES = ["minimal", "stack", "flip", "analog"];
const WEATHER_POSITIONS = ["bottom", "top"];

// show_clock is intentionally omitted from DEFAULTS because its default depends on layout
// (true in kiosk wall panels, false in standard dashboard cards).
const DEFAULTS = {
  shwm_mode: "auto",
  show_metrics: true,
  show_hourly: true,
  show_daily: true,
  metrics: ["wind", "humidity", "precipitation", "uv_index", "pressure"],
  hours_to_show: 24,
  forecast_days: 7,
  sky_height: 220,
  scenery: "mountains",
  quality: "auto",
  animations: true,
  parallax: true,
  veil: false,
  metrics_blur: false,
  decimals: 0,
  layout: "card",
  clock_style: "minimal",
  clock_size: "medium",
  swap_clock: false,
  weather_position: "bottom",
};

const METRIC_KEYS = [
  "feels_like",
  "wind",
  "wind_gust",
  "humidity",
  "precipitation",
  "uv_index",
  "pressure",
  "visibility",
  "dew_point",
  "cloud_coverage",
  "sunrise",
  "sunset",
];
