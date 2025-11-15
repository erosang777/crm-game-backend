# 🚀 Panduan Deploy ke VPS (untuk Pemula)

## 📋 Yang Kamu Butuhkan

- VPS (Ubuntu 20.04/22.04 disarankan)
- Domain (contoh: `crm.yourdomain.com`)
- Akses SSH ke VPS
- Port 80 dan 443 terbuka di firewall

---

## 1️⃣ Persiapan VPS

### Login ke VPS via SSH

```bash
ssh root@ip-vps-kamu
# Atau: ssh username@ip-vps-kamu
```

### Update sistem

```bash
sudo apt update
sudo apt upgrade -y
```

---

## 2️⃣ Install Docker & Docker Compose

### Install Docker

```bash
# Install dependensi
sudo apt install -y apt-transport-https ca-certificates curl software-properties-common

# Tambah repository Docker
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg

echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# Install Docker
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io

# Cek instalasi
docker --version
```

### Install Docker Compose

```bash
# Download Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker compose

# Beri permission execute
sudo chmod +x /usr/local/bin/docker compose

# Cek instalasi
docker compose --version
```

---

## 3️⃣ Setting DNS Domain

### Di Provider Domain Kamu (Namecheap, Cloudflare, dll)

Tambahkan **A Record** yang mengarah ke IP VPS:

| Type | Name | Value          | TTL |
| ---- | ---- | -------------- | --- |
| A    | @    | `123.45.67.89` | 300 |
| A    | www  | `123.45.67.89` | 300 |

**Contoh untuk subdomain:**
| Type | Name | Value | TTL |
|------|------|-------|-----|
| A | crm | `123.45.67.89` | 300 |

> ⏱️ Tunggu 5-15 menit untuk DNS propagation

### Cek DNS sudah benar

```bash
ping yourdomain.com
# Harus menunjukkan IP VPS kamu
```

---

## 4️⃣ Upload Project ke VPS

### Cara 1: Git (Disarankan)

```bash
# Install Git jika belum ada
sudo apt install -y git

# Clone project
cd /home
git clone https://github.com/alifianadexe/crm-game-backend.git
cd crm-game-backend
```

## 5️⃣ Konfigurasi Environment

### Buat file `.env`

```bash
cd /home/crm-game-backend
nano .env
```

### Isi file `.env`:

```env
# Database
DB_ROOT_PASSWORD=passwordRootKamu123!
DB_NAME=crm_database
DB_USER=crm_user
DB_PASSWORD=passwordUserKamu123!

# JWT
JWT_SECRET=rahasia-jwt-super-panjang-dan-random-12345

# Domain (ganti dengan domain kamu!)
DOMAIN=crm.yourdomain.com
```

**Tekan:**

- `Ctrl + O` → Save
- `Enter` → Confirm
- `Ctrl + X` → Exit

---

## 6️⃣ Update nginx.conf dengan Domain Kamu

### Edit nginx.conf

```bash
nano nginx.conf
```

### Ganti `yourdomain.com` dengan domain kamu:

```nginx
server_name crm.yourdomain.com www.crm.yourdomain.com;
```

**Simpan dan keluar** (Ctrl+O, Enter, Ctrl+X)

---

## 7️⃣ Install Certbot & Generate SSL Certificate

### Install Certbot

```bash
sudo apt install -y certbot
```

### Generate Certificate dengan DNS Challenge (Manual)

```bash
sudo certbot certonly --manual --preferred-challenges dns -d crm.yourdomain.com -d www.crm.yourdomain.com
```

**Ikuti instruksi:**

1. Certbot akan minta kamu tambahkan **TXT Record** di DNS
2. Buka provider domain kamu
3. Tambahkan TXT record seperti yang diminta:
   ```
   Type: TXT
   Name: _acme-challenge
   Value: (string yang diberikan certbot)
   TTL: 300
   ```
4. **Tunggu 2-3 menit** untuk DNS propagasi
5. Cek DNS TXT record sudah ada:
   ```bash
   nslookup -type=TXT _acme-challenge.crm.yourdomain.com
   ```
6. Tekan Enter di Certbot untuk verifikasi

### Generate dengan HTTP Challenge (Lebih Mudah)

```bash
# Stop nginx dulu jika jalan
docker compose down nginx

# Generate certificate
sudo certbot certonly --standalone -d crm.yourdomain.com -d www.crm.yourdomain.com

# Ikuti instruksi, masukkan email kamu
```

> 📁 Certificate akan disimpan di `/etc/letsencrypt/live/crm.yourdomain.com/`

---

## 8️⃣ Build & Run dengan Docker Compose

### Build semua container

```bash
docker compose build
```

> ⏱️ Proses ini bisa 5-10 menit tergantung spesifikasi VPS

### Jalankan aplikasi

```bash
docker compose up -d
```

### Cek status container

```bash
docker compose ps
```

**Output yang diharapkan:**

```
NAME              STATUS    PORTS
crm-mysql         Up        3306/tcp
crm-backend       Up        3000/tcp
crm-frontend      Up        80/tcp
crm-nginx         Up        0.0.0.0:80->80/tcp, 0.0.0.0:443->443/tcp
```

