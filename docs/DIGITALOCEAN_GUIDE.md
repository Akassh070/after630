# DigitalOcean par After630 chalane ki guide

Abhi server sirf bani-banayi files bhejta hai. Payment ke liye wahan Next.js ka
Node server chalna zaroori hai.

**Tareeka:** purani site ko chhede bina nayi site pehle `test.after630.club` par
chalayenge. Wahan payment test hoga. Sab sahi nikla, tabhi `after630.club` badlega.

| Hissa | Kab | Purani site par asar |
|---|---|---|
| A. Server dekhna aur taiyaar karna | Abhi | Nahi |
| B. Test site | Abhi (KYC ka intezaar nahi) | Nahi |
| C. Live karna | KYC aur live keys ke baad | Haan, yahin badlegi |
| D. Roz ka kaam | Live ke baad | |

**Dhyan rahe**

- `admin-panel` branch (isme payment aur panel dono hain) ko `main` mein merge **mat karna** jab tak hissa C na aaye.
  `main` par push hote hi site update hoti hai, aur purana setup naya code nahi chala payega.
- Keys, password aur `.env.local` kisi chat, screenshot ya GitHub par mat daalna.
  GitHub repo **public** hai.
- Commands Ubuntu ke hain. `#` wali line sirf samjhane ke liye hai.

---

## A. Server dekhna aur taiyaar karna

### A1. Backup lo

DigitalOcean → Droplets → apna droplet → **Snapshots** ya **Backups** → snapshot lo.
Kuch bigda to isi se wapas aa sakte hain. Snapshot ka chhota kharcha lagta hai.

### A2. Server mein jao

```bash
ssh root@SERVER_IP
```

`SERVER_IP` droplet ke page par upar likha hota hai. Terminal na chale to usi page
par **Access → Launch Droplet Console** hai.

### A3. Dekho abhi kya chal raha hai

Ye commands kuch badalti nahi, sirf dikhati hain:

```bash
lsb_release -ds; free -h; df -h /; node -v
ss -ltnp
systemctl list-units --type=service --state=running --no-pager
command -v pm2 && pm2 list
ls -l /etc/nginx/sites-enabled/
grep -rnE "server_name|proxy_pass|root |listen" /etc/nginx/sites-enabled/
certbot certificates
crontab -l
```

Live site ke jawab dekhkar lagta hai ki nginx ke peeche pehle se ek Node program
(`serve`) chal raha hai. Ye andaza hai, upar ka output ise pakka karega. **Ye output mujhe bhej
do**, taaki hissa C ki exact line bata sakun. Bhejne se pehle dekh lo ki koi password na ho.

Ye bhi yaad karo ya dhoondho: `main` par push karne se server kaise update hota hai?
(GitHub webhook, koi script, ya haath se.) C5 mein ise badalna hoga.

### A4. RAM

`free -h` mein **total** dekho. 2 GB se kam ho to build beech mein ruk sakti hai.
Tab 2 GB swap jodo (pehle `swapon --show` chalao; kuch dikhe to swap pehle se hai):

```bash
fallocate -l 2G /swapfile
chmod 600 /swapfile
mkswap /swapfile
swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
```

Phir bhi build ruke to droplet ko 2 GB RAM par resize karo.

### A5. Node 24

`node -v` mein `v24` dikhe to ye chhod do. Purana Node ho to pehle mujhe output
dikhao, kyunki Node badalne se server ki doosri cheezon par asar pad sakta hai.

```bash
curl -fsSL https://deb.nodesource.com/setup_24.x -o /tmp/nodesource.sh
bash /tmp/nodesource.sh
apt install -y nodejs git
node -v
```

### A6. Alag user aur folder

Site ko root se nahi chalate.

```bash
adduser --system --group --home /srv/after630 --shell /bin/bash after630
mkdir -p /etc/after630
echo 'PORT=3101' > /etc/after630/test.conf
echo 'PORT=3100' > /etc/after630/live.conf
ss -ltnp | grep -E ':(3100|3101)\b'    # kuch nahi dikhna chahiye
```

Port pehle se kisi aur ka ho to doosra number lo, aur aage nginx mein bhi wahi likho.

---

## B. Test site

### B1. Code GitHub par

Server GitHub se code leta hai. Payment aur admin panel ka code
`admin-panel` branch mein hai, isliye pehle use push karna hoga. `main` ko nahi chhedna.

```bash
cd /srv/after630
sudo -u after630 git clone -b admin-panel https://github.com/Akassh070/after630.git test
```

### B2. Test ki settings

```bash
openssl rand -hex 32          # ye lamba text PAYMENTS_CRON_SECRET mein jayega
sudo -u after630 nano /srv/after630/test/.env.local
chmod 600 /srv/after630/test/.env.local
```

