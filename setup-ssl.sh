#!/bin/bash

# SSL Setup Script for Let's Encrypt
# Domain: test-crm.duckdns.org

set -e

DOMAIN="test-crm.duckdns.org"
EMAIL="airdrop.adexe@gmail.com"  # Change this to your email

echo "🔐 Setting up SSL for $DOMAIN..."

# Create certbot directories
mkdir -p certbot/conf certbot/www

# Check if certificates already exist
if [ -d "certbot/conf/live/$DOMAIN" ]; then
    echo "⚠️  Certificates already exist. Renewing..."
    docker-compose -f docker-compose.prod.yml run --rm certbot renew
else
    echo "📝 Obtaining new certificates..."
    
    # Get initial certificate
    docker-compose -f docker-compose.prod.yml run --rm certbot certonly \
        --webroot \
        --webroot-path=/var/www/certbot \
        --email $EMAIL \
        --agree-tos \
        --no-eff-email \
        -d $DOMAIN
fi

# Switch to HTTPS configuration
echo "🔄 Switching to HTTPS configuration..."
docker-compose -f docker-compose.prod.yml down nginx
docker run --rm -v $(pwd)/nginx.prod.conf:/etc/nginx/nginx.conf:ro \
    -v $(pwd)/nginx.http.conf:/tmp/nginx.http.conf:ro \
    -v $(pwd)/certbot/conf:/etc/letsencrypt:ro \
    nginx:alpine nginx -t

# Update docker-compose to use HTTPS config
sed -i 's/nginx.http.conf/nginx.prod.conf/g' docker-compose.prod.yml

# Restart nginx with HTTPS
docker-compose -f docker-compose.prod.yml up -d nginx

echo "✅ SSL setup completed!"
echo ""
echo "🌐 Your site is now available at:"
echo "   https://$DOMAIN"
echo ""
echo "📝 Note: Certificates will auto-renew every 12 hours"
