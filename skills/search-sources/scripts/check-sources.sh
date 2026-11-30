#!/usr/bin/env bash
# Prüft, ob Quellen-URLs erreichbar sind.
# Nutzung: bash check-sources.sh <url> [<url> ...]
#          oder URLs zeilenweise über stdin: cat urls.txt | bash check-sources.sh
# Exit-Code 1, wenn mindestens eine URL nicht erreichbar ist.
set -u

if ! command -v curl >/dev/null 2>&1; then
  echo "curl fehlt – bitte installieren (z. B. apt-get install -y curl)." >&2
  exit 2
fi

urls=("$@")
if [ ${#urls[@]} -eq 0 ]; then
  while IFS= read -r line; do
    [ -n "$line" ] && urls+=("$line")
  done
fi

if [ ${#urls[@]} -eq 0 ]; then
  echo "Keine URLs angegeben. Nutzung: bash check-sources.sh <url> [<url> ...]" >&2
  exit 2
fi

failed=0
for url in "${urls[@]}"; do
  # HEAD zuerst; manche Server lehnen HEAD ab, dann GET versuchen.
  code=$(curl -sS -o /dev/null -w '%{http_code}' -L --max-time 15 -I "$url" 2>/dev/null)
  if [ -z "$code" ] || [ "$code" = "000" ] || [ "$code" -ge 400 ]; then
    code=$(curl -sS -o /dev/null -w '%{http_code}' -L --max-time 15 "$url" 2>/dev/null)
  fi
  [ -z "$code" ] && code="000"
  if [ "$code" -ge 200 ] && [ "$code" -lt 400 ]; then
    echo "OK $code $url"
  elif [ "$code" = "000" ]; then
    # Keine HTTP-Antwort: Netzsperre, Proxy, DNS oder Zeitüberschreitung.
    echo "NICHT_PRUEFBAR 000 $url"
    failed=1
  else
    echo "FEHLER $code $url"
    failed=1
  fi
done

exit $failed
