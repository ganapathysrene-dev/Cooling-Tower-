# ChillerLab 2.1

Predicts annual chiller plant electricity, peak kW, makeup water and cost, and compares up to 24 cases by equipment, city weather, load, controls and tariff. Chillers, pumps and cooling tower are solved together for each hour. The cooling tower dashboard in the repository root is built in.

- Android: install `ChillerLab_2.1.apk`. It updates 2.0 in place and keeps saved studies. It installs beside version 1.4; move those studies with a project backup.
- Browser: open `index.html`.

Results are planning estimates. Hourly load shapes, the screw and magnetic-bearing typical curves and the sample equipment are assumptions; replace them with selection data.

## Tower sizing by city

Choosing a city fills the Merkel tower design: wet bulb, dry bulb and altitude from the station, water flow from the duty chillers, range from their heat rejection. Approach, L/G and fan kW per L/s stay as entered. Stations with an ASHRAE 2025 record use its design wet bulb; the others count it from the weather year and say so. Manufacturer tower maps are never replaced.

## Files

- `src/app.html`: the app (edit this). `src/tower-bridge.js`: link between the dashboard and the app.
- `build_web.py`: embeds `../index.html` (the dashboard) and writes `index.html`.
- `android/`: WebView host and `build_apk.sh`. The signing key is not in this repository. Sign updates with the same key or they will not install over 2.0.
- `test/`: run from this folder.

## Build and test

    python3 build_web.py
    node test/ui.js          # needs Playwright
    node test/city.js        # city selection sizes the tower
    node test/optimal.js     # minimum-kW dispatch against brute force
    node test/independent.js && python3 test/independent.py /tmp/ind.json   # a full year against a separate calculation
    ANDROID_JAR=... KEYSTORE=... KEYPASS=... android/build_apk.sh "$PWD/ChillerLab_2.1.apk"

After changing the root dashboard, run `build_web.py` again so ChillerLab carries the same version.
