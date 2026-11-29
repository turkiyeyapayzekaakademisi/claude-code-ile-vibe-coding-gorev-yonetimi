# Görev Yönetimi Paneli

Eğitim amacıyla, adım adım geliştirilmiş Türkçe bir görev yönetimi uygulaması. Kullanıcılar e-posta ve şifreyle kayıt olup giriş yapar, kendi görevlerini ekler, düzenler, tamamlar ve siler. Her kullanıcı **yalnızca kendi görevlerini** görür.

Proje; Next.js, TypeScript, Tailwind CSS ve Supabase (PostgreSQL + Auth) ile yazılmıştır.

## Özellikler

- **Görevler:** başlık (zorunlu), açıklama (isteğe bağlı), öncelik (düşük / orta / yüksek) ve tamamlanma durumu.
- **İşlemler:** görev ekleme, düzenleme, tamamlandı / bekliyor olarak işaretleme, onay penceresiyle silme.
- **Filtreler:** Tümü / Bekleyen / Tamamlanan sekmeleri ve görev sayaçları.
- **Hesaplar:** e-posta + şifre ile kayıt, giriş ve çıkış.
- **Kullanılabilirlik:** 360 px telefondan masaüstüne kadar uyumlu tasarım, klavyeyle kullanım, boş / yükleniyor / hata durumları.

## Teknolojiler

