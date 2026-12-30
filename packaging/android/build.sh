#!/usr/bin/env bash
# Builds one signed Android app (APK) with its own copy of the web files, using Capacitor.
# Usage: packaging/android/build.sh <app key> <output folder>
set -euo pipefail
KEY="$1"; DEST="$2"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
CFG=$(node -e "console.log(JSON.stringify(require('$ROOT/packaging/apps.json').find(x=>x.key==='$KEY')))")
get() { node -e "console.log(JSON.parse(process.argv[1])['$1'])" "$CFG"; }
NAME=$(get name); ID=$(get id); ICON="$ROOT/$(get icon)"; ORIENT=$(get orientation)
VERSION=$(node -e "console.log(require('$ROOT/version.json').version)")
CODE=$(node -e "const v='$VERSION'.split('.').map(Number); console.log(v[0]*10000+v[1]*100+v[2])")
WORK="$RUNNER_TEMP/android-$KEY"; rm -rf "$WORK"; mkdir -p "$WORK"
bash "$ROOT/packaging/stage.sh" "$KEY" "$WORK"
cd "$WORK"
command -v convert >/dev/null || sudo apt-get install -y -q imagemagick >/dev/null
npm init -y >/dev/null
npm install --no-audit --no-fund @capacitor/core@6 @capacitor/cli@6 @capacitor/android@6 @capacitor/share@6 @capacitor/filesystem@6 @capacitor/browser@6 >/dev/null
cat > capacitor.config.json <<JSON
{ "appId": "$ID", "appName": "$NAME", "webDir": "www",
  "server": { "androidScheme": "https", "hostname": "hotel.app" },
  "android": { "allowMixedContent": false } }
JSON
npx cap add android
npx cap sync android
# App icon in every size; plain icons (no adaptive layers)
RES=android/app/src/main/res
rm -rf $RES/mipmap-anydpi-v26
for d in mdpi:48 hdpi:72 xhdpi:96 xxhdpi:144 xxxhdpi:192; do
  n=${d%%:*}; s=${d##*:}
  convert "$ICON" -resize ${s}x${s} $RES/mipmap-$n/ic_launcher.png
  cp $RES/mipmap-$n/ic_launcher.png $RES/mipmap-$n/ic_launcher_round.png
  convert "$ICON" -resize ${s}x${s} $RES/mipmap-$n/ic_launcher_foreground.png
done
# Version, screen direction, keep the TV screen on
sed -i "s/versionCode 1/versionCode $CODE/; s/versionName \"1.0\"/versionName \"$VERSION\"/" android/app/build.gradle
sed -i "s#<activity#<activity android:screenOrientation=\"$ORIENT\"#" android/app/src/main/AndroidManifest.xml
# Camera for scanning paper receipts, only for apps that ask for it in apps.json ("camera": true)
if [ "$(get camera)" = "true" ]; then
  sed -i 's#<application#<uses-permission android:name="android.permission.CAMERA" />\n    <uses-feature android:name="android.hardware.camera" android:required="false" />\n    <application#' android/app/src/main/AndroidManifest.xml
fi
# Screenshots, screen recording and the picture in the recent-apps list are blocked, for apps that ask for it ("guard": true).
# Only the page can lift it, and it does so only while the owner is signed in (shared/guard.js).
if [ "$(get guard)" = "true" ]; then
  MA=$(find android/app/src/main/java -name MainActivity.java)
  cat > "$MA" <<JAVA
package $ID;

import android.os.Bundle;
import android.view.Window;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle savedInstanceState) {
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
    registerPlugin(ScreenGuard.class);
    super.onCreate(savedInstanceState);
  }

  @CapacitorPlugin(name = "ScreenGuard")
  public static class ScreenGuard extends Plugin {
    @PluginMethod
    public void set(PluginCall call) {
      final boolean allow = Boolean.TRUE.equals(call.getBoolean("allow", false));
      getActivity().runOnUiThread(() -> {
        Window w = getActivity().getWindow();
        if (allow) w.clearFlags(WindowManager.LayoutParams.FLAG_SECURE); else w.addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        call.resolve();
      });
    }
  }
}
JAVA
  grep -q FLAG_SECURE "$MA"
fi
cd android
chmod +x gradlew
./gradlew --no-daemon -q assembleRelease
BT=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
UNSIGNED=app/build/outputs/apk/release/app-release-unsigned.apk
"$BT/zipalign" -f -p 4 "$UNSIGNED" aligned.apk
# Signing key: kept as a private GitHub secret (ANDROID_KEYSTORE_B64 and ANDROID_KEYSTORE_PASSWORD), never in the repository.
# Without the secret a temporary key is made, and phones must remove the old app before installing a new build.
KS="$WORK/release.keystore"
if [ -n "${ANDROID_KEYSTORE_B64:-}" ]; then
  echo "$ANDROID_KEYSTORE_B64" | tr -d ' \n\r' | base64 -d > "$KS"; KSPASS="$ANDROID_KEYSTORE_PASSWORD"
else
  echo "::warning::No signing secret set: using a temporary key for this build."
  KSPASS="temp$RANDOM$RANDOM"
  keytool -genkeypair -keystore "$KS" -alias hotelapps -keyalg RSA -keysize 2048 -validity 36500 -storepass "$KSPASS" -keypass "$KSPASS" -dname "CN=Hotel Apps, O=Hotel, C=ET" >/dev/null
fi
mkdir -p "$DEST"
OUTFILE="$DEST/$(echo "$NAME" | tr ' ' '-')-$VERSION.apk"
"$BT/apksigner" sign --ks "$KS" --ks-key-alias hotelapps --ks-pass "pass:$KSPASS" --key-pass "pass:$KSPASS" --out "$OUTFILE" aligned.apk
"$BT/apksigner" verify "$OUTFILE"
echo "built $OUTFILE"
