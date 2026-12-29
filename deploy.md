# Bini Bazar deploy guide

Live site: https://binibazar.com
Prothom deploy: 29 December 2026

> Ei repo public. Password, `.env` er value, ba server er IP ei file e likhben na.
> Niche `<SERVER_IP>` er jaygay apnar server er IP boshaben.

## Kothay ki ache

| Jinis | Kothay |
|---|---|
| Code (clone) | `~/customer/binibazar.com` |
| Secret (database, JWT, Google key) | `~/customer/binibazar.com/.env`, shudhu server e |
| App | Docker container `binibazar`, shudhu server er vitore `127.0.0.1:3003` e |
| Toiri kora choto chobi | Docker volume `binibazar_pictures` |
| Nginx config | `/etc/nginx/sites-available/binibazar.com` ar `/etc/nginx/snippets/binibazar-*.conf` |
| SSL certificate | `/etc/letsencrypt/live/binibazar.com/`, nije nije renew hoy |
| Auto deploy | `binibazar-deploy.timer` (systemd), log: `journalctl -u binibazar-deploy` |
| Visitor log | `/var/log/nginx/binibazar.access.log` |

Customer er request er poth: **Cloudflare → Nginx (443) → container (3003) → MongoDB Atlas**

---

## 1. Porer bar deploy (code update)

`main` e push korlei site nije update hoy. Server e login korte hoy na.

### Apnar computer e

```bash
# Code e kono type er bhul ache kina dekhe
npm run typecheck

# Bodlano file gula commit kore GitHub er main e pathay. Er por baki shob nije hoy
git add -A
git commit -m "ki bodlaiyechen likhun"
git push origin main
```

### Push er por ki hoy

1. GitHub **Actions** code check kore (`.github/workflows/deploy.yml`).
2. Server protita minute e GitHub dekhe. Notun commit pele nije code ene build kore (`deploy/auto-deploy.sh`).
3. Build cholar shomoy purano version cholte thake. Shesh hole notun ta chalu hoy. Push theke live hote 2-4 minute lage.
4. Build fail korle ba notun version chalu na hole purano version tai thake.

### Kaj hoyeche kina dekha

- https://github.com/mohinranait/Bini-Bazar/actions e **Live on binibazar.com** shobuj mane live, lal mane hoyni.
- https://binibazar.com/version.txt e je commit ekhon live tar number thake.

### Lal hole, server e

```bash
# Server e login, tarpor project er folder e jaoa
ssh -i <apnar-key-file> ubuntu@<SERVER_IP>
cd ~/customer/binibazar.com

# Auto deploy er shesh 50 line log. "FAILED:" er pashe karon lekha thake
journalctl -u binibazar-deploy -n 50 --no-pager

# Eki commit abar cheshta. Fail kora commit nije theke ar cheshta hoy na
bash deploy/auto-deploy.sh again
```

### Ager version e ferot

Shobcheye bhalo upay, apnar computer theke:

```bash
# Shesh commit er ulta commit banay, push korlei ager obostha live hoy
git revert --no-edit HEAD
git push origin main
```

Taratari dorkar hole, server e:

```bash
# Protibar deploy er shomoy ager version "old" naam e thake. Shetake abar main banay
docker tag binibazar:old binibazar

# Build na kore oi version ta chalu kore. Porer push porjonto eitai cholbe
docker compose up -d --no-build
```

### Auto deploy bondho ba chalu

```bash
# Bondho: push korleo server e kichu hobe na
sudo systemctl disable --now binibazar-deploy.timer

# Abar chalu
sudo systemctl enable --now binibazar-deploy.timer
```

---

## 2. `.env` bodlale

```bash
cd ~/customer/binibazar.com

# File ta khule edit. Save: Ctrl+O, Enter. Ber howa: Ctrl+X
nano .env

# Container notun kore chalu kore, jate notun value pore
docker compose up -d --force-recreate
```

`NEXT_PUBLIC_BASE_URL` bodlale build o lagbe, karon ei address page er vitore lekha hoye jay:

```bash
bash deploy/auto-deploy.sh again
```

`JWT_SECRET` bodlaben na. Bodlale shob customer logout hoye jabe, ar admin e save kora login key pora jabe na.

---

## 3. Prothom bar ki ki kora hoyechilo

Notun server e jete hole ei order e korun. Ei server e abar korar dorkar nei.

### 3.1 Clone

```bash
cd ~/customer

# GitHub theke code naamay, folder er naam dey binibazar.com
git clone https://github.com/mohinranait/Bini-Bazar.git binibazar.com
cd binibazar.com
```

Clone er por `npm install` lage na. Docker nijei package install kore.

### 3.2 `.env` banano

```bash
# Notun file emon bhabe banay jate shudhu apnar user porte pare
umask 077
nano .env
```

File e ja thakbe:

```ini
# MongoDB Atlas er address
DATABASE_URL=...
# Apnar computer er .env er shathe hubohu ek
JWT_SECRET=...
# Sheshe / hobe na
NEXT_PUBLIC_BASE_URL=https://binibazar.com
# Google login
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
# FACEBOOK_APP_ID ar FACEBOOK_APP_SECRET: Meta app publish howar por
```