### Lihat logs jika ada masalah

```bash
# Semua logs
docker compose logs

# Logs spesifik container
docker compose logs backend
docker compose logs mysql
docker compose logs nginx
```

---

## 9️⃣ Testing Aplikasi

### Cek aplikasi berjalan

```bash
# Test backend
curl http://localhost:3000/health

# Test frontend
curl http://localhost
```

### Akses dari Browser

1. Buka browser: `https://crm.yourdomain.com`
2. Seharusnya muncul halaman login CRM
3. Login dengan default admin:
   - Email: `admin@crm.com`
   - Password: `admin123`

---

## 🔟 Auto-Renew SSL Certificate

### Setup auto-renew

```bash
# Test renewal
sudo certbot renew --dry-run

# Setup cron job untuk auto-renew
sudo crontab -e
```

### Tambahkan baris ini (pilih editor nano = 1):

```cron
0 3 * * * certbot renew --quiet && docker compose restart nginx
```

> Certificate akan otomatis diperpanjang setiap hari jam 3 pagi

---

## 🛠️ Perintah Berguna

### Restart aplikasi

```bash
docker compose restart
```

### Stop aplikasi

```bash
docker compose down
```

### Update kode & deploy ulang

```bash
# Jika pakai Git
git pull origin main

# Rebuild & restart
docker compose down
docker compose build
docker compose up -d
```

### Lihat database

```bash
# Masuk ke MySQL container
docker exec -it crm-mysql mysql -u crm_user -p

# Masukkan password dari .env file
# Lalu jalankan query:
USE crm_database;
SHOW TABLES;
SELECT * FROM users;
```

### Backup database

```bash
docker exec crm-mysql mysqldump -u crm_user -p crm_database > backup_$(date +%Y%m%d).sql
```

### Restore database

```bash
docker exec -i crm-mysql mysql -u crm_user -p crm_database < backup_20241114.sql
```

---

## 🔒 Keamanan Tambahan (Opsional tapi Disarankan)

### Setup Firewall

```bash
# Install UFW
sudo apt install -y ufw

# Allow SSH (PENTING! Jangan lupa ini!)
sudo ufw allow 22/tcp

# Allow HTTP & HTTPS
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Enable firewall
sudo ufw enable

# Cek status
sudo ufw status
```

### Ganti SSH Port (Opsional)

```bash
sudo nano /etc/ssh/sshd_config

# Ganti line:
# Port 22
# Jadi:
Port 2222

# Restart SSH
sudo systemctl restart sshd

# Update firewall
sudo ufw allow 2222/tcp
sudo ufw delete allow 22/tcp
```

---

## ❌ Troubleshooting

### Port sudah dipakai

```bash
# Cek port yang dipakai
sudo netstat -tulpn | grep :80
sudo netstat -tulpn | grep :443

# Kill process jika ada
sudo kill -9 <PID>
```

### Container tidak bisa start

```bash
# Lihat logs error
docker compose logs backend

# Restart dari awal
docker compose down -v
docker compose up -d
```

### Database error "Access denied"

```bash
# Pastikan password di .env benar
# Reset database (HATI-HATI: Data akan hilang!)
docker compose down -v
docker volume rm crm-game-backend_mysql_data
docker compose up -d
```

### Nginx 502 Bad Gateway

```bash
# Cek backend berjalan
docker compose ps backend

# Cek logs backend
docker compose logs backend

# Restart nginx
docker compose restart nginx
```

### SSL Certificate Error

```bash
# Cek certificate valid
sudo certbot certificates

# Renew manual
sudo certbot renew --force-renewal

# Restart nginx
docker compose restart nginx
```

---

## 📞 Bantuan Lebih Lanjut

Jika masih ada error:

1. **Lihat logs:** `docker compose logs [service-name]`
2. **Cek status:** `docker compose ps`
3. **Restart:** `docker compose restart`
4. **Google error message** yang muncul

---

## ✅ Checklist Deploy

- [ ] VPS siap dengan Ubuntu
- [ ] Domain sudah mengarah ke IP VPS (A Record)
- [ ] Docker & Docker Compose terinstall
- [ ] Project sudah di-upload ke VPS
- [ ] File `.env` sudah dibuat dengan password yang kuat
- [ ] `nginx.conf` sudah diupdate dengan domain kamu
- [ ] SSL Certificate sudah di-generate dengan Certbot
- [ ] `docker compose build` berhasil
- [ ] `docker compose up -d` berhasil
- [ ] Aplikasi bisa diakses via `https://yourdomain.com`
- [ ] Auto-renew SSL sudah disetup (crontab)
- [ ] Firewall sudah dikonfigurasi

---

## 🎉 Selamat! Aplikasi Kamu Sudah Online!

Website kamu sekarang bisa diakses di: `https://crm.yourdomain.com`

**Tips:**

- Ganti password default admin setelah login pertama kali
- Backup database secara rutin
- Monitor logs sesekali untuk memastikan tidak ada error
- Update aplikasi secara berkala dengan `git pull` dan rebuild
