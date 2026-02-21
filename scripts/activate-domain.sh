#!/bin/bash
# ============================================================
# Eddie — SSL & Domain Activation Script
# Run this AFTER eddies.ninja DNS A record → 162.55.176.72
# ============================================================
set -e

DOMAIN="eddies.ninja"
EMAIL="${1:-admin@eddies.ninja}"

echo "=== Checking DNS ==="
IP=$(dig +short "$DOMAIN" A @8.8.8.8 | head -1)
SERVER_IP="162.55.176.72"

if [ "$IP" != "$SERVER_IP" ]; then
    echo "❌ DNS not ready: $DOMAIN resolves to '$IP', expected '$SERVER_IP'"
    echo "   Set an A record: $DOMAIN → $SERVER_IP"
    exit 1
fi
echo "✅ DNS OK: $DOMAIN → $IP"

echo "=== Getting SSL certificate ==="
certbot certonly --nginx \
    -d "$DOMAIN" \
    -d "www.$DOMAIN" \
    --non-interactive \
    --agree-tos \
    --email "$EMAIL"

echo "=== Activating HTTPS nginx config ==="
# Disable temp site, enable full site
rm -f /etc/nginx/sites-enabled/eddies.ninja-temp
ln -sf /etc/nginx/sites-available/eddies.ninja /etc/nginx/sites-enabled/eddies.ninja

nginx -t && nginx -s reload
echo "✅ Nginx reloaded with HTTPS config"

echo "=== Restarting services ==="
systemctl restart eddie-backend eddie-frontend

echo ""
echo "✅ DONE! https://$DOMAIN is now live."
echo "   Frontend: https://$DOMAIN"
echo "   API:      https://$DOMAIN/api/v1/status"
