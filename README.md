# video-dashboard — İç Üretim Dashboard'u

n8n video-otomasyon sisteminin (pov-guy, Past Tense/Vector Style, Real) çıktılarının
**görsel olarak incelendiği**, VidRush-esintili iç üretim aracı. Prompt-first üretici
değil; landing page değil — ilk ekran dashboard'un kendisi.

- **Canlı adres:** https://video.n8n-omersahin.cfd (Pangolin Not Protected + uygulamanın kendi login'i)
- **Deploy:** Coolify app `video-dashboard` (dockerfile build, host port **8099** → container 3000, volume `/data`)
- **Repo:** github.com/omersahinf/video-dashboard

## Ne yapar

1. **Dashboard** — üç zincirin son çalışmaları/çıktıları: durum, zaman, workflow, çıktı tipi, önizleme.
2. **Proje detay** — ortada video önizleme, sağda **inspector** (kaynak, gate skoru, `seen`, süre, MinIO linki),
   altta **çok katmanlı timeline**: Script blokları · Klipler · Narration waveform · Music (boş placeholder) · Captions (Groq kelime-seviyesi).
   Klik-to-seek; blok seç → inspector; **"Save as skill"** ve **"Flag issue"** aksiyonları.
3. **Skill kütüphanesi** — sol ray kategorileri: Video, Text, Audio, Caption, Image, Animations, Transitions, Local, History.
   Sistem dokümanlarından damıtılmış seed skill'ler + timeline'dan kaydedilen yeni skill'ler (SQLite `/data/app.db`).
   Video kategorisi ayrıca canlı Remotion `/catalog` recipe'lerini gösterir.
4. **Local** — MinIO bucket gezgini (pov-guy, vector-style, real-broll) + önizleme.
5. **History** — son n8n execution'ları (14 günlük retention).

## Veri kaynakları (tamamı READ-ONLY)

| Kaynak | Ne için |
|---|---|
| n8n API (`/api/v1/executions?includeData=true`) | Timeline zamanlaması: Real beat'leri (`Build Segment Jobs`), pov-guy section'ları (`Split Out`), Groq kelime haritaları |
| NocoDB (`POV videos` Channel Sheet, `Vector Style` base) | Proje listesi + durum |
| MinIO (public-read, anonim ListObjectsV2) | Asset ağaçları, medya URL'leri — secret taşımaz |
| Remotion `/catalog` | Canlı recipe kataloğu (Video kütüphanesi) |

Önemli: n8n execution verisi 14 günde silinir → eski projeler "storage-only" (zamanlamasız) görünür; bu bilinçli fallback'tir.

## Mimari

Next.js 15 (App Router, TS) tek container. API route'ları server-side proxy'dir — `N8N_API_KEY`/`NOCODB_API_KEY`
yalnızca sunucuda kalır, tarayıcıya gitmez. Auth: env'den tek admin kullanıcı + HMAC-imzalı session cookie.
Skill/flag deposu: better-sqlite3, `/data/app.db` (volume, redeploy'da kalıcı).

```
src/lib/adapters/   real.ts · povguy.ts · pasttense.ts  (kaynak adaptörleri — yeni niş = yeni adaptör)
src/lib/            n8n.ts · nocodb.ts · minio.ts · remotion.ts · db.ts · auth.ts · seeds.ts
src/app/api/        projects · skills · flags · minio · history · catalog · login/logout/health
src/components/     Timeline · Waveform (wavesurfer) · Sidebar · SaveSkillModal
```

## Env değişkenleri (Coolify'da tanımlı; değer yazmayın)

`N8N_API_URL, N8N_API_KEY, NOCODB_URL, NOCODB_API_KEY, MINIO_PUBLIC_URL, REMOTION_URL,
DASH_ADMIN_EMAIL, DASH_ADMIN_PASSWORD, SESSION_SECRET, DATA_DIR(=/data)`

## Lokal geliştirme

```sh
npm install
cp .env.example .env.local   # değerleri automations/.env'den doldur
npm run dev                  # http://localhost:3050
```

## Kurallar

- Bu uygulama mevcut n8n workflow'larına / NocoDB'ye / MinIO'ya **asla yazmaz** (kendi SQLite'ı hariç).
- Ana otomasyon projesinin kuralları geçerli: approval-first, secret basma yok. Bkz. `~/Desktop/automations/CLAUDE.md`.
