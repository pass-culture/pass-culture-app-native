#!/usr/bin/env bash
# Creates and boots a French iOS simulator for maestro-runner (same locale and model as Maestro Cloud)
# and prints its UDID.
set -o errexit -o nounset -o pipefail

PREFERRED_DEVICE="${PREFERRED_DEVICE:-iPhone 17 Pro Max}"

read -r RUNTIME DEVICE_TYPE < <(
  xcrun simctl list --json runtimes | PREFERRED_DEVICE="$PREFERRED_DEVICE" python3 -c '
import json, os, sys

runtimes = [
    runtime
    for runtime in json.load(sys.stdin)["runtimes"]
    if runtime.get("platform") == "iOS" and runtime.get("isAvailable")
]
if not runtimes:
    sys.exit("No available iOS simulator runtime")
runtime = max(runtimes, key=lambda item: [int(part) for part in item["version"].split(".")])
iphones = [device for device in runtime["supportedDeviceTypes"] if device["productFamily"] == "iPhone"]
preferred = [device for device in iphones if device["name"] == os.environ["PREFERRED_DEVICE"]]
device = (preferred or iphones)[-1]
print(runtime["identifier"], device["identifier"])
'
)

echo "Creating simulator $DEVICE_TYPE on $RUNTIME" >&2
UDID="$(xcrun simctl create maestro-runner "$DEVICE_TYPE" "$RUNTIME")"

xcrun simctl boot "$UDID"
xcrun simctl bootstatus "$UDID" >&2
xcrun simctl spawn "$UDID" defaults write "Apple Global Domain" AppleLanguages -array fr-FR
xcrun simctl spawn "$UDID" defaults write "Apple Global Domain" AppleLocale -string fr_FR
xcrun simctl shutdown "$UDID"
xcrun simctl boot "$UDID"
xcrun simctl bootstatus "$UDID" >&2

echo "$UDID"
