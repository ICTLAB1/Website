#!/usr/bin/env bash
# Asks the site to send whatever is waiting in the CRM outbox. Run every minute
# from /etc/cron.d/techzoid-crm-deliver (installed by install-crm-cron.sh).
#
# The token is read from deploy/.env and handed to curl on stdin as a header
# file, so it is in no command line and no process list. Prints nothing; a
# failed call is retried by the next minute's run, which is the point of a cron.
set -u
dir="$(cd "$(dirname "$0")" && pwd)"
url="${CRM_DELIVER_URL:-https://techzoidtechnologies.com/api/crm/deliver}"

token="$(grep -m1 '^CRM_DELIVER_TOKEN=' "$dir/.env" 2>/dev/null | cut -d= -f2- | tr -d '"')"
[ -n "$token" ] || exit 0

printf 'x-crm-token: %s\n' "$token" | curl -fsS -m 25 -X POST -H @- "$url" >/dev/null 2>&1 || true
