# Bini Bazar: deploy ar CI/CD guide

Live site: https://binibazar.com. Prothom deploy: 29 December 2026.

Ei file e ache kon command diye site ta live kora hoyeche, kon command er ki kaj, ar porer bar kibhabe deploy korben.

> **Ei repo public.** Password, `.env` er value ba server er IP ei file e likhben na.
> `<SERVER_IP>` er jaygay apnar server er IP, ar `<KEY_FILE>` er jaygay apnar SSH key file er path boshaben.

**Shuchi**

1. [Porer bar deploy: 3ta command](#1-porer-bar-deploy-3ta-command)
2. [Puro jinis ta kibhabe kaj kore](#2-puro-jinis-ta-kibhabe-kaj-kore)
3. [Prothom deploy, clone theke live](#3-prothom-deploy-clone-theke-live)
4. [CI/CD kibhabe banano hoyeche](#4-cicd-kibhabe-banano-hoyeche)
5. [Kichu bhul hole](#5-kichu-bhul-hole)
6. [`.env` bodlale](#6-env-bodlale)
7. [Protidiner command](#7-protidiner-command)
8. [Je shomossha gula hoyechilo](#8-je-shomossha-gula-hoyechilo)
9. [Ki ki korben na](#9-ki-ki-korben-na)
10. [Notun kono project deploy korte](#10-notun-kono-project-deploy-korte)
11. [Google ar Facebook login](#11-google-ar-facebook-login)

---

## 1. Porer bar deploy: 3ta command

Apnar computer e, project er folder e:

```bash
# Je file gula bodlaiyechen shob gula commit er jonno toiri kore
git add -A

# Bodlano gula ekta naam diye save kore
git commit -m "ki bodlaiyechen likhun"

# GitHub er main branch e pathay. Er por baki shob nije nije hoy
git push origin main
```

Push er age `npm run typecheck` chalale code er type bhul age theke dhora pore.

**Live hoyeche kina dekha** (2-4 minute lage):

- [GitHub Actions](https://github.com/mohinranait/Bini-Bazar/actions) e **Live on binibazar.com** shobuj hole live, lal hole hoyni.
- https://binibazar.com/version.txt e ekhon je commit live, tar number thake. Nijer commit er number dekhte: `git rev-parse HEAD`

Mone rakhben: `main` e push manei customer er site bodlabe.

---

## 2. Puro jinis ta kibhabe kaj kore

**Customer site khulle:**

```text
Customer → Cloudflare → Nginx (port 443) → Docker container (port 3003) → MongoDB Atlas
```

**Apni push korle:**

```text
git push → GitHub → server notun code dekhe → build → notun container → live
             └────→ GitHub Actions code check kore, ar live howa porjonto opekkha kore
```

| Shobdo | Shohoj kothay |
|---|---|
| Server | Internet e shob shomoy chalu thaka computer. Ekhane Ubuntu Linux |
| SSH | Nijer computer theke server er terminal e dhokar nirapod rasta |
| Docker image | App ar tar dorkari shob kichu ek packet e |
| Container | Oi packet ta jokhon cholche |
| Docker Compose | Container kibhabe cholbe ta ekta file e lekha, ek command e chalu |
| Volume | Je folder container muche gele o theke jay |
| Nginx | Dorja: domain dekhe request ta thik app er kache pathay |
| SSL certificate | `https` er tala |
| DNS | Domain naam theke server er IP khoje pawar khata |
| CI | Push korle code nije nije check howa |
| CD | Push korle nije nije live howa |
| systemd timer | Server er ghori: nirdishto shomoy por por kaj chalay |

**Kothay ki ache**

| Jinis | Server e kothay |
|---|---|
| Code | `~/customer/binibazar.com` |
| Password ar key | `~/customer/binibazar.com/.env`, GitHub e nei |
| App | container `binibazar`, shudhu server er vitore `127.0.0.1:3003` |
| Toiri kora choto chobi | volume `binibazar_pictures` |
| Nginx config | `/etc/nginx/sites-available/binibazar.com`, `/etc/nginx/snippets/binibazar-*.conf` |
| SSL certificate | `/etc/letsencrypt/live/binibazar.com/`, nije renew hoy |
| Auto deploy | `binibazar-deploy.timer` |
| Visitor log | `/var/log/nginx/binibazar.access.log` |

---

## 3. Prothom deploy, clone theke live

Ei kaj gula ekbar-i lage, ar ei server e hoye geche. Shekhar jonno ba notun server e jaoar jonno order moto lekha.

### Dhap 0: server e ja ja lage

Ei server e Docker, Nginx ar certbot age thekei chilo, tai ei command gula amader lageni. Notun Ubuntu server e lagbe:

```bash
# Docker ar Docker Compose install kore
curl -fsSL https://get.docker.com | sudo sh

# sudo chara docker chalanor onumoti. Er por logout kore abar login korte hoy
sudo usermod -aG docker $USER

# Nginx ar SSL certificate anar program
sudo apt update && sudo apt install -y nginx certbot
```

Cloud provider er firewall e port **80** ar **443** khola thakte hobe.

### Dhap 1: server e login

```bash
# -i mane kon key file diye dhukbe. "ubuntu" holo server er user
ssh -i <KEY_FILE> ubuntu@<SERVER_IP>
```

### Dhap 2: code ana

```bash
# Je folder e shob project thake sekhane jaoa
cd ~/customer

# GitHub theke puro code naamay. Shesher naam ta folder er naam
git clone https://github.com/mohinranait/Bini-Bazar.git binibazar.com

# Folder e dhoka. Baki command gula ekhan thekei
cd binibazar.com
```

Ekhane `npm install` lage na, Docker nijei kore.

### Dhap 3: `.env` file

`.env` GitHub e thake na, tai server e hate banate hoy.

```bash
# Er por je file banabo ta shudhu amar user porte parbe
umask 077

# File ta khule likha. Save: Ctrl+O, Enter. Ber howa: Ctrl+X
nano .env
```

```ini
# MongoDB Atlas er address
DATABASE_URL=...
# Login er gopon key. Apnar computer er .env er shathe hubohu ek hobe
JWT_SECRET=...
# Site er address, sheshe / hobe na
NEXT_PUBLIC_BASE_URL=https://binibazar.com
# Google login
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
```

### Dhap 4: Docker er file

Ei file gula repo tei ache, notun kore likhte hobe na.

**[Dockerfile](Dockerfile)**: app er packet (image) kibhabe banabe. `next.config.mjs` e `output: 'standalone'` thaka lage.

| Line | Ki kore |
|---|---|
| `FROM node:24-alpine` | Choto ekta Linux, vitore Node 24, eta diye shuru |
| `COPY package.json package-lock.json` | Age shudhu package er list ney. List na bodlale porer dhap abar korte hoy na, build taratari hoy |
| `RUN npm ci` | `package-lock.json` e ja lekha thik shei version install kore |
| `RUN --mount=type=secret ... npm run build` | Build kore. `.env` ta shudhu build er shomoy dhar dey, image e thake na |
| `COPY --from=builder ...` | Shesh image e shudhu chalanor file gula ney, tai image choto |
| `USER nextjs` | App root hishebe chole na, beshi nirapod |
| `CMD ["node", "server.js"]` | Container chalu hole ei command chole |

**[docker-compose.yml](docker-compose.yml)**: packet ta kibhabe cholbe.

| Line | Ki kore |
|---|---|
| `127.0.0.1:3003:3000` | Server er port 3003 theke container er 3000 e jay. `127.0.0.1` thakay baire theke shorashori dhoka jay na |
| `./.env:/app/.env:ro` | `.env` container ke dekhay. `ro` mane shudhu porte parbe |
| `pictures:/app/.next/cache/images` | Toiri kora chobi volume e rakhe, notun version eo thake |
| `restart: unless-stopped` | App crash korle ba server reboot hole nije chalu hoy |
| `healthcheck` | 30 second por por dekhe app uttor dey kina |
| `mem_limit: 2g` | 2 GB er beshi RAM nite dey na, jate onno site er khoti na hoy |

**[.dockerignore](.dockerignore)**: ja image e jabe na, jemon `.env`, `node_modules`.

### Dhap 5: build kore chalano

```bash
# docker-compose.yml e bhul ache kina dekhe. Kichu na dekhale thik ache
docker compose config -q

# Image banay. Prothom bar 3 minute er moto legechilo
docker compose build

# Container chalu kore. -d mane pichone cholbe, terminal bondho korleo thakbe
docker compose up -d

# Chalu ache kina. "Up ... (healthy)" dekhar kotha
docker ps --filter name=binibazar

# App nije ki bolche. Error thakle ekhane
docker logs --tail 50 binibazar

# Server er vitor theke site ta khule dekha. 200 mane thik
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3003
```

`curl` er option: `-s` chupchap, `-o /dev/null` page ta fele dey, `-w "%{http_code}"` shudhu number ta dekhay.

### Dhap 6: domain ke server e pathano (DNS)

Cloudflare → DNS e duita **A record**:

| Name | Value | Proxy |
|---|---|---|
| `binibazar.com` | server er IP | On (komla megh) |
| `www` | server er IP | On |

SSL/TLS mode: **Full (strict)**. Tate Cloudflare theke server porjonto rasta tao tala deya thake.

### Dhap 7: SSL certificate

Let's Encrypt free certificate dey, kintu age dekhe domain ta ashole apnar kina. Tar jonno `http` diye ekta check file porte chay. Ashol Nginx config certificate chara chole na, tai age ei choto config:

```bash
# Check file ei folder e ashbe
sudo mkdir -p /var/www/certbot

# "tee" lekha ta file e boshay. EOF theke EOF porjonto file er lekha
sudo tee /etc/nginx/sites-available/binibazar.com > /dev/null <<'EOF'
server {
    listen 80;
    server_name binibazar.com www.binibazar.com;
    location ^~ /.well-known/acme-challenge/ { root /var/www/certbot; default_type "text/plain"; }
    location / { return 503; }
}
EOF

# sites-available e file thake, sites-enabled e link dile chalu hoy
sudo ln -s /etc/nginx/sites-available/binibazar.com /etc/nginx/sites-enabled/

# Lekhay bhul ache kina. "test is successful" na ashle porer command deben na
sudo nginx -t

# Kono site bondho na kore notun config ney
sudo systemctl reload nginx

# Certificate ane. --deploy-hook: renew hole Nginx notun ta nije niye nebe
sudo certbot certonly --webroot -w /var/www/certbot \
  -d binibazar.com -d www.binibazar.com \
  --deploy-hook "systemctl reload nginx"
```

### Dhap 8: ashol Nginx config

```bash
# Repo theke config gula Nginx er folder e copy kore
sudo cp deploy/nginx/binibazar-*.conf /etc/nginx/snippets/
sudo cp deploy/nginx/binibazar.com.conf /etc/nginx/sites-available/binibazar.com

# Age test, thik thakle tobei reload (&& er mane eta)
sudo nginx -t && sudo systemctl reload nginx
```

| File | Ki kore |
|---|---|
| [binibazar.com.conf](deploy/nginx/binibazar.com.conf) | Port 80 ar 443, certificate, log, 20 MB porjonto upload |
| [binibazar-proxy.conf](deploy/nginx/binibazar-proxy.conf) | `http` ar `www` ke `https://binibazar.com` e pathay, baki shob container e |
| [binibazar-cloudflare.conf](deploy/nginx/binibazar-cloudflare.conf) | Cloudflare er piche ashol visitor er IP ta chine |

### Dhap 9: live check

```bash
# Site khulche kina. 200 ashar kotha
curl -s -o /dev/null -w "%{http_code}\n" https://binibazar.com

# http theke https e jacche kina. 301 ar https er address ashar kotha
curl -sI http://binibazar.com | grep -iE "^HTTP|^location"

# Certificate nije renew hote parbe kina test. Ashole renew kore na
sudo certbot renew --cert-name binibazar.com --dry-run --no-random-sleep-on-renew
```

---

## 4. CI/CD kibhabe banano hoyeche

GitHub server e dhoke na. **Server nije GitHub theke code ane.** Tai GitHub e server er kono key ba password rakhte hoy na.

| File | Kothay chole | Kaj |
|---|---|---|
| [.github/workflows/deploy.yml](.github/workflows/deploy.yml) | GitHub | CI: type check kore, ar `version.txt` dekhe live howa porjonto opekkha kore |
| [deploy/auto-deploy.sh](deploy/auto-deploy.sh) | Server | CD: code ane, build kore, live kore |
| [deploy/systemd/binibazar-deploy.timer](deploy/systemd/binibazar-deploy.timer) | Server | Protita minute e service ta chalay |
| [deploy/systemd/binibazar-deploy.service](deploy/systemd/binibazar-deploy.service) | Server | `auto-deploy.sh` chalay |

### `auto-deploy.sh` er vitore ki hoy

| Order | Command | Ki kore |
|---|---|---|
| 1 | `flock` | Ek shathe duita deploy cholte dey na |
| 2 | `git fetch origin main` | GitHub e notun commit ache kina dekhe. Na thakle ekhanei shesh |
| 3 | `df` | Disk e 10 GB khali na thakle theme jay |
| 4 | `git merge --ff-only` | Notun code boshay. Server e hate kichu bodlano thakle theme jay, muche fele na |
| 5 | `docker compose build` | Notun image banay. Purano site tokhono cholche |
| 6 | `docker tag ... binibazar:old` | Ager version ta "old" naam e rakhe |
| 7 | `docker compose up -d --wait` | Notun container chalu kore, healthy howa porjonto opekkha kore |
| 8 | `curl` | Home page khulche kina dekhe. Na khulle ager version firiye ane |
| 9 | `docker image prune` | Ei project er ar na laga purano image muche |

### Server e chalu korar command

```bash
# HTTPS er bodole SSH diye code ana, jate repo private holeo kaj kore.
# Server er SSH key age theke GitHub account e add kora chilo
git remote set-url origin git@github.com:mohinranait/Bini-Bazar.git

# GitHub server ke chine kina. "Hi mohinranait!" ashar kotha
ssh -T git@github.com

# Timer ar service er file server er jaygay copy kore
sudo cp deploy/systemd/binibazar-deploy.* /etc/systemd/system/

# systemd ke notun file gula porte bole
sudo systemctl daemon-reload

# Timer chalu kore. enable: reboot er por o cholbe. --now: ekhoni shuru
sudo systemctl enable --now binibazar-deploy.timer
```

Notun server e key na thakle: `ssh-keygen -t ed25519` diye banan, tarpor `cat ~/.ssh/id_ed25519.pub` er lekha ta GitHub repo → Settings → **Deploy keys** e boshan.

### Bondho ar chalu

```bash
# Auto deploy bondho. Push korleo server e kichu hobe na
sudo systemctl disable --now binibazar-deploy.timer

# Abar chalu
sudo systemctl enable --now binibazar-deploy.timer
```

---

## 5. Kichu bhul hole

Build fail korle ba notun version chalu na hole **ager version tai cholte thake**, customer er site thik thake.

### GitHub Actions lal

**Check the code** lal hole code e type bhul ache. Apnar computer e `npm run typecheck` chaliye thik kore abar push korun. Server build er shomoy o type check hoy, tai emon code live hoy na.

**Live on binibazar.com** lal hole server e dekhun:

```bash
ssh -i <KEY_FILE> ubuntu@<SERVER_IP>
cd ~/customer/binibazar.com

# Shesh deploy gular khobor. "LIVE:" mane hoyeche, "FAILED:" er pashe karon lekha thake
journalctl -u binibazar-deploy -t bash -n 50 --no-pager

# Eki commit abar cheshta. Fail kora commit nije theke ar cheshta hoy na
bash deploy/auto-deploy.sh again
```

### Ager version e ferot

Bhalo upay, apnar computer theke:

```bash
# Shesh commit er ulta ekta commit banay
git revert --no-edit HEAD

# Push korle ager obostha live hoy
git push origin main
```

Taratari dorkar hole, server e:

```bash
# "old" naam er ager version take abar main banay
docker tag binibazar:old binibazar

# Build na kore oi version chalu kore. Porer push porjonto eitai cholbe
docker compose up -d --no-build
```

---

## 6. `.env` bodlale

`.env` GitHub e nei, tai push korle eta bodlay na. Server e hate korte hoy:

```bash
cd ~/customer/binibazar.com
nano .env

# Container notun kore chalu kore, jate notun value pore
docker compose up -d --force-recreate
```

- `NEXT_PUBLIC_` diye shuru kichu bodlale shesh command er bodole `bash deploy/auto-deploy.sh again` din. Egula build er shomoy app er vitore lekha hoye jay.
- `JWT_SECRET` bodlaben na. Bodlale shob customer logout hoye jabe, ar admin e save kora login key pora jabe na.

---

## 7. Protidiner command

Server e, `~/customer/binibazar.com` folder theke:

| Command | Ki kore |
|---|---|
| `docker ps` | Kon kon container cholche |
| `docker logs --tail 50 binibazar` | App er shesh 50 line log |
| `docker logs -f binibazar` | Log live dekha. Ber howa: Ctrl+C |
| `docker compose restart` | App bondho kore abar chalu |
| `docker stats --no-stream` | Kon container koto RAM ar CPU nicche |
| `docker images binibazar` | Ekhonkar ar "old" version er image |
| `df -h /` | Disk koto khali |
| `systemctl list-timers binibazar-deploy.timer` | Auto deploy abar kokhon dekhbe |
| `journalctl -u binibazar-deploy -t bash -f` | Deploy live dekha. Ber howa: Ctrl+C |
| `git log --oneline -5` | Server e shesh 5 ta commit |
| `sudo nginx -t` | Nginx config thik ache kina |
| `sudo certbot certificates` | Certificate er meyad koto din |

```bash
# Kon page e visitor error peyeche, shesh 20 ta. $8 holo log er status number er ghor
sudo awk '$8 >= 400' /var/log/nginx/binibazar.access.log | tail -20
```

---

## 8. Je shomossha gula hoyechilo

| Shomossha | Karon | Shomadhan |
|---|---|---|
| SSH key file nicche na, "permissions are too open" | Windows e key file ta onno user o porte pare | Key ta nijer user folder er vitore rakha, jemon `C:\Users\<naam>\.ssh\` |
| `npm ci`: `Missing: ... from lock file` | Node 22 er npm ei `package-lock.json` ney na | Dockerfile e `node:24-alpine` |
| Kichu chobi 504 | Mul chobi 3 MB porjonto, 7 second e download hoy na | `src/components/shared/Picture.tsx` Cloudinary theke halka copy ane. Notun code e chobir jonno eita use korben |
| `certbot renew` atke thake | Nije theke 8 minute porjonto opekkha kore | Test er shomoy `--no-random-sleep-on-renew` |

---

## 9. Ki ki korben na

- Ei server e aro live project ache. Tader container, folder ar Nginx file e haat deben na.
- `docker system prune -a --volumes` na. Onno project er jinis o muche jete pare.
- `docker compose down -v` na. `-v` dile toiri kora chobi gula muche jay.
- Server e project er file hate bodlaben na, shudhu `.env`. Noile auto deploy theme jabe.
- `sudo nginx -t` chara Nginx reload korben na.
- `.env` kokhono GitHub e deben na. Ekbar gele commit muchleo purano history te theke jay, tokhon password bodlatei hoy.

---

## 10. Notun kono project deploy korte

Onno ekta Next.js project eki bhabe deploy korar order:

1. `next.config` e `output: 'standalone'` din.
2. `Dockerfile`, `.dockerignore`, `docker-compose.yml`, `deploy/` ar `.github/workflows/deploy.yml` copy korun.
3. Nicher jinis gula bodlan.
4. Section 3 er dhap 1 theke 9, tarpor section 4 er command.

| Ki bodlaben | Ekhane ache | Kothay |
|---|---|---|
| Project er naam | `binibazar` | Shob file e, ar file er naam eo |
| Domain | `binibazar.com` | Nginx config, `deploy.yml` |
| Port | `3003` | `docker-compose.yml`, `binibazar-proxy.conf`, `auto-deploy.sh` |
| Folder | `/home/ubuntu/customer/binibazar.com` | `binibazar-deploy.service` |
| `.env` er naam gula | `DATABASE_URL` ityadi | Server er `.env`, `docker-compose.yml` |

Port ta khali ache kina age dekhun:

```bash
# Kon port e ki cholche. Je number list e nei sheta khali
sudo ss -ltnp
```

---

## 11. Google ar Facebook login

| | Google | Facebook |
|---|---|---|
| Callback address | `https://binibazar.com/api/auth/social/google/callback` | `https://binibazar.com/api/auth/social/facebook/callback` |
| Obostha (29 Dec 2026) | Chalu | Meta te Business verification baki |

Facebook chalu korte: Meta for Developers → Bini Bazar → Publish → **Start Verification** → approve hole icon diye **Publish**. Tarpor server er `.env` e `FACEBOOK_APP_ID` ar `FACEBOOK_APP_SECRET` boshiye [section 6](#6-env-bodlale) er command din.
