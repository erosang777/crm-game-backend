# 🚀 Deployment Guide for test-crm.duckdns.org

Complete guide to deploy CRM Game Application to VPS (152.53.13.94)

---

## 📋 Prerequisites

### On Your Local Machine:

- Git installed
- Access to the repository

### On Your VPS (152.53.13.94):

- Ubuntu 20.04 or 22.04
- Root or sudo access
- Minimum 2GB RAM, 1 CPU core
- 20GB storage

---

## 🎯 Step-by-Step Deployment

### 1. **Prepare VPS**

SSH into your VPS:

```bash
ssh root@152.53.13.94
```

Update system:

```bash
apt update && apt upgrade -y
```

### 2. **Install Docker & Docker Compose**

```bash
# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh

# Install Docker Compose
apt install docker-compose -y

# Verify installation
docker --version
docker-compose --version
```

### 3. **Setup DuckDNS (Keep IP Updated)**

Create update script:

```bash
mkdir -p /opt/duckdns
cd /opt/duckdns

cat > duck.sh << 'EOF'
#!/bin/bash
echo url="https://www.duckdns.org/update?domains=test-crm&token=YOUR_DUCKDNS_TOKEN&ip=" | curl -k -o ~/duckdns.log -K -
EOF

# Replace YOUR_DUCKDNS_TOKEN with your actual token from duckdns.org

chmod +x duck.sh

# Test it
./duck.sh
cat ~/duckdns.log  # Should show "OK"
```

Setup auto-update (every 5 minutes):

```bash
crontab -e

# Add this line:
*/5 * * * * /opt/duckdns/duck.sh >/dev/null 2>&1
```

### 4. **Clone Repository**

```bash
cd /opt
git clone https://github.com/yourusername/crm-game-backend.git
cd crm-game-backend
```

### 5. **Configure Environment**

```bash
# Copy environment template
cp .env.production .env

# Edit with your values
nano .env
```

**Required values to change in `.env`:**

```bash
DB_USER=crm_user
DB_PASSWORD=your_secure_password_here_123456789
DB_NAME=crm_game
DB_ROOT_PASSWORD=another_secure_password_987654321
JWT_SECRET=your_super_secret_jwt_key_must_be_at_least_32_characters
```

**Generate secure passwords:**

```bash
# Generate random passwords
openssl rand -base64 32
```

### 6. **Make Scripts Executable**

```bash
chmod +x deploy.sh setup-ssl.sh
```

### 7. **Deploy Application**

```bash
./deploy.sh
```

This will:

- Build Docker images for backend and frontend
- Start MySQL database
- Start backend API
- Start frontend
- Start Nginx reverse proxy

**Wait 2-3 minutes for services to start.**

### 8. **Verify Deployment**

Check if all containers are running:

```bash
docker-compose -f docker-compose.prod.yml ps
```

You should see:

- ✅ crm-mysql (healthy)
- ✅ crm-backend (healthy)
- ✅ crm-frontend (healthy)
- ✅ crm-nginx (up)
- ✅ crm-certbot (up)

Check logs:

```bash
docker-compose -f docker-compose.prod.yml logs -f
```

### 9. **Test HTTP Access**

Open browser and visit:

- **Frontend**: http://test-crm.duckdns.org
- **API**: http://test-crm.duckdns.org/api/health
- **API Docs**: http://test-crm.duckdns.org/api/api-docs

You should see:

- ✅ Login page loads
- ✅ API health returns `{"status":"OK"}`

### 10. **Setup HTTPS/SSL (IMPORTANT!)**

**First time setup:**

1. Edit `setup-ssl.sh` and change email:

```bash
nano setup-ssl.sh
# Change: EMAIL="your-email@example.com"
```

2. Run SSL setup:

```bash
./setup-ssl.sh
```

3. If successful, your site will be available at:
   - ✅ https://test-crm.duckdns.org

**SSL will auto-renew every 12 hours via certbot container.**

---

## 🔄 Common Operations

### View Logs

