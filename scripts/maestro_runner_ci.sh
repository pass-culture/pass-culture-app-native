#!/usr/bin/env bash
# Runs one shard of Maestro flows with maestro-runner and records its timings for the CI report.
set -o errexit -o nounset -o pipefail

: "${PLATFORM:?}" "${APP_DIR:?}" "${FLOWS_FILE:?}" "${REPORT_DIR:?}" "${ENV_FILE:?}" "${JOB_START:?}"
SHARD_INDEX="${SHARD_INDEX:-1}"
RETRIES="${RETRIES:-0}"
DEVICE="${DEVICE:-}"
ANDROID_LOCALE="${ANDROID_LOCALE:-}"

mkdir -p "$REPORT_DIR"

wait_for_android_boot() {
  adb wait-for-device
  until [[ "$(adb shell getprop sys.boot_completed | tr -d '\r')" == "1" ]]; do
    sleep 2
  done
}

# Flows rely on French system texts, like on Maestro Cloud (device-locale: fr_FR)
set_android_locale() {
  if [[ "$(adb shell getprop persist.sys.locale | tr -d '\r')" == "$ANDROID_LOCALE" ]]; then
    return
  fi
  echo "Switching emulator locale to $ANDROID_LOCALE"
  adb root
  adb wait-for-device
  adb shell setprop persist.sys.locale "$ANDROID_LOCALE"
  adb reboot
  wait_for_android_boot
  echo "Emulator locale: $(adb shell getprop persist.sys.locale | tr -d '\r')"
}

write_timing() {
  cat >"$REPORT_DIR/timing.json" <<EOF
{"platform": "$PLATFORM", "shard": $SHARD_INDEX, "flows": $1, "job_start": $JOB_START, "test_start": $2, "test_end": $3, "exit_code": $4}
EOF
}

FLOWS=()
while IFS= read -r flow; do
  [[ -n "$flow" ]] && FLOWS+=("$flow")
done <"$FLOWS_FILE"

if [[ ${#FLOWS[@]} -eq 0 ]]; then
  echo "No flow to run in this shard"
  now="$(date +%s)"
  write_timing 0 "$now" "$now" 0
  exit 0
fi

if [[ "$PLATFORM" == "ios" ]]; then
  APP_ZIP="$(find "$APP_DIR" -maxdepth 2 -name '*.zip' | head -n 1)"
  if [[ -n "$APP_ZIP" ]]; then
    ditto -x -k "$APP_ZIP" "$APP_DIR/unzipped"
  fi
  APP_FILE="$(find "$APP_DIR" -maxdepth 3 -type d -name '*.app' | head -n 1)"
else
  APP_FILE="$(find "$APP_DIR" -maxdepth 2 -name '*.apk' | head -n 1)"
fi

if [[ -z "$APP_FILE" ]]; then
  echo "No app binary found in $APP_DIR" >&2
  exit 1
fi

if [[ "$PLATFORM" == "android" && -n "$ANDROID_LOCALE" ]]; then
  set_android_locale
fi

DEVICE_ARGS=()
if [[ -n "$DEVICE" ]]; then
  DEVICE_ARGS=(--device "$DEVICE")
fi

echo "Running ${#FLOWS[@]} flow(s) on $PLATFORM with $APP_FILE"
printf '  %s\n' "${FLOWS[@]}"

test_start="$(date +%s)"
set +o errexit
maestro-runner \
  --platform "$PLATFORM" \
  --app-file "$APP_FILE" \
  ${DEVICE_ARGS[@]+"${DEVICE_ARGS[@]}"} \
  --no-ansi \
  test \
  --env-file "$ENV_FILE" \
  --output "$REPORT_DIR" \
  --flatten \
  --retries "$RETRIES" \
  --video on-failure \
  "${FLOWS[@]}"
status=$?
set -o errexit
test_end="$(date +%s)"

write_timing "${#FLOWS[@]}" "$test_start" "$test_end" "$status"
exit "$status"
