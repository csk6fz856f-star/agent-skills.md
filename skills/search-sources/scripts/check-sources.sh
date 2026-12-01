#!/usr/bin/env bash
# Prüft, ob Quellen-URLs erreichbar sind.
# Nutzung: bash check-sources.sh <url> [<url> ...]
#          oder URLs zeilenweise über stdin: cat urls.txt | bash check-sources.sh
# Leerzeilen und Zeilen, die mit # beginnen, werden übersprungen.
# Exit-Code 1, wenn mindestens eine URL nicht erreichbar oder ungültig ist.
set -u

if ! command -v curl >/dev/null 2>&1; then
  echo "curl fehlt – bitte installieren (z. B. apt-get install -y curl)." >&2
  exit 2
fi

urls=()

# Entfernt Windows-Zeilenenden (\r) und Leerraum am Anfang/Ende;
# überspringt Leer- und Kommentarzeilen.
add_url() {
  local u="${1//$'\r'/}"
  u="${u#"${u%%[![:space:]]*}"}"
  u="${u%"${u##*[![:space:]]}"}"
  case "$u" in
    '' | '#'*) return ;;
  esac
  urls+=("$u")
}

if [ $# -gt 0 ]; then
  for arg in "$@"; do add_url "$arg"; done
else
  # "|| [ -n ... ]": auch die letzte Zeile ohne abschließenden Zeilenumbruch lesen.
  while IFS= read -r line || [ -n "$line" ]; do
    add_url "$line"
  done
fi

if [ ${#urls[@]} -eq 0 ]; then
  echo "Keine URLs angegeben. Nutzung: bash check-sources.sh <url> [<url> ...]" >&2
  exit 2
fi

# Nur http(s), auch bei Weiterleitungen; --url verhindert, dass eine
# Eingabe wie "--config" als curl-Option gelesen wird.
http_status() {
  curl -sS -o /dev/null -w '%{http_code}' -L --max-time 15 \
    --proto '=http,https' --proto-redir '=http,https' "$@" 2>/dev/null
}

is_status() {
  case "$1" in [0-9][0-9][0-9]) return 0 ;; *) return 1 ;; esac
}

failed=0
for url in "${urls[@]}"; do
  case "$url" in
    http://* | https://*) ;;
    *)
      echo "UNGUELTIG --- $url"
      failed=1
      continue
      ;;
  esac

  # HEAD zuerst; manche Server lehnen HEAD ab, dann GET versuchen.
  code=$(http_status -I --url "$url")
  is_status "$code" || code="000"
  if [ "$code" = "000" ] || [ "$code" -ge 400 ]; then
    code=$(http_status --url "$url")
    is_status "$code" || code="000"
  fi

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