File mein ye likho. Khaali jagah ki values apne laptop ki `.env.local` se lo:

```ini
AFTER630_TRIP_SOURCE=qa
NEXT_PUBLIC_SITE_URL=https://test.after630.club
NEXT_PUBLIC_ALLOW_INDEXING=false
NEXT_PUBLIC_META_PIXEL_ID=disabled
NEXT_PUBLIC_GA_MEASUREMENT_ID=disabled

CASHFREE_ENV=sandbox
CASHFREE_CLIENT_ID=
CASHFREE_CLIENT_SECRET=
MONGODB_URI=
MONGODB_DB=after630_payments_test
PAYMENTS_BASE_URL=https://test.after630.club
PAYMENTS_CRON_SECRET=

# Panel se photo aur video upload ke liye
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

nano mein save: `Ctrl+O`, Enter, `Ctrl+X`.

### B3. MongoDB Atlas mein server ka IP

Atlas → **Network Access** → **Add IP Address** → `SERVER_IP` daalo. Ye chhoot gaya to
Pay dabane par error aayega, aur build bhi ruk jayegi (events database se aate hain).

### B4. Service banao

Isse site band hone par khud chalu hoti hai, server restart ke baad bhi.

```bash
cat > /etc/systemd/system/after630@.service <<'UNIT'
[Unit]
Description=After630 website (%i)
After=network-online.target
Wants=network-online.target

[Service]
User=after630
WorkingDirectory=/srv/after630/%i
Environment=NODE_ENV=production
EnvironmentFile=/etc/after630/%i.conf
ExecStart=/usr/bin/node node_modules/next/dist/bin/next start -H 127.0.0.1 -p ${PORT}
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
```

`which node` agar `/usr/bin/node` ke alawa kuch dikhaye to `ExecStart` mein wahi path likho.

### B5. Update script banao

Naya code laane, build karne aur chalu karne ka ek hi command. Build fail hui to
script wahin ruk jati hai.

```bash
cat > /usr/local/bin/after630-deploy <<'SCRIPT'
#!/bin/bash
# Usage: after630-deploy test|live
set -euo pipefail
site="${1:-}"
[[ "$site" == test || "$site" == live ]] || { echo "Usage: after630-deploy test|live"; exit 1; }
cd "/srv/after630/$site"
run() { sudo -u after630 env HOME=/srv/after630 MONGOMS_DISABLE_POSTINSTALL=1 "$@"; }
run git pull --ff-only
run npm ci
run npm run build
systemctl restart "after630@$site"
sleep 4
systemctl is-active "after630@$site"
SCRIPT
chmod +x /usr/local/bin/after630-deploy

after630-deploy test
systemctl enable after630@test
curl -I http://127.0.0.1:3101      # "200 OK" aana chahiye
```

### B6. Address aur https

1. DigitalOcean → **Networking → Domains → after630.club** → naya **A record**:
   hostname `test`, value aapka droplet.
2. nginx:

```bash
cat > /etc/nginx/sites-available/after630-test <<'NGINX'
server {
    listen 80;
    server_name test.after630.club;

    location / {
        proxy_pass http://127.0.0.1:3101;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 60s;
    }
}
NGINX
ln -s /etc/nginx/sites-available/after630-test /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
certbot --nginx -d test.after630.club
```

`nginx -t` mein error aaye to reload mat karo, error mujhe bhej do. `certbot` na mile to
`apt install -y certbot python3-certbot-nginx`.

`X-Forwarded-For` wali line zaroori hai. Iske bina site sabko ek hi visitor samjhegi aur
kuch bookings ke baad sabko rok degi.

### B7. Har 5 minute ka kaam

Jo customer payment karke page band kar de, uski booking ye pakki karta hai. Atke hue
automatic refund bhi yahi dobara bhejta hai.

```bash
cat > /usr/local/bin/after630-reconcile <<'SCRIPT'
#!/bin/bash
# Usage: after630-reconcile test|live
set -euo pipefail
site="$1"
secret=$(sed -n 's/^PAYMENTS_CRON_SECRET=//p' "/srv/after630/$site/.env.local")
port=$(sed -n 's/^PORT=//p' "/etc/after630/$site.conf")
curl -fsS -m 120 -X POST -H "Authorization: Bearer $secret" "http://127.0.0.1:$port/api/payments/reconcile"
SCRIPT
chmod +x /usr/local/bin/after630-reconcile

