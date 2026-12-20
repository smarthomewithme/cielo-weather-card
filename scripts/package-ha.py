#!/usr/bin/env python3
"""Build a reproducible installation ZIP from the canonical repository files."""
from pathlib import Path
import hashlib
import io
import json
import zipfile

ROOT = Path(__file__).resolve().parents[1]
VERSION = json.loads((ROOT / "package.json").read_text())["version"]
NAME = f"Cielo-SHWM-{VERSION}-HA.zip"
FILES = {
    "START-TUTAJ.md": "INSTALL-PL.md",
    "01-KARTA/www/cielo-shwm-weather-card.js": "dist/cielo-shwm-weather-card.js",
    "02-NODE-RED/shwm-weather-advisor.json": "integration/node-red/shwm-weather-advisor.json",
    "03-HOME-ASSISTANT/packages/cielo_shwm_weather.yaml": "integration/home-assistant/packages/cielo_shwm_weather.yaml",
    "03-HOME-ASSISTANT/alternatywnie/weather-template.yaml": "integration/home-assistant/weather-template.yaml",
    "04-DASHBOARD/cielo-native.yaml": "integration/home-assistant/cielo-native.yaml",
    "04-DASHBOARD/cielo-hybrid.yaml": "integration/home-assistant/cielo-example.yaml",
    "05-TESTY/TEST-PLAN.md": "docs/TEST-PLAN.md",
    "LICENSE-CIELO.txt": "LICENSE",
    "LICENSE-SHWM.txt": "integration/LICENSE",
}

def make_zip():
    content = {name: (ROOT / source).read_bytes() for name, source in FILES.items()}
    content["SHA256SUMS.txt"] = "".join(
        f"{hashlib.sha256(data).hexdigest()}  {name}\n" for name, data in content.items()
    ).encode()
    output = io.BytesIO()
    with zipfile.ZipFile(output, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
        for name, data in content.items():
            entry = zipfile.ZipInfo(name, date_time=(2026, 12, 20, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    return output.getvalue()

def write_ha_package():
    source = ROOT / "integration/home-assistant/weather-template.yaml"
    target = ROOT / "integration/home-assistant/packages/cielo_shwm_weather.yaml"
    header = "# HA package: load using homeassistant.packages: !include_dir_named packages.\n# Alternative to weather-template.yaml. Install exactly one of these two files.\ntemplate:\n"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(header + "".join("  " + line + "\n" if line else "\n" for line in source.read_text().splitlines()))


def main():
    write_ha_package()
    directory = ROOT / "downloads"
    directory.mkdir(exist_ok=True)
    target = directory / NAME
    data = make_zip()
    target.write_bytes(data)
    digest = hashlib.sha256(data).hexdigest()
    target.with_suffix(".zip.sha256").write_text(f"{digest}  {NAME}\n")
    print(f"{target.relative_to(ROOT)}: {len(data)} bytes, SHA-256 {digest}")

if __name__ == "__main__":
    main()