| Teknoloji | Ne için kullanılıyor |
|---|---|
| [Next.js 16](https://nextjs.org) (App Router) + TypeScript | Arayüz ve API aynı projede |
| [Tailwind CSS 4](https://tailwindcss.com) | Responsive tasarım |
| Route Handlers (`/api/...`) | REST API (Server Actions kullanılmaz) |
| [Supabase](https://supabase.com) PostgreSQL | Veritabanı, satır bazlı güvenlik (RLS) |
| Supabase Auth + `@supabase/ssr` | Çerez tabanlı oturum yönetimi |
| [Vitest](https://vitest.dev) | Saf mantık için birim testleri |

## Hızlı başlangıç

### Gereksinimler

- Node.js **20.9** veya üzeri
- Ücretsiz bir [Supabase](https://supabase.com) hesabı ve projesi

### 1. Projeyi indir ve bağımlılıkları kur

```bash
git clone https://github.com/turkiyeyapayzekaakademisi/claude-code-ile-vibe-coding-gorev-yonetimi.git
cd claude-code-ile-vibe-coding-gorev-yonetimi
npm install
```

### 2. Ortam değişkenlerini ayarla

```bash
cp .env.example .env.local
```

`.env.local` dosyasını Supabase panelindeki değerlerle doldur (**Project Settings → API Keys**):

```env
NEXT_PUBLIC_SUPABASE_URL=https://<proje-kimligin>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

> ⚠️ Buraya yalnızca **publishable** (herkese açık) anahtarı yaz. `secret` / `service_role` anahtarını asla kullanma: bu anahtar güvenlik kurallarını (RLS) devre dışı bırakır. `.env.local` dosyası `.gitignore` sayesinde git'e girmez.

### 3. Veritabanını hazırla

Supabase panelinde **SQL Editor**'ü aç ve aşağıdaki dosyaları **sırayla** çalıştır:

1. [`supabase/migrations/20261126000000_create_tasks.sql`](supabase/migrations/20261126000000_create_tasks.sql): `tasks` tablosunu ve kısıtlarını oluşturur.
2. [`supabase/migrations/20261126120000_add_task_owner.sql`](supabase/migrations/20261126120000_add_task_owner.sql): görevlere sahip (`user_id`) ekler ve RLS politikalarını açar.

> `supabase/seed.sql` yalnızca eski bir eğitim aşaması (Aşama 3) içindir; ikinci migration'dan sonra çalışmaz, atlayabilirsin.

### 4. Supabase Auth ayarları

**Authentication → Sign In / Providers → Email** bölümünde:

- **Confirm email:** kapalı (geliştirmede kayıt olunca hemen oturum açılır; canlıya çıkmadan önce açılmalı).
- **Minimum şifre uzunluğu:** 8.

### 5. Uygulamayı çalıştır

```bash
npm run dev
```

Tarayıcıda [http://localhost:3000](http://localhost:3000) adresini aç. Oturumun yoksa otomatik olarak `/giris` sayfasına yönlendirilirsin; yeni hesap için `/kayit` sayfasını kullan.

## Komutlar

| Komut | Açıklama |
|---|---|
| `npm run dev` | Geliştirme sunucusunu başlatır |
| `npm run build` | Üretim derlemesi oluşturur |
| `npm run start` | Derlenmiş uygulamayı çalıştırır |
| `npm run lint` | ESLint kontrolü |
| `npm run typecheck` | TypeScript tip kontrolü |
| `npm run test` | Vitest birim testlerini bir kez çalıştırır |

Tek bir test dosyasını çalıştırmak için: `npx vitest run src/lib/validation.test.ts`

## Proje yapısı

```
src/
  app/
    page.tsx                 # Görev paneli (oturum gerekir)
    giris/page.tsx           # Giriş sayfası
    kayit/page.tsx           # Kayıt sayfası
    api/auth/kayit|giris|cikis/route.ts   # Oturum işlemleri
    api/tasks/route.ts       # GET (liste), POST (ekle)
    api/tasks/[id]/route.ts  # PATCH (güncelle), DELETE (sil)
  components/                # TaskList, TaskItem, TaskForm, FilterTabs, ConfirmDialog...
  lib/
    types.ts                 # Ortak tipler (Task, Priority)
    validation.ts            # Sunucu tarafı girdi doğrulama
    tasks-store.ts           # Veri erişim katmanı (Supabase)
    supabase/                # Sunucu tarafı Supabase istemcisi
    *.test.ts                # Birim testleri
  proxy.ts                   # Oturum yenileme ve sayfa yönlendirmesi
supabase/migrations/         # SQL şeması ve RLS politikaları
```

## API

Tüm uç noktalar JSON döner ve oturum ister. Hata biçimi: `{ "error": "mesaj" }`.

| İstek | Gövde | Yanıt |
|---|---|---|
| `GET /api/tasks?status=all\|pending\|completed` | — | `200` görev listesi (yeniden eskiye) |
| `POST /api/tasks` | `{ title, description?, priority }` | `201` oluşturulan görev |
| `PATCH /api/tasks/:id` | `{ title?, description?, priority?, completed? }` | `200` güncellenen görev |
| `DELETE /api/tasks/:id` | — | `204` |

**Durum kodları:** `400` geçersiz girdi · `401` oturum yok · `404` görev yok **veya başka bir kullanıcıya ait** (başkasının görevinin varlığı bile sızdırılmaz).

**Veri kuralları:** başlık 1–120 karakter, açıklama en fazla 1000 karakter, öncelik `low` / `medium` / `high` (API'de zorunlu; veritabanı varsayılanı `medium`). Bu kurallar hem API'de hem veritabanında (CHECK kısıtları) uygulanır.

## Güvenlik

Kullanıcı verisi birbirinden bağımsız **iki katmanda** korunur:

1. **API katmanı:** her istek `supabase.auth.getUser()` ile doğrulanır. `user_id` istemciden alınmaz, oturumdan türetilir. `PATCH` yalnızca izin verilen alanları kabul eder.
2. **Veritabanı katmanı (RLS):** `tasks` tablosunda okuma, ekleme, güncelleme ve silme yalnızca `user_id = auth.uid()` olan satırlarda çalışır. API'de bir hata olsa bile veritabanı başkasının verisini vermez.

Ek olarak:

- Oturum yalnızca sunucuda, `httpOnly` çerezle yönetilir; tarayıcıda Supabase istemcisi yoktur.
- `service_role` anahtarı hiçbir yerde kullanılmaz.
- Sayfa yönlendirmesi (`proxy.ts`) yalnızca kullanıcı deneyimi içindir; asıl koruma API ve RLS'tedir.

## Geliştirme süreci

Proje, her aşama bir öncekinin üzerine kurularak dört aşamada geliştirildi:

1. **Frontend:** arayüz ve bileşenler; veri tarayıcının `localStorage`'ında.
2. **Backend / API:** Route Handler'lar, girdi doğrulama, bellek içi depo.
3. **Veritabanı:** Supabase'e geçiş; API sözleşmesi ve arayüz değişmedi.
4. **Kimlik doğrulama ve yetkilendirme:** giriş / kayıt, API yetkilendirmesi ve RLS.

Ayrıntılı plan [PLAN.md](PLAN.md), geliştirme kuralları [CLAUDE.md](CLAUDE.md) dosyasındadır.

## Kapsam dışı

Bu proje bilinçli olarak sade tutuldu. Şunlar **yoktur**: son tarih, etiket / kategori, arama, sürükle-bırak, paylaşım, sosyal giriş, şifre sıfırlama, bildirim, çoklu dil, koyu tema ve canlı ortama dağıtım.
