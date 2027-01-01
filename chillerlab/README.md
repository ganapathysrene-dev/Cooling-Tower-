# ChillerLab 2.0

Predicts annual chiller plant electricity, peak kW, makeup water and cost, and compares up to 24 cases by equipment, city weather, load, controls and tariff. Chillers, pumps and cooling tower are solved together for each hour. The cooling tower dashboard in the repository root is built in.

- Android: install `ChillerLab_2.0.apk`. It installs beside version 1.4. Move studies across with a project backup.
- Browser: open `index.html`.

Results are planning estimates. Hourly load shapes, the screw and magnetic-bearing typical curves and the sample equipment are assumptions; replace them with selection data.

## Files

- `src/app.html`: the app (edit this). `src/tower-bridge.js`: link between the dashboard and the app.
- `build_web.py`: embeds `../index.html` (the dashboard) and writes `index.html`.
- `android/`: WebView host and `build_apk.sh`. The signing key is not in this repository. Sign updates with the same key or they will not install over 2.0.
- `test/`: run from this folder.

## Build and test

    python3 build_web.py
    node test/ui.js          # needs Playwright
    node test/optimal.js     # minimum-kW dispatch against brute force
    node test/independent.js && python3 test/independent.py /tmp/ind.json   # a full year against a separate calculation
    ANDROID_JAR=... KEYSTORE=... KEYPASS=... android/build_apk.sh "$PWD/ChillerLab_2.0.apk"

After changing the root dashboard, run `build_web.py` again so ChillerLab carries the same version.
