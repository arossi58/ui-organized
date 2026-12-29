#!/bin/zsh
# shots.sh <folder of the app's Swift files> <your shots file> <folder for the pictures>
# Changes nothing in the app. Works for one target without packages; otherwise use a simulator.
setopt null_glob
[[ $# -eq 3 && -d $1 && -f $2 ]] || { echo "shots.sh <app folder> <shots file> <picture folder>"; exit 2 }
here=${0:A:h} app=${1:A} mine=${2:A} out=${3:A}
command -v xcrun >/dev/null || { echo "This needs a Mac with Xcode."; exit 2 }
sdk=$(xcrun --sdk macosx --show-sdk-path) && support=$sdk/System/iOSSupport
[[ -d $support ]] || { echo "This SDK can't build iOS views for the Mac. Use a simulator."; exit 2 }

work=$(mktemp -d) && trap 'rm -rf $work' EXIT
bin=$work/Shots.app/Contents/MacOS && mkdir -p $bin $out
files=($here/ShotHarness.swift $here/TextSize.swift $mine)
for file in $app/**/*.swift; do
  [[ $file == $mine || /${file#$app/} == */(.*|*Tests|build|Pods|DerivedData)/* ]] && continue
  if grep -q '^@main' $file; then
    # The pictures have their own way in, so the app's is taken out of a copy.
    sed 's/^@main//' $file > $work/App-${file:t} && files+=($work/App-${file:t})
  else files+=($file); fi
done
cat > $work/Shots.app/Contents/Info.plist <<'P'
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleExecutable</key><string>Shots</string><key>CFBundleIdentifier</key><string>local.ui-designer.shots</string>
<key>CFBundlePackageType</key><string>APPL</string><key>LSUIElement</key><true/>
<key>NSCameraUsageDescription</key><string>Pictures only.</string>
</dict></plist>
P
xcrun swiftc -swift-version 5 -D DEBUG -parse-as-library -sdk $sdk -target $(uname -m)-apple-ios${SHOTS_IOS:-26.0}-macabi \
  -Fsystem $support/System/Library/Frameworks -I $support/usr/lib/swift -L $support/usr/lib/swift \
  -o $bin/Shots $files 2>&1 | grep -E "error:|Undefined symbol|duplicate symbol" | sort -u | head -20
[[ -x $bin/Shots ]] || { echo "It didn't compile, so there are no pictures."; exit 1 }

$bin/Shots $out 2>/dev/null & pid=$!
for i in {1..${SHOTS_SECONDS:-180}}; do kill -0 $pid 2>/dev/null || exit 0; sleep 1; done
kill $pid; echo "Stopped after ${SHOTS_SECONDS:-180} seconds."; exit 1
