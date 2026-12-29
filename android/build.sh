#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
: "${BT:?Android build tools 35}" "${ANDROID_JAR:?Android platform 35 jar}" "${KEYSTORE:?Private test keystore}" "${KS_PASS:?Set signing password}"
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
mkdir -p "$out"/{res/drawable,assets,classes,dex} dist
cp icon-192.png "$out/res/drawable/icon.png"
cp index.html "$out/assets/"
"$BT/aapt2" compile --dir "$out/res" -o "$out/res.zip"
"$BT/aapt2" link -I "$ANDROID_JAR" --manifest android/AndroidManifest.xml -A "$out/assets" -o "$out/base.apk" "$out/res.zip"
if [[ -n "${ECJ:-}" ]];then
 java -jar "$ECJ" -1.8 -proc:none -bootclasspath "$ANDROID_JAR:$BT/core-lambda-stubs.jar" -d "$out/classes" android/MainActivity.java
else
 javac -source 8 -target 8 -classpath "$ANDROID_JAR" -d "$out/classes" android/MainActivity.java
fi
"$BT/d8" --lib "$ANDROID_JAR" --min-api 26 --output "$out/dex" "$out"/classes/com/jeffthomasiii/radiofolio/preview021/*.class
(cd "$out/dex" && zip -q "$out/base.apk" classes.dex)
"$BT/zipalign" -f 4 "$out/base.apk" "$out/aligned.apk"
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass env:KS_PASS --out dist/Radiofolio-0.2.1.apk "$out/aligned.apk"
"$BT/apksigner" verify --verbose dist/Radiofolio-0.2.1.apk
