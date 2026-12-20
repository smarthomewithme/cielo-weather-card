# Instalacja Cielo + SHWM 0.1.16-shwm.2 na testowym Home Assistant

Na początek pobierz **[Cielo-SHWM-0.1.16-shwm.2-HA.zip](https://github.com/smarthomewithme/cielo-weather-card/blob/main/downloads/Cielo-SHWM-0.1.16-shwm.2-HA.zip)** (prywatne repozytorium – zaloguj się na GitHubie i użyj Download raw file). Rozpakuj ZIP na komputerze.

Jeśli instalujesz z ZIP, nie pobieraj dodatkowo tych samych plików z repozytorium. Nie wgrywaj całego ZIP do HA; wykonaj kroki poniżej. Node-RED i MQTT są potrzebne **tylko** do trybu hybrydowego. Nie trzeba instalować HACS ani kompilować JS.

## 1. Karta – wspólna dla obu trybów

| Plik w ZIP | Co z nim zrobić |
|---|---|
| `01-KARTA/www/cielo-shwm-weather-card.js` | Skopiuj do katalogu `/config/www/` na TESTOWYM HA. |
| `04-DASHBOARD/cielo-native.yaml` | Przykładowy YAML standardowej karty. |
| `04-DASHBOARD/cielo-hybrid.yaml` | Przykładowy YAML karty hybrydowej. |

W `/config/www/` powinien powstać plik `cielo-shwm-weather-card.js`. Jeżeli katalog `www` dopiero utworzyłeś, zweryfikuj konfigurację i uruchom HA ponownie raz, aby zasób był dostępny. Kopiowanie możesz wykonać przez Samba, File Editor albo Studio Code Server. Nie wgrywaj JSON, logów ani sekretów do www – pliki z tego katalogu mogą być pobierane bez uwierzytelnienia przez osoby mające dostęp do adresu HA. Testowy HA nie powinien być udostępniony publicznie z prywatną kartą.

W Home Assistant:
1. Przejdź do **Ustawienia → Panele (Dashboards) → menu ⋮ → Zasoby (Resources)**. Jeśli opcji nie widać, włącz tryb zaawansowany w profilu użytkownika.
2. Dodaj zasób URL `/local/cielo-shwm-weather-card.js?v=0.1.16-shwm.2`, typ **JavaScript module**. Jeśli taki zasób już istnieje, zmień jego URL zamiast dodawać drugi; nie usuwaj oryginalnego zasobu Cielo.
3. Odśwież przeglądarkę (Ctrl+F5).
4. Na testowym dashboardzie wybierz Edytuj → Dodaj kartę → Ręcznie i wklej:

```yaml
type: custom:cielo-shwm-weather-card
entity: weather.home
decimals: 1
```

**Podmień `weather.home` na istniejącą, normalną encję pogody testowego HA** (Narzędzia deweloperskie → Stany, filtr `weather.`). Jeśli nie masz żadnej, najpierw skonfiguruj zwykłą integrację pogodową HA. Nie wpisuj encji hybrid jako podstawowej: ta pierwsza encja ma być niezależnym źródłem awaryjnym.

Na tym etapie powinna działać karta Cielo tak jak w oryginale. Jeśli tego właśnie chcesz, kończysz instalację tutaj.

W instalacji z dashboardami w trybie zasobów YAML zamiast dodawać w UI dopisz URL jako zasób `type: module` w istniejącej sekcji `lovelace.resources` (nie twórz drugiej sekcji). Szczegóły: [HA – zasoby](https://contributors.home-assistant.io/frontend/custom-ui/resources/).

## 2. Node-RED – tylko tryb hybrydowy

Wymagania: działające Node-RED, integracja MQTT w testowym HA, własny broker testowy, dostęp do internetu (Open-Meteo) i węzły `node-red-contrib-home-assistant-websocket` (projekt Advisor używa 0.80.3).

**Używaj brokera odizolowanego od produkcji.** Flow używa tych samych tematów MQTT / discovery co SHWM Weather Advisor. Nie uruchamiaj dwóch instancji Advisora na tym samym brokerze. Przed aktualizacją zrób pełny eksport istniejących flow (Menu → Export → All flows). Gdy Advisor jest już na testowym HA, zachowaj ustawienia i zastąp go tym flow, nie importuj drugiej aktywnej kopii. Nie kasuj innych flow.

1. W Node-RED wybierz menu → **Import** → przesłanie pliku. Wskaż `02-NODE-RED/shwm-weather-advisor.json`, importuj jako osobną zakładkę, jeśli jest to pierwsza instalacja.
2. Otwórz node **SHWM Weather — CONFIG** (dwuklik).
3. Z pola **Home Assistant** wybierz połączenie do testowego HA.
4. Włącz **MQTT / encje HA**. W polu **Broker MQTT** wybierz działające połączenie testowe, a nie fabryczną atrapę „MQTT disabled (no connection)”. Jeśli tworzysz nowe połączenie, ustaw faktyczny adres brokera, port i uwierzytelnianie.
5. Ustaw **Region ICON** = auto. **Dodatkowa prognoza** może pozostać pusta; jest opcjonalnym porównaniem HA, nie obowiązkowym trzecim niezależnym modelem.
6. Wpisz identyfikatory swoich czujników. Wszystkie pola są opcjonalne. **Maks. wiek pomiaru (min)** domyślnie 30; dla stacji nadającej co około 30 sekund możesz ustawić 5 minut na czas testu.
7. Done → Deploy → naciśnij **Refresh now**. Pierwsze pobranie danych zależy od połączenia i może potrwać. Sprawdź debug `Weather data / diagnostics`.

### Czujniki w CONFIG

| Pole (węzeł CONFIG) | Przykładowa encja — zastąp faktyczną | Jednostki |
|---|---|---|
| Czujnik temperatury | sensor.outdoor_temperature | °C, °F, K |
| Czujnik wilgotności | sensor.outdoor_humidity | % |
| Czujnik ciśnienia | sensor.outdoor_pressure | hPa, mbar, Pa, kPa, bar, mmHg, inHg |
| Prędkość wiatru | sensor.station_wind_speed | km/h, m/s, mph, kn, ft/s |
| Kierunek wiatru | sensor.station_wind_direction | °, deg |
| Porywy wiatru | sensor.station_wind_gust | km/h, m/s, mph, kn, ft/s |
| Indeks UV | sensor.station_uv_index | brak jednostki, UVI, index |
| Suma opadu | sensor.station_rain_total | mm, in |
| Natężenie światła | sensor.station_illuminance | lx, klx |
| Aktualna pogoda | weather.local_station | standardowy stan weather (opcjonalne) |

Identyfikatory w tabeli są **wyłącznie przykładami** – użyj rzeczywistych encji z testowego HA. Dla samej temperatury wpisz tylko pierwsze pole. Dla stacji wpisz dowolne dostępne pomiary. Puste pole = prognoza SHWM dla danej wielkości, jeśli dostępna. Suma deszczu i luksomierz są oddzielnymi wartościami obserwowanymi, nie prognozami.

Po deploy w HA sprawdź **Narzędzia deweloperskie → Stany**:
- `sensor.shwm_weather_forecast` powinien mieć stan `ready`.
- W jego atrybutach powinny być `local_sensors` (wpisane identyfikatory), `valid_until`, `weather_hourly`, `weather_daily`.

Jeśli nie widzisz encji, sprawdź połączenie MQTT, uprawnienia, discovery, HA API w Node-RED oraz debug wyjścia. Jeżeli HA nadał tej encji inną nazwę, użyj faktycznego ID w szablonie i konfiguracji karty (domyślnie oba wskazują `sensor.shwm_weather_forecast`).

## 3. Pakiet YAML – tylko tryb hybrydowy

**Wybierz A albo B; nie obie.** Oba pliki definiują tę samą encję o unikalnym ID `cielo_shwm_weather`.

### Wariant A – gotowy package (zalecany na nowej instalacji)

1. Skopiuj z ZIP `03-HOME-ASSISTANT/packages/cielo_shwm_weather.yaml` do `/config/packages/cielo_shwm_weather.yaml`.
2. Gdy w `configuration.yaml` nie masz włączonych pakietów, dodaj:

```yaml
homeassistant:
  packages: !include_dir_named packages
```

Jeżeli `homeassistant:` już istnieje, dopisz pod nim tylko linię `packages: !include_dir_named packages` (z odpowiednim wcięciem). Jeśli masz już pakiety włączone przez `!include_dir_named`, niczego w konfiguracji głównej nie zmieniaj; użyj właściwego katalogu. Gdy używasz innego formatu pakietów, wybierz B lub dostosuj strukturę zgodnie z [dokumentacją HA](https://www.home-assistant.io/docs/configuration/packages/).

### Wariant B – istniejące template.yaml

Plik `03-HOME-ASSISTANT/alternatywnie/weather-template.yaml` jest elementem listy, **nie całym configuration.yaml**. Dopisz jego zawartość na końcu istniejącej listy pod kluczem `template:` z odpowiednim wcięciem albo na końcu pliku `templates.yaml`, jeśli konfiguracja używa `template: !include templates.yaml`. Nie zastępuj dotychczasowych szablonów i nie twórz drugiego klucza `template:`.

Po A lub B: **Narzędzia deweloperskie → YAML → Sprawdź konfigurację**; popraw ewentualne błędy przed restartem. Następnie zrestartuj testowy HA (jednorazowo po dodaniu konfiguracji). Nie restartuj produkcyjnego HA.

Sprawdź, czy powstała encja `weather.cielo_shwm_weather` i czy ma poprawne atrybuty. Jeśli HA przypisał ID z sufiksem, w kroku 4 użyj faktycznej nazwy. Encja może być unavailable do chwili otrzymania świeżej prognozy z NR.

## 4. Włącz kartę hybrydową

Wróć do YAML karty na dashboardzie i użyj `04-DASHBOARD/cielo-hybrid.yaml`:

```yaml
type: custom:cielo-shwm-weather-card
entity: weather.home
shwm_weather_entity: weather.cielo_shwm_weather
shwm_forecast_sensor: sensor.shwm_weather_forecast
decimals: 1
```

Zastąp `weather.home` tą samą zwykłą encją z kroku 1. Pozostałe dwie encje są prawidłowe, jeśli HA nadał im domyślne identyfikatory. Możesz także wybrać te encje w edytorze graficznym Cielo SHWM. Czujniki temperatury, wiatru itd. wpisujesz **tylko w Node-RED**, a nie w YAML karty.

## 5. Sprawdź działanie

| Test | Oczekiwany wynik |
|---|---|
| Wszystkie pola lokalnych encji puste | Karta korzysta ze zwykłego `weather.*`. |
| Wpisany tylko czujnik temperatury | Aktualna temperatura jest z czujnika, pozostałe dane aktualne oraz prognoza z SHWM. |
| Wpisanych więcej czujników | Karta korzysta z dostępnych, poprawnych lokalnych pomiarów. |
| Czujnik niedostępny lub za stary | Tylko ten parametr przechodzi na model, jeśli model ma tę wartość; nie pokazujemy fałszywego zera. |
| Brak świeżej prognozy SHWM | Karta automatycznie wraca do podstawowej encji pogodowej. |
| Prognoza odzyskana | Przy skonfigurowanych czujnikach karta wraca do SHWM. |

W prognozie godzinowej/dziennej sięgasz po przyszłe dane modeli, nie bieżące pomiary stacji. Napis SHWM w widoku bieżącym wskazuje aktywne źródło hybrydowe. Szablon aktualizuje bieżące wartości co minutę, więc zaczekaj na następny cykl. Szczegółowa lista testów: [docs/TEST-PLAN.md](https://github.com/smarthomewithme/cielo-weather-card/blob/main/docs/TEST-PLAN.md).

## Przywrócenie / problemy

- **Custom element doesn't exist**: sprawdź dokładną nazwę `custom:cielo-shwm-weather-card`, plik w www, zasób modułu i pamięć podręczną.
- **Nie ma prognozy SHWM**: sprawdź stan i atrybuty sensora forecast, log NR oraz czy testowy broker nie jest odłączony. Karta nadal może działać standardowo.
- **Nie ma lokalnego odczytu**: sprawdź pisownię ID, stan, jednostkę, wiek raportu oraz poprawność danych w atrybutach `local_sensors`.
- **Powrót do zwykłego Cielo**: usuń z testowej karty dwie opcje SHWM lub wróć do starej karty `custom:cielo-weather-card`. Aby wyłączyć całe rozszerzenie, usuń testową kartę i nowy zasób, usuń dodany blok/pakiet YAML po sprawdzeniu zależności, przywróć poprzedni flow z eksportu, a HA zrestartuj po walidacji. Nie usuwaj innych zasobów ani historii.

**Stan wydania:** eksperyment do testowego HA; lokalny build i testy automatyczne wykonane, nie zweryfikowano instalacji na rzeczywistym testowym HA. Oryginalny Cielo, firmware ESP i produkcyjny HA pozostają nietknięte.
