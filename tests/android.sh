#!/bin/bash
# Engega un Android virtual amb el seu Chrome i hi passa tests/sistemes.mjs. Ús: IMATGE=<imatge del SDK> APARELL=<tipus> bash tests/android.sh
set -e
EINES=$ANDROID_HOME/cmdline-tools/latest/bin; export PATH=$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH ANDROID_AVD_HOME=$HOME/.android/avd
sudo chmod 666 /dev/kvm; mkdir -p "$ANDROID_AVD_HOME"
yes | "$EINES/sdkmanager" --install "$IMATGE" emulator platform-tools > /dev/null
echo no | "$EINES/avdmanager" create avd -n prova -k "$IMATGE" -d "$APARELL" --force > /dev/null
emulator -avd prova -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -memory 6144 -cores 4 > /tmp/emulador.log 2>&1 &
timeout 420 adb wait-for-device; for _ in $(seq 200); do [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break; sleep 2; done
# A l'Android 17 virtual, el sistema gràfic peta en mirar els colors de sota la barra de gestos: amb els tres botons de sempre, no.
[[ "$IMATGE" != *android-37* ]] || { for _ in $(seq 40); do adb shell cmd overlay enable-exclusive --category com.android.internal.systemui.navbar.threebutton 2>/dev/null && break; sleep 2; done; }
# Un Android nou encara engega (i de vegades reinicia) serveis una estona: no se segueix fins que tots responen deu vegades seguides.
BE=0; for _ in $(seq 100); do
  if [ "$(for s in package window input activity; do adb shell service check $s 2>/dev/null; done | grep -c ': found')" = 4 ] && adb shell pm path com.android.chrome 2>/dev/null | grep -q package; then BE=$((BE + 1)); else BE=0; fi
  [ $BE -lt 10 ] || break; sleep 4
done
adb shell input keyevent 82 || true; adb shell settings put global stay_on_while_plugged_in 7
adb reverse tcp:4173 tcp:4173
# La pantalla d'una tauleta real és massa gran per dibuixar-la sense targeta gràfica: la mateixa mida, amb la meitat de punts.
[ "$APARELL" != pixel_tablet ] || { adb shell wm size 1280x800; adb shell wm density 160; sleep 5; }
V=$(adb shell dumpsys package com.android.chrome | grep -m1 versionName | sed 's/.*=//; s/\r//'); M=${V%%.*}; echo "Android $(adb shell getprop ro.build.version.release) · Chrome $V · $(adb shell wm size)"
if [ "$M" -ge 115 ]; then URL=$(curl -sL https://googlechromelabs.github.io/chrome-for-testing/latest-versions-per-milestone-with-downloads.json | node -e 'let t="";process.stdin.on("data",d=>t+=d).on("end",()=>console.log(JSON.parse(t).milestones[process.argv[1]].downloads.chromedriver.find(x=>x.platform==="linux64").url))' "$M")
else URL=https://chromedriver.storage.googleapis.com/$(curl -s "https://chromedriver.storage.googleapis.com/LATEST_RELEASE_$M")/chromedriver_linux64.zip; fi
curl -sL -o /tmp/cd.zip "$URL"; unzip -qo /tmp/cd.zip -d /tmp/cd; CONDUCTOR=$(find /tmp/cd -name chromedriver -type f | head -1); export CONDUCTOR
export GIRA='adb shell settings put system accelerometer_rotation 0; adb shell settings put system user_rotation 1'
node tests/sistemes.mjs android || { [ -s captures/natural-inici.png ] || adb logcat -b crash -d | head -60; exit 1; }
