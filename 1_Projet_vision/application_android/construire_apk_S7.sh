#!/bin/sh
# PFA 07 - Jalon S7 - Construction d'un APK sans Gradle (meme chaine qu'en S6).
# S'execute dans pfa07:apk :
#   docker run --rm -v "<pfa 2026>/outils/android:/a:ro" -v "<pfa 2026>/outils/android/build:/sortie" \
#     pfa07:apk sh /a/construire_apk_S7.sh <dossier de l'application> <nom de l'APK>
# Differences avec construire_apk.sh (S6, inchange) : code partage commun/src,
# ressources res/ facultatives, AAR LiteRT verifies contre leur empreinte (refus
# si elle change), journal par application.
set -eu
APP=/a/$1; NOM=$2; S=/sortie; W=/tmp/w; V=1.4.2
B=https://dl.google.com/android/maven2/com/google/ai/edge/litert
AJ=$ANDROID_HOME/platforms/android-35/android.jar
ATT_litert=9b02cdf9; ATT_api=66c2ba80
rm -rf $W; mkdir -p $W/aar $W/classes $W/dex $W/gen $S/aar
J=$S/journal_$NOM.txt
{ echo "PFA 07 - construction de $NOM.apk - $(date '+%Y-%m-%d %H:%M:%S %z')"
  echo "javac : $(javac -version 2>&1) ; build-tools 35.0.0 ; plate-forme android-35"
  cat /opt/android/empreintes_sdk.txt; } > $J
for art in litert litert-api; do
  f=$S/aar/$art-$V.aar
  [ -f $f ] || wget -q $B/$art/$V/$art-$V.aar -O $f
  case $art in litert) a=$ATT_litert;; *) a=$ATT_api;; esac
  h=$(sha256sum $f | cut -d' ' -f1)
  case $h in $a*) echo "$h  $art-$V.aar" >> $J;; *) echo "empreinte inattendue : $art $h"; exit 3;; esac
  mkdir -p $W/aar/$art && unzip -q -o $f -d $W/aar/$art
done
CP=$W/aar/litert/classes.jar:$W/aar/litert-api/classes.jar
RES=""
if [ -d $APP/res ]; then
  aapt2 compile --dir $APP/res -o $W/res.zip; RES="$W/res.zip --auto-add-overlay"
fi
[ -d $APP/assets ] && AS="-A $APP/assets" || AS=""
aapt2 link --manifest $APP/AndroidManifest.xml -I $AJ $AS --java $W/gen --debug-mode \
  -0 tflite -0 bin -0 jpg -o $W/base.apk $RES
javac -nowarn -Xlint:-options -source 8 -target 8 -bootclasspath $AJ:$ANDROID_HOME/build-tools/35.0.0/core-lambda-stubs.jar \
  -classpath $CP -d $W/classes $(find $APP/src /a/commun/src $W/gen -name "*.java") 2>&1 | grep -v "^warning\|^Note\|^1 warning" || true
[ -n "$(find $W/classes -name '*.class' | head -1)" ] || { echo "compilation en echec"; exit 4; }
d8 --min-api 29 --release --lib $AJ --output $W/dex $(find $W/classes -name "*.class") \
  $W/aar/litert/classes.jar $W/aar/litert-api/classes.jar
cd $W; cp dex/classes*.dex .; zip -q base.apk classes*.dex
mkdir -p lib/arm64-v8a && cp aar/litert/jni/arm64-v8a/*.so lib/arm64-v8a/
zip -q -r base.apk lib/arm64-v8a
zipalign -f -p 4 base.apk aligne.apk
# cle de test : jamais livree ; si elle manque, une autre est creee, et l'APK n'a alors ni la meme signature ni la meme empreinte
if [ ! -f $S/cle_debogage_pfa07.ks ]; then
  keytool -genkeypair -keystore $S/cle_debogage_pfa07.ks -storepass android -keypass android \
    -alias pfa07 -keyalg RSA -keysize 2048 -validity 3650 -dname "CN=PFA07 debogage" > /dev/null 2>&1
  echo "cle de debogage creee pour cette construction" >> $J
fi
apksigner sign --v4-signing-enabled false --ks $S/cle_debogage_pfa07.ks --ks-pass pass:android \
  --key-pass pass:android --out $S/$NOM.apk aligne.apk
apksigner verify $S/$NOM.apk && echo "signature verifiee (cle de debogage locale)" >> $J
sha256sum lib/arm64-v8a/*.so >> $J
(cd $S && sha256sum $NOM.apk && ls -l $NOM.apk | awk '{print $5 " octets"}') >> $J
cat $J
