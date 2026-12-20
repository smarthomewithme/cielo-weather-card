# Plan odbioru Cielo + SHWM – testowy Home Assistant

Po instalacji wyłącznie na testowym HA:

- [ ] Zwykła karta działa bez Node-RED i MQTT; odczyty oraz prognoza pochodzą z normalnej encji, wygląd i animacje Cielo działają.
- [ ] Pełny flow NR wgrany tylko raz, węzeł CONFIG połączony z testowym HA i odizolowanym MQTT; forecast sensor ma stan ready, aktualne local_sensors i valid_until.
- [ ] Pakiet/template poprawnie zwalidowany w HA; weather.cielo_shwm_weather istnieje, hourly/daily dostępne (akcja weather.get_forecasts w Narzędziach deweloperskich).
- [ ] W CONFIG wpisana wyłącznie temperatura: porównaj jej wartość ze stanem czujnika i atrybutem encji pogody w tej samej minucie.
- [ ] Wpisana reszta stacji: sprawdź osobno wilgotność, ciśnienie (jeśli dostępne), kierunek i prędkość wiatru, poryw, UV, sumę opadu i luksomierz.
- [ ] Pusta/inwalidna/niedostępna encja lub odczyt po przekroczeniu maks. wieku: właściwy parametr z prognozy, jeśli model go udostępnia; bez zastępowania braków zerem.
- [ ] Rzeczywiste zero wiatru/UV/deszczu zachowane; sumy opadów i luksomierz nie udają prognozy.
- [ ] W trybie hybrydowym przyszłe dane godzinowe i dzienne pozostają z modeli, niezależne od zmian czujników.
- [ ] Symulacja utraty SHWM bez zatrzymywania stacji: na czas testu odłącz zasób SHWM wyłącznie w konfiguracji testowej karty, zweryfikuj powrót do podstawowej encji; przywróć. Osobno sprawdź rzeczywistą utratę dostępności prognozy na testowym MQTT i automatyczny powrót po odzyskaniu, pamiętając o retained i terminie ważności.
- [ ] Zapisz wyniki, screeny obu wariantów i ewentualne błędy konsoli/logów. Szczególnie porównaj wiatr z ESP i wyświetlaczem – dekodowanie stacji to osobny eksperyment.

Nie publikuj wydania HACS ani publicznego demo przed akceptacją. Produkcyjnego HA nie modyfikuj.