### 3.3 Docker

Repo te 3ta file ache:

- `Dockerfile`: app kibhabe build hobe. Node 24 lage, Node 22 er npm ei `package-lock.json` ney na.
- `docker-compose.yml`: container er naam, port, `.env`, chobir volume, nije nije restart.
- `.dockerignore`: ja image e jabe na, jemon `.env` ar `node_modules`.

```bash
# Build kore container chalu kore
docker compose up -d --build

# Server er vitor theke test. 200 ashar kotha
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3003
```

### 3.4 DNS (Cloudflare)

`binibazar.com` ar `www` er A record server er IP te. Proxy on (komla megh). SSL/TLS mode **Full** ba **Full (strict)**.

### 3.5 SSL certificate ar Nginx

Certificate na thakle Nginx er ashol config cholbe na, tai age shudhu port 80 er choto ekta config lage:

```bash
# Let's Encrypt er check file ei folder e ashe
sudo mkdir -p /var/www/certbot

# Let's Encrypt domain check korte pare emon choto config
sudo tee /etc/nginx/sites-available/binibazar.com > /dev/null <<'EOF'
server {
    listen 80;
    server_name binibazar.com www.binibazar.com;
    location ^~ /.well-known/acme-challenge/ { root /var/www/certbot; default_type "text/plain"; }
    location / { return 503; }
}
EOF

# Config ta chalu list e jog kore
sudo ln -s /etc/nginx/sites-available/binibazar.com /etc/nginx/sites-enabled/

# Lekha thik ache kina test. "syntax is ok" na ashle reload korben na
sudo nginx -t

# Site bondho na kore notun config ney
sudo systemctl reload nginx

# Free SSL certificate ane. Renew hole Nginx nije reload hobe
sudo certbot certonly --webroot -w /var/www/certbot \
  -d binibazar.com -d www.binibazar.com \
  --deploy-hook "systemctl reload nginx"
```

Tarpor ashol config:

```bash
# Repo theke config gula Nginx er jaygay copy kore
sudo cp deploy/nginx/binibazar-*.conf /etc/nginx/snippets/
sudo cp deploy/nginx/binibazar.com.conf /etc/nginx/sites-available/binibazar.com

# Test, thik thakle reload
sudo nginx -t && sudo systemctl reload nginx
```

- `binibazar.com.conf`: port 80 ar 443, certificate, log, 20 MB porjonto upload.
- `binibazar-proxy.conf`: `www` ar `http` ke `https://binibazar.com` e pathay, baki shob container e.
- `binibazar-cloudflare.conf`: Cloudflare er piche ashol visitor er IP chine.

### 3.6 Auto deploy chalu kora

```bash
# GitHub theke SSH diye code ana, jate repo private holeo kaj kore
git remote set-url origin git@github.com:mohinranait/Bini-Bazar.git

# Protita minute e notun code dekhar kaj ta server e boshay
sudo cp deploy/systemd/binibazar-deploy.* /etc/systemd/system/

# Notun file gula systemd ke pore nite bole, tarpor chalu kore. Reboot er por o cholbe
sudo systemctl daemon-reload
sudo systemctl enable --now binibazar-deploy.timer
```

---

## 4. Dorkari command

```bash
# App er log live dekha. Ber howa: Ctrl+C
docker logs -f binibazar

# App restart
docker compose restart

# Shob container koto RAM ar CPU nicche
docker stats --no-stream

# Kon visitor kon page e 4xx/5xx error peyeche, shesh 20 ta
sudo awk '$8 >= 400' /var/log/nginx/binibazar.access.log | tail -20

# SSL renew hobe kina test, ashole renew kore na
sudo certbot renew --cert-name binibazar.com --dry-run --no-random-sleep-on-renew
```

## 5. Shabdhan

- Ei server e aro 3ta live project ache. Tader container, folder ar Nginx file e haat deben na.
- `docker system prune -a --volumes` chalaben na. Chobir volume ar onno project er jinis muche jete pare.
- `docker compose down -v` chalaben na. `-v` dile toiri kora chobi gula muche jay.
- Server e project er file hate bodlaben na (`.env` chara). Bodlale auto deploy theme jabe, jate apnar kaj muche na jay.
- Nginx er kichu bodlale age `sudo nginx -t`, tarpor reload. Bhul config e shob site er shomossha hobe.

## 6. Google ar Facebook login

| | Google | Facebook |
|---|---|---|
| Callback address | `https://binibazar.com/api/auth/social/google/callback` | `https://binibazar.com/api/auth/social/facebook/callback` |
| Obostha (29 Dec 2026) | Chalu, "In production" | Meta te Business verification baki |

Facebook chalu korte: Meta for Developers → Bini Bazar → Publish → **Start Verification** → approve hole icon (1024x1024) diye **Publish**. Tarpor server er `.env` e `FACEBOOK_APP_ID` ar `FACEBOOK_APP_SECRET` diye section 2 er command.
