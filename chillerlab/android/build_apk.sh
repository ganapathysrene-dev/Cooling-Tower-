#!/bin/bash
# Needs: aapt, zipalign, apksigner, dalvik-exchange (Ubuntu packages), a JDK, an android.jar (API 34+), a keystore.
# Usage: ANDROID_JAR=... KEYSTORE=... KEYPASS=... ./build_apk.sh out.apk
set -e; cd "$(dirname "$0")"; rm -rf out; mkdir -p out/classes out/assets; cp ../index.html out/assets/
javac --release 8 -nowarn -cp "$ANDROID_JAR" -d out/classes java/in/chillerlab/offline/Main.java 2>&1 | grep -v "^warning\|^Picked\|^[0-9]* warning\|^Note" || true
dalvik-exchange --dex --min-sdk-version=26 --output=out/classes.dex out/classes
aapt package -f -M AndroidManifest.xml -S res -A out/assets -I "$ANDROID_JAR" -F out/raw.apk
(cd out && aapt add raw.apk classes.dex >/dev/null)
zipalign -f -p 4 out/raw.apk out/aligned.apk
apksigner sign --ks "$KEYSTORE" --ks-pass "pass:$KEYPASS" --min-sdk-version 26 --out "$1" out/aligned.apk
apksigner verify --print-certs "$1"; aapt dump badging "$1" | head -6