after630-reconcile test
echo '*/5 * * * * root /usr/local/bin/after630-reconcile test 2>&1 >/dev/null | logger -t after630-cron' > /etc/cron.d/after630-test
```

`.env.local` mein secret ke aage-peeche quotes (`"`) mat lagana. Command `{...}` jaisa jawab de to theek hai. `401` matlab secret galat, `503` matlab
settings ya MongoDB mein dikkat.

### B8. Test karo

Phone aur laptop dono se kholo. Test event list mein nahi dikhta, seedha link se khulta hai:

- Event: `https://test.after630.club/events/qa-pay-event`
- Trip: `https://test.after630.club/trips/qa-published-trip` (14 March 2027 wali date chuno)

- [ ] Test event: payment success → "Your seat is confirmed"
- [ ] Payment fail → "Payment not completed", phir dobara try
- [ ] Payment karke page turant band karo → 5 minute mein MongoDB mein booking `paid`
- [ ] Test trip ka payment
- [ ] WhatsApp button
- [ ] Cashfree dashboard (Test) mein webhook ka jawab `200`
- [ ] `https://test.after630.club/admin` par login, phir panel se ek test booking ka refund
- [ ] iPhone aur Android se panel mein ek photo upload (iPhone ki HEIC photo bhi)

Webhook ka address site har order ke saath khud bhejti hai:
`https://test.after630.club/api/payments/webhook`.

Test site koi bhi khol sakta hai, par wahan asli paisa nahi lagta. Kaam hone ke baad band
karne ke liye: `systemctl disable --now after630@test` aur `rm /etc/cron.d/after630-test`.

---

## C. Live karna

### C1. Pehle ye ho chuka ho

- [ ] B8 ke saare test pass
- [ ] Cashfree KYC approve, live keys mil gayi
- [ ] Cashfree mein `https://after630.club` whitelist
- [ ] Terms, Privacy aur Refund pages aapne padh liye
- [ ] Panel ke liye naya mazboot password soch liya (kam se kam 12 letters, laptop wala nahi)

### C2. Live folder

```bash
cd /srv/after630
sudo -u after630 git clone -b admin-panel https://github.com/Akassh070/after630.git live
sudo -u after630 nano /srv/after630/live/.env.local
chmod 600 /srv/after630/live/.env.local
```

```ini
CASHFREE_ENV=production
CASHFREE_CLIENT_ID=
CASHFREE_CLIENT_SECRET=
MONGODB_URI=
MONGODB_DB=after630_payments
PAYMENTS_BASE_URL=https://after630.club
PAYMENTS_CRON_SECRET=

# Panel se photo aur video upload ke liye
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

- Live database ka naam test se **alag** hai. `PAYMENTS_CRON_SECRET` bhi naya banao.
- `AFTER630_TRIP_SOURCE` yahan **mat** likhna, warna test wale trips live dikh jayenge.

```bash
after630-deploy live
systemctl enable after630@live
curl -I http://127.0.0.1:3100
```

Ab live panel ka login banao. Naam aur naya password yahin type karna hai:

```bash
cd /srv/after630/live && sudo -u after630 env HOME=/srv/after630 npm run admin:password
```

Live database naya hai: isme code wale events aur website ka text khud aa jayega, par
laptop ya test site ke panel mein kiye badlav **nahi** aayenge.

Customers abhi bhi purani site dekh rahe hain.

### C3. Site badlo

```bash
cp -a /etc/nginx/sites-available /root/nginx-backup-$(date +%F)
```

`after630.club` wali nginx file mein `location /` ke andar ka hissa B6 jaisa karo, par port
`3100` ke saath. Certificate wali lines mat chhedna. Exact file A3 ke output se pata chalegi.

```bash
nginx -t && systemctl reload nginx
echo '*/5 * * * * root /usr/local/bin/after630-reconcile live 2>&1 >/dev/null | logger -t after630-cron' > /etc/cron.d/after630-live
```

### C4. Turant check karo

- [ ] `https://after630.club` aur sabhi pages khul rahe hain, kahin "[QA]" nahi likha
- [ ] `https://after630.club/admin` par login ho raha hai
- [ ] Panel mein asli event banao (sahi seats, price, age), “See how it looks” se dekho, phir “Put on website”
- [ ] Ek **asli** payment khud karo, phir panel → Bookings → us booking se refund karo
- [ ] `after630-reconcile live` sahi jawab de raha hai

Sirf refund karne se seat wapas nahi khulti. Seat kholni ho to booking mein pehle seat cancel karo, phir refund.
Cashfree dashboard se refund mat karna, panel ko uska pata nahi chalega.

**Kuch galat lage to purani site wapas lao:** `/root/nginx-backup-...` se nginx ki purani
file wapas copy karo, phir `nginx -t && systemctl reload nginx`. Isliye purane program ko
kuch din chalne do.

