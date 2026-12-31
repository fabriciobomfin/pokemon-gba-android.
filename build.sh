#!/bin/bash
# Gera o APK sem Android Studio. DEBUG=1 cria a versão de teste. No Ubuntu/Debian:
#   sudo apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java openjdk-21-jdk-headless
set -e; cd "$(dirname "$0")"
JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}; M=app/src/main
D=${DEBUG:+--debug-mode}; T=$(mktemp -d); mkdir -p "$T/gen" "$T/cls" "$T/stub" out
aapt package -f -m -J "$T/gen" -M $M/AndroidManifest.xml -S $M/res -I "$JAR"
javac -nowarn -source 8 -target 8 -bootclasspath "$JAR" -d "$T/stub" $(find stubs -name '*.java')
javac -nowarn -source 8 -target 8 -encoding UTF-8 -bootclasspath "$JAR" -cp "$T/stub" -d "$T/cls" $(find $M/java "$T/gen" -name '*.java')
dalvik-exchange --dex --min-sdk-version=26 --output="$T/classes.dex" "$T/cls"
aapt package -f $D -M $M/AndroidManifest.xml -S $M/res -A $M/assets -I "$JAR" -0 arsc -0 data -F "$T/a.apk"
(cd "$T" && aapt add a.apk classes.dex >/dev/null)
zipalign -f -p 4 "$T/a.apk" "$T/b.apk"
K=assinatura
if [ ! -f $K/lagann.jks ]; then # sem a chave oficial: assina com uma descartável, que não serve para atualizar o app instalado
  K="$T/chave"; mkdir -p "$K"; echo "SENHA=teste-descartavel" > "$K/senha.txt"; echo "AVISO: chave de teste"
  keytool -genkeypair -keystore "$K/lagann.jks" -storepass teste-descartavel -keypass teste-descartavel -alias lagann -keyalg RSA -keysize 2048 -validity 30 -dname "CN=Teste" 2>/dev/null
fi
. "$K/senha.txt" 2>/dev/null || . "./$K/senha.txt"
apksigner sign --ks "$K/lagann.jks" --ks-pass "pass:$SENHA" --v4-signing-enabled false --out out/Lagann-Emulator.apk "$T/b.apk"
apksigner verify --verbose out/Lagann-Emulator.apk | head -5; ls -la out
