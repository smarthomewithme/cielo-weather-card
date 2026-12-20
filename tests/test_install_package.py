"""Verify distributable matches canonical files and HA package equals template."""
import hashlib
import importlib.util
import json
from pathlib import Path
import zipfile
import yaml

root = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("package_ha", root / "scripts/package-ha.py")
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
archive = root / "downloads" / module.NAME
assert archive.exists(), "Installation ZIP missing"
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    assert set(z.namelist()) == set(module.FILES) | {"SHA256SUMS.txt"}
    for packed, original in module.FILES.items():
        assert z.read(packed) == (root / original).read_bytes(), packed
    for line in z.read("SHA256SUMS.txt").decode().splitlines():
        digest, name = line.split("  ", 1)
        assert hashlib.sha256(z.read(name)).hexdigest() == digest, name
    ha = yaml.safe_load(z.read("03-HOME-ASSISTANT/packages/cielo_shwm_weather.yaml"))
    old = yaml.safe_load(z.read("03-HOME-ASSISTANT/alternatywnie/weather-template.yaml"))
    assert ha == {"template": old}
    cfg = ha["template"][0]["weather"][0]
    assert cfg["unique_id"] == "cielo_shwm_weather"
    native = yaml.safe_load(z.read("04-DASHBOARD/cielo-native.yaml"))
    hybrid = yaml.safe_load(z.read("04-DASHBOARD/cielo-hybrid.yaml"))
    assert native["type"] == hybrid["type"] == "custom:cielo-shwm-weather-card"
    assert "shwm_weather_entity" not in native
    assert hybrid["shwm_weather_entity"] == "weather.cielo_shwm_weather"
    assert hybrid["shwm_forecast_sensor"] == "sensor.shwm_weather_forecast"
    assert hybrid["entity"] == native["entity"]
    flow = json.loads(z.read("02-NODE-RED/shwm-weather-advisor.json"))
    config = next(node for node in flow if node.get("name") == "SHWM Weather — CONFIG")
    subflow = next(node for node in flow if node.get("id") == config["type"].split(":")[1])
    env = {item["name"]: item for item in subflow["env"]}
    assert env["MQTT_ENABLED"]["value"] == "false" # Safe until owner configures test broker.
    assert all(not env[k]["value"] for k in env if k.startswith("OUTDOOR_"))
    assert module.VERSION.encode() in z.read("01-KARTA/www/cielo-shwm-weather-card.js")
assert archive.with_suffix(".zip.sha256").read_text().split()[0] == hashlib.sha256(archive.read_bytes()).hexdigest()
assert module.VERSION in (root / "README.md").read_text()
assert module.VERSION in (root / "INSTALL-PL.md").read_text()
print("Installation ZIP verified: exact build, all 10 required files plus checksums, both YAML options equivalent, both dashboard examples valid, optional Node-RED sensor config, version and digest")
