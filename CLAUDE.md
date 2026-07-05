# CLAUDE.md — video-dashboard

@/Users/omersahin/Desktop/automations/FOUNDATION.md

> Üstteki import yüklenmediyse önce `/Users/omersahin/Desktop/automations/FOUNDATION.md` oku:
> paylaşılan altyapı, operasyon kuralları (approval-first, no-speculation, secret basma yok) orada.

## Bu proje nedir

n8n video-otomasyon sisteminin çıktılarını görsel inceleyen **iç üretim dashboard'u**
(VidRush-esintili). Detay: `README.md`. Statik bilgi orada; bu dosya ajan kuralları içindir.

## Ajan kuralları (bu repo'ya özel)

- **Read-only entegrasyon değişmezi:** adaptörler n8n/NocoDB/MinIO'ya yalnızca OKUR.
  Bu uygulamaya asla mevcut workflow/tablo/bucket'a yazan kod ekleme (kendi SQLite'ı `/data/app.db` hariç).
- **Secret'lar:** yalnızca Coolify env'de. Koda/log'a/istemciye asla sızdırma; `NEXT_PUBLIC_*` env yaratma.
- **Deploy akışı:** `git push origin main` → Coolify `video-dashboard` app'inde redeploy
  (uuid ve Pangolin id'leri: `automations/docs/reference-ids.md`). Deploy da approval-first'e tabidir.
- **Yeni niş eklemek:** `src/lib/adapters/` altına yeni adaptör yaz, `adapters/index.ts`'e ekle —
  UI'a dokunmak gerekmez. Timeline çıkarımı execution node çıktılarından yapılır; node adları
  değişirse adaptördeki `nodeItems(exec, "...")` çağrılarını güncelle.
- **n8n retention gerçeği:** execution verisi 14 günde silinir; adaptörler "storage-only"
  fallback'ine düşer. Bunu bug sanma.
- **Kategoriler sabittir** (kullanıcı kararı, VidRush'tan): Video, Text, Audio, Caption, Image,
  Animations, Transitions, Local, History. Değiştirmeden önce kullanıcıya sor.
- v1 kapsam dışı (bilerek yok): gerçek kesme/editleme, render tetikleme, BGM ekleme,
  prompt-first üretim ekranı. Eklemeden önce kullanıcı onayı şart.
