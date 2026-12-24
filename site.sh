#!/usr/bin/env bash
# Сайт Kravatiler на этом сервере. Запускать после install.sh (нужны Node и Caddy).
# Свой домен: DOMAIN=kravatiler.co.uk bash site.sh   (повторный запуск = обновление сайта)
set -Eeuo pipefail
trap 'echo; echo "❌ Ошибка на строке $LINENO: $BASH_COMMAND"; echo "Сделай скриншот и пришли его."' ERR
[ "$(id -u)" = 0 ] || { echo "Запусти от root"; exit 1; }
command -v caddy >/dev/null && command -v node >/dev/null || { echo "❌ Сначала запусти install.sh"; exit 1; }
REPO="${REPO:-vladgolubovic8-droid/wa-rassylka}"
APP=/opt/kravatiler-site
DATA=/var/lib/kravatiler
IP=$(curl -fsS4 https://api.ipify.org || hostname -I | awk '{print $1}')
mkdir -p "$DATA"
[ -n "${DOMAIN:-}" ] && echo "DOMAIN=$DOMAIN" > "$DATA/domain"
[ -f "$DATA/domain" ] && . "$DATA/domain"
DOMAIN="${DOMAIN:-kravatiler.$(echo "$IP" | tr . -).sslip.io}"

echo "==> 1/3 Файлы сайта"
TMP=$(mktemp -d)
curl -fsSL "https://codeload.github.com/$REPO/tar.gz/refs/heads/main" | tar xz -C "$TMP" --strip-components=1
rm -rf "$APP.new" && mkdir -p "$APP.new" && cp -r "$TMP/kravatiler/server.js" "$TMP/kravatiler/public" "$APP.new/"
rm -rf "$APP.old"; [ -d "$APP" ] && mv "$APP" "$APP.old"; mv "$APP.new" "$APP"; rm -rf "$TMP" "$APP.old"

if [ ! -f "$DATA/.env" ]; then
  PASS=$(set +o pipefail; tr -dc 'a-km-zA-HJ-NP-Z2-9' </dev/urandom 2>/dev/null | head -c 12)
  printf 'PORT=3002\nDATA_DIR=%s\nADMIN_PASSWORD=%s\n' "$DATA" "$PASS" > "$DATA/.env"; chmod 600 "$DATA/.env"
fi
PASS=$(grep ^ADMIN_PASSWORD= "$DATA/.env" | cut -d= -f2-)

echo "==> 2/3 Служба"
cat > /etc/systemd/system/kravatiler-site.service <<UNIT
[Unit]
Description=Kravatiler website
After=network-online.target
[Service]
EnvironmentFile=$DATA/.env
WorkingDirectory=$APP
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=3
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload && systemctl enable kravatiler-site >/dev/null 2>&1 && systemctl restart kravatiler-site

echo "==> 3/3 HTTPS"
mkdir -p /etc/caddy/conf.d
grep -q 'import /etc/caddy/conf.d/\*' /etc/caddy/Caddyfile || echo 'import /etc/caddy/conf.d/*.caddy' >> /etc/caddy/Caddyfile
if [[ "$DOMAIN" == *.sslip.io ]]; then
  printf '%s {\n  encode zstd gzip\n  reverse_proxy 127.0.0.1:3002\n}\n' "$DOMAIN" > /etc/caddy/conf.d/kravatiler.caddy
else
  printf '%s {\n  encode zstd gzip\n  reverse_proxy 127.0.0.1:3002\n}\nwww.%s {\n  redir https://%s{uri} permanent\n}\n' "$DOMAIN" "$DOMAIN" "$DOMAIN" > /etc/caddy/conf.d/kravatiler.caddy
fi
caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1 || { caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile; exit 1; }
systemctl reload caddy || systemctl restart caddy
sleep 2
curl -fsS -o /dev/null http://127.0.0.1:3002/ || { echo "❌ Сайт не отвечает"; journalctl -u kravatiler-site -n 20 --no-pager; exit 1; }

cat <<DONE

============================================
 ✅ Сайт Kravatiler работает!

 🌐 Сайт:    https://$DOMAIN
 📥 Заявки:  https://$DOMAIN/admin
    Логин: любой   Пароль: $PASS
============================================
 Если сайт не открылся сразу, подожди минуту (выпускается сертификат).
DONE