### C5. Aakhir mein

1. `main` se purana auto-update band karo (A3 mein jo mila tha).
2. `admin-panel` ko `main` mein merge karo.
3. Live folder ko `main` par lao:
   `cd /srv/after630/live && sudo -u after630 git fetch && sudo -u after630 git switch main`
4. `after630-deploy live`

---

## D. Roz ka kaam

| Kaam | Command |
|---|---|
| Site update karna | `after630-deploy live` |
| Site chal rahi hai? | `systemctl status after630@live` |
| Site ke errors | `journalctl -u after630@live -n 100` |
| Har 5 minute wale kaam ke errors | `journalctl -t after630-cron -n 50` |
| Backup ke errors | `journalctl -t after630-backup -n 20` |
| Restart | `systemctl restart after630@live` |

- Event, trip, FAQ, WhatsApp number, photos: sab `https://after630.club/admin` se. Iske liye update nahi chalana.
- Event khatam hone par wo khud "Completed" hota hai. Panel ka Home photos jodne ki yaad dilayega.
- Password bhool gaye to C2 wala `npm run admin:password` dobara chalao.
- Update ke dauran 1–2 minute kuch pages atak sakte hain. Raat ko karna behtar hai.
- `NEXT_PUBLIC_` wali setting badli to `after630-deploy` chalao. Baaki ke liye restart kaafi hai.
- Ek site ka ek hi server chalao. Payment ki limit usi ki memory mein ginti hai.

### D1. Roz ka backup

Raat 3 baje poora database ek file mein save hota hai. Pichle 14 din ki files rehti hain.

```bash
cat > /usr/local/bin/after630-backup <<'SCRIPT'
#!/bin/bash
# Usage: after630-backup test|live
set -euo pipefail
cd "/srv/after630/$1"
sudo -u after630 env HOME=/srv/after630 npm run --silent backup -- "/srv/after630/backups/$1"
SCRIPT
chmod +x /usr/local/bin/after630-backup

after630-backup live       # "Saved ..." dikhna chahiye
echo '0 3 * * * root /usr/local/bin/after630-backup live 2>&1 >/dev/null | logger -t after630-backup' > /etc/cron.d/after630-backup
```

Server ka time UTC ho to `0 3` ki jagah `30 21` likho (India mein raat 3 baje).
`timedatectl` se pata chalega.

**Hafte mein ek baar file server ke bahar rakho**, warna server gaya to backup bhi gaya.
Ye command apne laptop par chalao:

```bash
mkdir -p ~/after630-backups && chmod 700 ~/after630-backups
scp -p 'root@SERVER_IP:/srv/after630/backups/live/*' ~/after630-backups/
```

File mein customers ke naam aur number hain. GitHub, WhatsApp ya kisi khuli jagah par mat daalna.

### D2. Backup wapas lana

Restore hamesha **naye, khaali** database mein hota hai. Purana kuch nahi mitta.

```bash
cd /srv/after630/live
ls /srv/after630/backups/live
sudo -u after630 env HOME=/srv/after630 MONGODB_DB=after630_restored npm run restore -- /srv/after630/backups/live/FILE.jsonl.gz
```

"Done" aaye to `.env.local` mein `MONGODB_DB=after630_restored` karo aur `after630-deploy live`
chalao. Backup ke baad jo online payments aaye the wo Cashfree dashboard mein milenge, unhe panel mein
haath se jodna hoga. Restore ke baad ek baar `npm run admin:password` bhi chala sakte ho.

## Dikkat aaye to

| Kya dikhe | Kya dekho |
|---|---|
| `502 Bad Gateway` | `systemctl status after630@live`; aksar build adhoori hai |
| Build "Killed" | RAM kam hai, A4 dekho |
| Panel mein photo upload nahi hota | `.env.local` mein `CLOUDINARY_*` keys |
| Pay online button nahi dikhta | Panel mein "People can pay online", date aur payment ki saari settings |
| Pay dabane par error | Atlas ka IP (B3), phir `journalctl` |
| Cashfree domain ka error | Domain whitelist, aur keys usi account ki hon |
| "Too many tries" sabko | nginx ki `X-Forwarded-For` line |

## Kahan se

- Next.js self-hosting: `node_modules/next/dist/docs/01-app/02-guides/self-hosting.md`
- [Cashfree go-live checklist](https://www.cashfree.com/docs/payments/online/go-live/checklist) aur
  [domain whitelist](https://www.cashfree.com/docs/payments/online/go-live/whitelist)
- [DigitalOcean droplet resize](https://docs.digitalocean.com/products/droplets/how-to/resize/)
