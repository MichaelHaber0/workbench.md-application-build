#!/bin/sh
# The app keeps its sandbox on, and that does not work for root. So the tests start it as an ordinary user.
# The test tool adds --no-sandbox by itself for root. It is taken out again here.
for a in "$@"; do shift; [ "$a" = "--no-sandbox" ] || set -- "$@" "$a"; done
if [ "$(id -u)" = 0 ]; then
  export HOME="$WB_HOME"
  if [ -n "$XAUTHORITY" ]; then cp "$XAUTHORITY" "$WB_HOME/.xauth"; chown 1500:1500 "$WB_HOME/.xauth"; export XAUTHORITY="$WB_HOME/.xauth"; fi
  exec setpriv --reuid=1500 --regid=1500 --clear-groups "$WB_APP" "$@"
fi
exec "$WB_APP" "$@"
