#!/usr/bin/env bash
# Блокировщик рекламы (AdGuard Home) для телефона: работает через твой сервер.
# Запускать после install.sh (нужен Caddy). Повторный запуск безопасен.
set -Eeuo pipefail
trap 'echo; echo "❌ Ошибка на строке $LINENO: $BASH_COMMAND"; echo "Сделай скриншот и пришли его."' ERR
[ "$(id -u)" = 0 ] || { echo "Запусти от root"; exit 1; }
command -v caddy >/dev/null || { echo "❌ Сначала установи платформу (install.sh)"; exit 1; }

AGH=/opt/AdGuardHome
WEB=/var/lib/adguard-web
IP=$(curl -fsS4 https://api.ipify.org || hostname -I | awk '{print $1}')
DOM="dns.$(echo "$IP" | tr . -).sslip.io"

echo "==> 1/4 AdGuard Home"
if [ ! -x "$AGH/AdGuardHome" ]; then
  curl -fsSL https://github.com/AdguardTeam/AdGuardHome/releases/latest/download/AdGuardHome_linux_amd64.tar.gz | tar xz -C /opt
fi

echo "==> 2/4 Настройка"
if [ ! -f "$AGH/AdGuardHome.yaml" ]; then
  PASS=$(set +o pipefail; tr -dc 'a-km-zA-HJ-NP-Z2-9' </dev/urandom 2>/dev/null | head -c 12)
  CID=$(set +o pipefail; tr -dc 'a-z0-9' </dev/urandom 2>/dev/null | head -c 16)
  TMP=$(mktemp -d)
  npm install --prefix "$TMP" bcryptjs --silent >/dev/null 2>&1
  HASH=$(node -e "console.log(require('$TMP/node_modules/bcryptjs').hashSync(process.argv[1], 10))" "$PASS")
  rm -rf "$TMP"
  cat > "$AGH/AdGuardHome.yaml" <<YAML
http:
  address: 127.0.0.1:3001
users:
  - name: admin
    password: $HASH
dns:
  bind_hosts:
    - 127.0.0.1
  port: 5353
  upstream_dns:
    - https://dns.cloudflare.com/dns-query
    - https://dns.quad9.net/dns-query
  bootstrap_dns:
    - 1.1.1.1
    - 9.9.9.9
  allowed_clients:
    - $CID
tls:
  enabled: false
  allow_unencrypted_doh: true
filters:
  - enabled: true
    url: https://adguardteam.github.io/HostlistsRegistry/assets/filter_1.txt
    name: AdGuard DNS filter
    id: 1
  - enabled: true
    url: https://adguardteam.github.io/HostlistsRegistry/assets/filter_2.txt
    name: AdAway Default Blocklist
    id: 2
schema_version: 30
YAML
  chmod 600 "$AGH/AdGuardHome.yaml"
  printf 'PASS=%s\nCID=%s\n' "$PASS" "$CID" > "$AGH/.creds"; chmod 600 "$AGH/.creds"
fi
. "$AGH/.creds"

if systemctl list-unit-files | grep -q '^AdGuardHome'; then systemctl restart AdGuardHome
else "$AGH/AdGuardHome" -s install >/dev/null 2>&1; fi

echo "==> 3/4 Профиль для iPhone"
mkdir -p "$WEB"
U1=$(cat /proc/sys/kernel/random/uuid); U2=$(cat /proc/sys/kernel/random/uuid)
cat > "$WEB/ios-$CID.mobileconfig" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
    <dict>
      <key>DNSSettings</key>
      <dict>
        <key>DNSProtocol</key><string>HTTPS</string>
        <key>ServerURL</key><string>https://$DOM/dns-query/$CID</string>
      </dict>
      <key>PayloadDisplayName</key><string>Блокировщик рекламы</string>
      <key>PayloadIdentifier</key><string>com.apple.dnsSettings.managed.$U1</string>
      <key>PayloadType</key><string>com.apple.dnsSettings.managed</string>
      <key>PayloadUUID</key><string>$U1</string>
      <key>PayloadVersion</key><integer>1</integer>
    </dict>
  </array>
  <key>PayloadDisplayName</key><string>Блокировщик рекламы</string>
  <key>PayloadDescription</key><string>Блокирует рекламу и трекеры во всех приложениях через твой сервер</string>
  <key>PayloadIdentifier</key><string>adblock.$U2</string>
  <key>PayloadRemovalDisallowed</key><false/>
  <key>PayloadType</key><string>Configuration</string>
  <key>PayloadUUID</key><string>$U2</string>
  <key>PayloadVersion</key><integer>1</integer>
</dict>
</plist>
PLIST
chmod 755 "$WEB"; chmod 644 "$WEB"/*.mobileconfig
if command -v chcon >/dev/null && command -v selinuxenabled >/dev/null && selinuxenabled; then chcon -R -t httpd_sys_content_t "$WEB"; fi

echo "==> 4/4 HTTPS"
mkdir -p /etc/caddy/conf.d
grep -q 'import /etc/caddy/conf.d/\*' /etc/caddy/Caddyfile || echo 'import /etc/caddy/conf.d/*.caddy' >> /etc/caddy/Caddyfile
cat > /etc/caddy/conf.d/adguard.caddy <<CADDY
$DOM {
  handle /ios-*.mobileconfig {
    root * $WEB
    header Content-Type application/x-apple-aspen-config
    file_server
  }
  handle {
    reverse_proxy 127.0.0.1:3001
  }
}
CADDY
caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1 || { echo "❌ Ошибка в настройке Caddy"; caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile; exit 1; }
systemctl reload caddy || systemctl restart caddy
sleep 3

cat <<DONE

============================================
 ✅ Блокировщик рекламы готов!

 📱 УСТАНОВКА НА iPHONE — открой в Safari:
 https://$DOM/ios-$CID.mobileconfig

 📊 Статистика и настройки:
 https://$DOM
 Логин: admin   Пароль: $PASS
============================================
 Если ссылка не открылась сразу, подожди 1 минуту (выпускается сертификат).
DONE
