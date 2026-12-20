# Cielo + SHWM

**Prywatna wersja eksperymentalna 0.1.16-shwm.2** integrująca Cielo Weather Card z SHWM Weather Advisor oraz dowolnymi lokalnymi czujnikami Home Assistant.

## Pobierz i zainstaluj

1. **[Pobierz kompletną paczkę instalacyjną ZIP](downloads/Cielo-SHWM-0.1.16-shwm.2-HA.zip)** – zawiera gotową kartę JS, flow Node-RED, pakiet HA oraz przykłady konfiguracji.
2. **[Instrukcja instalacji krok po kroku (PL)](INSTALL-PL.md)** – dokładnie co skopiować, gdzie umieścić oraz jak włączyć każdy tryb.
3. [Plan testów na HA](docs/TEST-PLAN.md) – sprawdź wszystkie scenariusze przed użyciem w systemie produkcyjnym.

Nie potrzebujesz Node.js, npm ani kompilacji, aby zainstalować gotową kartę.

| Tryb | Jak działa |
|---|---|
| Standardowy Cielo | Zwykła encja `weather.*`; Node-RED i MQTT nie są wymagane. |
| Hybrydowy SHWM | Użytkownik podaje dowolne lokalne encje w CONFIG w Node-RED; pozostałe wartości i prognozy pochodzą z Weather Advisora. |

W trybie hybrydowym jeden czujnik temperatury i kompletna stacja pogodowa to dwa warianty tej samej konfiguracji. Bez wpisanych czujników karta korzysta ze zwykłej encji Cielo. Niedostępny pomiar jest zastępowany dostępną prognozą SHWM; gdy nie ma poprawnej prognozy SHWM, karta wraca do standardowej encji pogodowej.

### Pliki bez ZIP

- [Karta JS](dist/cielo-shwm-weather-card.js) → `/config/www/cielo-shwm-weather-card.js`
- [Flow Node-RED](integration/node-red/shwm-weather-advisor.json) → menu Import w Node-RED
- [Pakiet HA](integration/home-assistant/packages/cielo_shwm_weather.yaml) → `/config/packages/cielo_shwm_weather.yaml`
- [Alternatywny szablon HA](integration/home-assistant/weather-template.yaml) → istniejący blok Template, **zamiast pakietu**
- [Przykład karty Cielo](integration/home-assistant/cielo-native.yaml) oraz [karty hybrydowej](integration/home-assistant/cielo-example.yaml)

### Status

Wersja do testów, nie wydanie produkcyjne. Karta i flow mają własne instrukcje; dotychczasowe testy automatyczne nie zastępują próby na działającym HA. Aktualny stan i historię zmian opisują [STATUS](docs/STATUS.md), [CHANGELOG](CHANGELOG.md) oraz [TEST-RESULTS](TEST-RESULTS.txt).

## Dokumentacja i autorstwo

- [English technical guide](README-SHWM.md)
- [Original upstream Cielo documentation](docs/UPSTREAM-README.md)
- [Upstream Cielo Weather Card — Fabio Scarparo](https://github.com/fabioscarparo/cielo-weather-card)
- [SHWM Weather Advisor](https://github.com/smarthomewithme/shwm-weather-advisor)
- [MIT license (Cielo)](LICENSE) · [MIT license (Weather Advisor)](integration/LICENSE)

To niezależna prywatna kopia do eksperymentów. Oryginalny bundle Cielo pozostaje w `dist/cielo-weather-card.js`, a karta SHWM używa odrębnej nazwy `custom:cielo-shwm-weather-card`. Nie zmieniono oryginalnego projektu Fabio i nie opublikowano wydania HACS ani GitHub Pages.
