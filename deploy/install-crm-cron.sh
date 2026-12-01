#!/usr/bin/env bash
# Makes the CRM outbox retry itself: makes sure deploy/.env has a
# CRM_DELIVER_TOKEN, and installs a once-a-minute cron entry that calls
# crm-deliver.sh. Idempotent; safe to run on every deploy.
#
#   sudo bash deploy/install-crm-cron.sh
#
# The token is generated on this machine if there is none, written with
# set-env.sh, and never printed. The cron file contains no secret: it names the
# script, and the script reads the token from .env.
set -euo pipefail

dir="$(cd "$(dirname "$0")" && pwd)"
cron_file="${CRM_CRON_FILE:-/etc/cron.d/techzoid-crm-deliver}"

current="$(grep -m1 '^CRM_DELIVER_TOKEN=' "$dir/.env" 2>/dev/null | cut -d= -f2- | tr -d '"' || true)"
if [ -z "$current" ]; then
  openssl rand -hex 32 | bash "$dir/set-env.sh" CRM_DELIVER_TOKEN
else
  echo "install-crm-cron: CRM_DELIVER_TOKEN already set; kept"
fi

chmod 755 "$dir/crm-deliver.sh"
printf '%s\n' \
  '# Sends what is waiting in the website -> CRM outbox. See deploy/crm-deliver.sh.' \
  'SHELL=/bin/bash' \
  'PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin' \
  "* * * * * root $dir/crm-deliver.sh" > "$cron_file.tmp"
chmod 644 "$cron_file.tmp"
mv "$cron_file.tmp" "$cron_file"
echo "install-crm-cron: $cron_file installed"
