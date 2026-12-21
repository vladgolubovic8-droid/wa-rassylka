#!/usr/bin/env bash
# Установка платформы рассылки на чистый сервер Ubuntu 22.04/24.04.
# Повторный запуск = обновление (база, текст и вход в WhatsApp сохраняются).
set -euo pipefail
REPO="${REPO:-vladgolubovic8-droid/wa-rassylka}"          # owner/name на GitHub
APP=/opt/wa-platform
DATA=/var/lib/wa-platform
export DEBIAN_FRONTEND=noninteractive

[ "$(id -u)" = 0 ] || { echo "Запусти от root: sudo bash"; exit 1; }
echo "==> 1/6 Системные пакеты"
apt-get update -qq
apt-get install -y -qq curl ca-certificates gnupg debian-keyring debian-archive-keyring apt-transport-https >/dev/null

# Swap, если памяти мало (Chrome прожорлив)
if [ "$(free -m | awk '/Mem:/{print $2}')" -lt 1900 ] && ! swapon --show | grep -q .; then
  echo "==> Добавляю swap 2 ГБ"
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "==> 2/6 Node.js"
if ! command -v node >/dev/null || [ "$(node -v | cut -d. -f1 | tr -d v)" -lt 20 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash - >/dev/null
  apt-get install -y -qq nodejs >/dev/null
fi

echo "==> 3/6 Google Chrome"
if ! command -v google-chrome-stable >/dev/null; then
  curl -fsSL https://dl.google.com/linux/linux_signing_key.pub | gpg --dearmor -o /usr/share/keyrings/google-chrome.gpg
  echo "deb [arch=amd64 signed-by=/usr/share/keyrings/google-chrome.gpg] http://dl.google.com/linux/chrome/deb/ stable main" > /etc/apt/sources.list.d/google-chrome.list
  apt-get update -qq && apt-get install -y -qq google-chrome-stable >/dev/null
fi

echo "==> 4/6 Платформа"
mkdir -p "$APP" "$DATA"
curl -fsSL "https://codeload.github.com/$REPO/tar.gz/refs/heads/main" | tar xz -C "$APP" --strip-components=1
cd "$APP" && PUPPETEER_SKIP_DOWNLOAD=1 npm install --omit=dev --silent >/dev/null

if [ ! -f "$DATA/.env" ]; then
  PASS="${PASSWORD:-$(tr -dc 'a-km-zA-HJ-NP-Z2-9' </dev/urandom | head -c 10)}"
  printf 'PASSWORD=%s\nPORT=3000\nDATA_DIR=%s\nCHROME_PATH=/usr/bin/google-chrome-stable\nTZ=%s\n' "$PASS" "$DATA" "${TZ_NAME:-Europe/Madrid}" > "$DATA/.env"
  chmod 600 "$DATA/.env"
fi
PASS=$(grep ^PASSWORD= "$DATA/.env" | cut -d= -f2-)

cat > /etc/systemd/system/wa-platform.service <<UNIT
[Unit]
Description=WhatsApp рассылка
After=network-online.target
[Service]
EnvironmentFile=$DATA/.env
WorkingDirectory=$APP
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=5
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload && systemctl enable --now wa-platform >/dev/null 2>&1 && systemctl restart wa-platform

echo "==> 5/6 HTTPS (Caddy)"
if ! command -v caddy >/dev/null; then
  curl -fsSL 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -fsSL 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -qq && apt-get install -y -qq caddy >/dev/null
fi
IP=$(curl -fsS4 https://api.ipify.org || hostname -I | awk '{print $1}')
DOMAIN="${DOMAIN:-$(echo "$IP" | tr . -).sslip.io}"
printf '%s {\n  reverse_proxy localhost:3000\n}\n' "$DOMAIN" > /etc/caddy/Caddyfile
systemctl restart caddy

echo "==> 6/6 Firewall"
if command -v ufw >/dev/null; then ufw allow 22/tcp >/dev/null; ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null; ufw --force enable >/dev/null; fi

cat <<DONE

============================================
 ✅ Готово!
 Открой на телефоне:  https://$DOMAIN
 Пароль:              $PASS
============================================
 Сохрани ссылку и пароль. Если страница не открылась сразу, подожди минуту (выпускается сертификат).
 Сменить пароль: nano $DATA/.env  → systemctl restart wa-platform
DONE