```bash
# All services
docker-compose -f docker-compose.prod.yml logs -f

# Specific service
docker-compose -f docker-compose.prod.yml logs -f backend
docker-compose -f docker-compose.prod.yml logs -f frontend
docker-compose -f docker-compose.prod.yml logs -f nginx
```

### Restart Services

```bash
# All services
docker-compose -f docker-compose.prod.yml restart

# Specific service
docker-compose -f docker-compose.prod.yml restart backend
```

### Stop Services

```bash
docker-compose -f docker-compose.prod.yml down
```

### Update Application

```bash
# Pull latest code
git pull origin main

# Redeploy
./deploy.sh
```

### Database Backup

```bash
# Create backup
docker-compose -f docker-compose.prod.yml exec mysql mysqldump -u root -p crm_game > backup_$(date +%Y%m%d).sql

# Restore backup
docker-compose -f docker-compose.prod.yml exec -T mysql mysql -u root -p crm_game < backup_20241109.sql
```

### Access MySQL

```bash
docker-compose -f docker-compose.prod.yml exec mysql mysql -u root -p
```

---

## 🐛 Troubleshooting

### Issue: "Cannot connect to database"

**Check MySQL is running:**

```bash
docker-compose -f docker-compose.prod.yml ps mysql
```

**View MySQL logs:**

```bash
docker-compose -f docker-compose.prod.yml logs mysql
```

**Solution:** Wait 30 seconds for MySQL to initialize, then restart backend:

```bash
docker-compose -f docker-compose.prod.yml restart backend
```

### Issue: "502 Bad Gateway"

**Check backend is running:**

```bash
docker-compose -f docker-compose.prod.yml ps backend
```

**Solution:** Restart backend and nginx:

```bash
docker-compose -f docker-compose.prod.yml restart backend nginx
```

### Issue: "Login not working"

**Check JWT secret is set:**

```bash
grep JWT_SECRET .env
```

**Solution:** Make sure JWT_SECRET is at least 32 characters.

### Issue: "SSL certificate error"

**Solution:** Run SSL setup again:

```bash
./setup-ssl.sh
```

### Issue: "DuckDNS not updating"

**Check DuckDNS log:**

```bash
cat ~/duckdns.log
```

Should show "OK". If not, check your token.

---

## 🔐 Security Recommendations

1. **Change default passwords** in `.env`
2. **Setup firewall**:

```bash
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw enable
```

3. **Regular updates**:

```bash
apt update && apt upgrade -y
```

4. **Monitor logs** regularly for suspicious activity

5. **Setup fail2ban** for SSH protection:

```bash
apt install fail2ban -y
```

---

## 📊 Monitoring

### Check Resource Usage

```bash
# CPU and Memory
docker stats

# Disk space
df -h

# Container health
docker-compose -f docker-compose.prod.yml ps
```

### Check Application Health

```bash
curl http://test-crm.duckdns.org/api/health
```

---

## 🎉 Success Checklist

- [ ] VPS accessible via SSH
- [ ] Docker and Docker Compose installed
- [ ] DuckDNS updating (check ~/duckdns.log shows "OK")
- [ ] Repository cloned to `/opt/crm-game-backend`
- [ ] `.env` configured with secure passwords
- [ ] `./deploy.sh` executed successfully
- [ ] All containers running (docker ps shows 5 containers)
- [ ] HTTP site accessible at http://test-crm.duckdns.org
- [ ] SSL setup completed
- [ ] HTTPS site accessible at https://test-crm.duckdns.org
- [ ] Can login with agent@crm.com / password123
- [ ] API docs accessible at /api/api-docs

---

## 📞 Support

If you encounter issues:

1. Check logs: `docker-compose -f docker-compose.prod.yml logs -f`
2. Verify all containers running: `docker ps`
3. Check .env configuration
4. Restart services: `./deploy.sh`

---

## 🎯 Default Credentials

**After deployment, login with:**

- **Agent**: agent@crm.com / password123
- **Admin**: admin@crm.com / password123

**⚠️ IMPORTANT: Change these passwords in production!**

---

**Your application should now be live at: https://test-crm.duckdns.org** 🚀
