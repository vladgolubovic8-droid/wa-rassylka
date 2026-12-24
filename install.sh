#!/usr/bin/env bash
# Установка платформы рассылки на чистый сервер: Ubuntu/Debian или AlmaLinux/Rocky 8–9.
# Повторный запуск = обновление (база, текст и вход в WhatsApp сохраняются).
set -Eeuo pipefail
trap 'echo; echo "❌ Ошибка на строке $LINENO: $BASH_COMMAND"; echo "Сделай скриншот и пришли его."' ERR
REPO="${REPO:-vladgolubovic8-droid/wa-rassylka}"          # owner/name на GitHub
APP=/opt/wa-platform
DATA=/var/lib/wa-platform
export DEBIAN_FRONTEND=noninteractive

[ "$(id -u)" = 0 ] || { echo "Запусти от root: sudo bash"; exit 1; }
if command -v apt-get >/dev/null; then PM=apt
elif command -v dnf >/dev/null; then PM=dnf
else echo "❌ Неподдерживаемая система. Переустанови сервер на Ubuntu 24.04 в панели хостинга."; exit 1; fi
[ "$(uname -m)" = x86_64 ] || { echo "❌ Нужен сервер x86_64 (Intel/AMD), а не ARM"; exit 1; }

echo "==> 1/6 Системные пакеты"
if [ $PM = apt ]; then
  apt-get update -qq
  apt-get install -y -qq curl ca-certificates gnupg tar debian-keyring debian-archive-keyring apt-transport-https >/dev/null
else
  dnf install -y -q curl ca-certificates tar procps-ng util-linux >/dev/null
fi

# Swap, если памяти мало (Chrome прожорлив)
if [ "$(free -m | awk '/Mem:/{print $2}')" -lt 1900 ] && [ -z "$(swapon --show 2>/dev/null)" ]; then
  echo "==> Добавляю swap 2 ГБ"
  (fallocate -l 2G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048 status=none) && chmod 600 /swapfile && mkswap /swapfile >/dev/null && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "==> 2/6 Node.js"
if ! command -v node >/dev/null || [ "$(node -v | cut -d. -f1 | tr -d v)" -lt 20 ]; then
  if [ $PM = apt ]; then
    curl -fsSL https://deb.nodesource.com/setup_22.x | bash - >/dev/null
    apt-get install -y -qq nodejs >/dev/null
  else
    dnf module disable -y -q nodejs >/dev/null 2>&1 || true
    curl -fsSL https://rpm.nodesource.com/setup_22.x | bash - >/dev/null
    dnf install -y -q nodejs >/dev/null
  fi
fi

echo "==> 3/6 Google Chrome"
if ! command -v google-chrome-stable >/dev/null; then
  if [ $PM = apt ]; then
    curl -fsSL https://dl.google.com/linux/linux_signing_key.pub | gpg --dearmor -o /usr/share/keyrings/google-chrome.gpg
    echo "deb [arch=amd64 signed-by=/usr/share/keyrings/google-chrome.gpg] http://dl.google.com/linux/chrome/deb/ stable main" > /etc/apt/sources.list.d/google-chrome.list
    apt-get update -qq && apt-get install -y -qq google-chrome-stable >/dev/null
  else
    dnf install -y -q https://dl.google.com/linux/direct/google-chrome-stable_current_x86_64.rpm >/dev/null
  fi
fi

echo "==> 4/6 Платформа"
mkdir -p "$APP" "$DATA"
curl -fsSL "https://codeload.github.com/$REPO/tar.gz/refs/heads/main" | tar xz -C "$APP" --strip-components=1
cd "$APP" && PUPPETEER_SKIP_DOWNLOAD=1 npm install --omit=dev --silent >/dev/null

if [ ! -f "$DATA/.env" ]; then
  PASS="${PASSWORD:-}"
  [ -n "$PASS" ] || PASS=$(set +o pipefail; tr -dc 'a-km-zA-HJ-NP-Z2-9' </dev/urandom 2>/dev/null | head -c 10)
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
  if [ $PM = apt ]; then
    curl -fsSL 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
    curl -fsSL 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
    apt-get update -qq && apt-get install -y -qq caddy >/dev/null
  else
    dnf install -y -q 'dnf-command(copr)' >/dev/null
    dnf copr enable -y -q @caddy/caddy >/dev/null
    dnf install -y -q caddy >/dev/null
  fi
fi
# SELinux: разрешить Caddy проксировать на localhost:3000
command -v setsebool >/dev/null && setsebool -P httpd_can_network_connect 1 2>/dev/null || true
IP=$(curl -fsS4 https://api.ipify.org || hostname -I | awk '{print $1}')
DOMAIN="${DOMAIN:-$(echo "$IP" | tr . -).sslip.io}"
mkdir -p /etc/caddy/conf.d
printf '%s {\n  reverse_proxy localhost:3000\n}\nimport /etc/caddy/conf.d/*.caddy\n' "$DOMAIN" > /etc/caddy/Caddyfile
systemctl enable caddy >/dev/null 2>&1; systemctl restart caddy

echo "==> 6/6 Firewall"
if command -v ufw >/dev/null; then ufw allow 22/tcp >/dev/null; ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null; ufw --force enable >/dev/null
elif systemctl is-active -q firewalld 2>/dev/null; then firewall-cmd -q --permanent --add-service=http --add-service=https && firewall-cmd -q --reload; fi

cat <<DONE

============================================
 ✅ Готово!
 Открой на телефоне:  https://$DOMAIN
 Пароль:              $PASS
============================================
 Сохрани ссылку и пароль. Если страница не открылась сразу, подожди минуту (выпускается сертификат).
 Сменить пароль: nano $DATA/.env  → systemctl restart wa-platform
DONE
