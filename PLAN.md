# Görev Yönetimi Uygulaması — Eğitim Odaklı Geliştirme Planı

## 1. Bağlam
Eğitim kapsamında sıfırdan, aşamalı geliştirilecek Türkçe bir görev yönetimi paneli. Önce planlama ve proje kuralları (Aşama 0) tamamlanır; ardından uygulama geliştirme dört aşamada ilerler: **1 Frontend → 2 Backend ve API → 3 Veritabanı → 4 Kimlik doğrulama ve yetkilendirme**. Bu belge yalnızca plandır; kod, paket kurulumu veya harici servis işlemi yapılmaz.

## 2. Ürün kapsamı
**Kapsam içi**
- Görev: başlık (zorunlu), açıklama (isteğe bağlı), öncelik (düşük/orta/yüksek), tamamlanma durumu.
- Ekleme, düzenleme, silme (onaylı), tamamlandı/bekliyor işaretleme.
- Filtreler: Tümü / Bekleyen / Tamamlanan (+ sayaç).
- Responsive, Türkçe arayüz; boş durum, yükleniyor ve hata durumları.
- Son aşama: e-posta + şifre ile kayıt/giriş/çıkış; her kullanıcı yalnızca kendi görevlerini görür.

**Kapsam dışı (bilinçli):** son tarih, etiket/kategori, arama, sürükle-bırak, paylaşım, sosyal giriş, şifre sıfırlama, bildirim, çoklu dil, koyu tema, dağıtım, otomatik test altyapısı.

## 3. Kullanıcı akışı
1. (Aşama 4 sonrası) Oturumsuz kullanıcı → `/giris`; yeni kullanıcı → `/kayit`; başarılı girişte `/` panel.
2. Panel: görev listesi + filtre sekmeleri + "Yeni görev" butonu.
3. Ekle/Düzenle: form (başlık, açıklama, öncelik) → kaydet → liste güncellenir.
4. Checkbox ile tamamla/geri al; çöp ikonu → onay → sil.
5. Çıkış → `/giris`.

## 4. Teknoloji ve gerekçe
| Seçim | Gerekçe |
|---|---|
| Next.js (App Router) + TypeScript | İstenen yığın; ön yüz ve API tek projede; tip güvenliği. |
| Tailwind CSS | Ek UI kütüphanesi gerekmeden hızlı, responsive arayüz. |
| Route Handlers (`/api/tasks`) | Eğitimde "API" kavramını görünür kılar; Server Actions kullanılmaz. |
| Supabase PostgreSQL | Yönetilen Postgres, RLS ile satır bazlı güvenlik. |
| Supabase Auth + `@supabase/ssr` | E-posta/şifre hazır; çerez tabanlı oturum App Router ile uyumlu. |
| Zod (yalnızca Aşama 2'de eklenir) | Tek ek bağımlılık; sunucuda girdi doğrulama. |

Bağımlılıklar: next, react, tailwindcss, typescript, `@supabase/supabase-js`, `@supabase/ssr`, zod. Başka yok.

## 5. Klasör yapısı
```
CLAUDE.md                     # Aşama 0: proje kuralları
src/
  app/
    layout.tsx, globals.css
    page.tsx                  # panel (Aşama 4'te korumalı)
    giris/page.tsx            # (Aşama 4)
    kayit/page.tsx            # (Aşama 4)
    api/tasks/route.ts        # GET (liste), POST (ekle)           (Aşama 2)
    api/tasks/[id]/route.ts   # PATCH (düzenle/durum), DELETE      (Aşama 2)
  components/
    TaskList.tsx, TaskItem.tsx, TaskForm.tsx,
    FilterTabs.tsx, EmptyState.tsx, ConfirmDialog.tsx             (Aşama 1)
  lib/
    types.ts                  # Task, Priority
    validation.ts             # zod şemaları                      (Aşama 2)
    tasks-store.ts            # Aşama 1: localStorage, 2: bellek içi, 3: Supabase
    supabase/server.ts, client.ts                                 (Aşama 3-4)
  middleware.ts               # oturum yenileme + yönlendirme     (Aşama 4)
supabase/migrations/          # SQL şeması ve RLS politikaları    (Aşama 3-4)
.env.local                    # git'e girmez: SUPABASE_URL, ANON_KEY
```

## 6. Veri modeli (`public.tasks`)
| Sütun | Tip | Not |
|---|---|---|
| id | uuid PK, default `gen_random_uuid()` | |
| user_id | uuid NOT NULL, FK → `auth.users(id)` ON DELETE CASCADE, default `auth.uid()` | Aşama 4'te eklenir |
| title | text NOT NULL, CHECK 1–120 karakter | |
| description | text NULL, CHECK ≤ 1000 | |
| priority | text NOT NULL default 'medium', CHECK in (low, medium, high) | |
| completed | boolean NOT NULL default false | |
| created_at / updated_at | timestamptz default now() (updated_at trigger ile) | |

İndeks: `(user_id, completed, created_at desc)` (Aşama 4).

## 7. API tasarımı
Tümü JSON; hata biçimi `{ "error": "mesaj" }`.
- `GET /api/tasks?status=all|pending|completed` → 200 `Task[]` (yeniden eskiye).
- `POST /api/tasks` `{title, description?, priority}` → 201 `Task`; 400 doğrulama hatası.
- `PATCH /api/tasks/:id` `{title?, description?, priority?, completed?}` → 200 `Task`; 404 yoksa/başkasınınsa.
- `DELETE /api/tasks/:id` → 204; 404.
- Aşama 4'ten sonra: oturum yoksa tümü 401; başkasının kaydı 404 (varlık sızdırılmaz).

## 8. Güvenlik yaklaşımı (Aşama 4'te devreye girer)
- **Sunucu:** her Route Handler `supabase.auth.getUser()` ile kullanıcıyı doğrular (`getSession` değil); `user_id` istemciden alınmaz, oturumdan türetilir; Zod doğrulaması; `PATCH`'te izinli alan listesi (mass-assignment yok).
- **Veritabanı (savunma derinliği):** `tasks` üzerinde RLS açık; select/insert/update/delete politikaları `user_id = auth.uid()`, insert/update için `with check` de aynı. Sunucu hata yapsa bile DB başkasının verisini vermez.
- **Anahtarlar:** yalnızca anon key; `service_role` anahtarı hiç kullanılmaz (RLS'i atlar). `.env.local` git'e girmez.
- **Oturum:** `@supabase/ssr` ile httpOnly çerez; middleware yönlendirmesi yalnızca UX katmanıdır, asıl koruma API + RLS.
- **XSS:** React kaçışı; `dangerouslySetInnerHTML` yok.

## 9. Geliştirme aşamaları

### Aşama 0 — Planlama ve proje kuralları (uygulama kodundan önce)
- Bu planın onaylanması; açık konuların (§10) kapatılması.
- `CLAUDE.md` oluşturma: proje amacı, yığın, Türkçe arayüz/İngilizce kod kuralı, klasör yapısı, kapsam dışı liste ("yeni bağımlılık/özellik eklemeden önce sor"), aşama sırası, güvenlik kuralları (`service_role` yasak, `user_id` istemciden alınmaz), komutlar (dev/lint/tsc), commit/aşama bitirme kontrol listesi.
Kabul: plan ve `CLAUDE.md` onaylı; aşama sırası ve kapsam yazılı; kural dosyası güvenlik ve bağımlılık kısıtlarını içerir.

### Aşama 1 — Frontend
Next.js + TypeScript + Tailwind iskeleti; bileşenler, filtreler, form, silme onayı; veri `localStorage`'da (`tasks-store.ts` arayüzü sonraki aşamalar için sabit).
Kabul: CRUD + tamamla + filtre çalışır; boş başlık engellenir; 360 px ve masaüstünde bozulmaz; tüm metin Türkçe; klavye ile kullanılabilir; `tsc` ve `lint` temiz.

### Aşama 2 — Backend ve API
Route Handler'lar (§7), Zod doğrulama, bellek içi depo; frontend `fetch` ile API'ye bağlanır; yükleniyor/hata durumları.
Kabul: durum kodları doğru (geçersiz girdi 400, bulunmayan 404); UI yalnızca API üzerinden çalışır; sayfa yenilemede sunucu çalıştığı sürece veri durur (sunucu yeniden başlayınca silinir — bilinçli).
Bağımlılık: Aşama 1.

### Aşama 3 — Veritabanı
Supabase projesi, migration (§6, `user_id`'siz), `tasks-store` Supabase'e geçer; API sözleşmesi ve UI değişmez. Bu aşamada giriş yok: yalnızca yerel/eğitim verisi, gerçek veri girilmez.
Kabul: veri sunucu yeniden başlayınca kalıcı; §7 sözleşmesi aynen geçerli; kısıtlar (CHECK) DB seviyesinde çalışır; UI'da değişiklik gerekmez.
Bağımlılık: Aşama 2 (sözleşme sabit).

### Aşama 4 — Kimlik doğrulama ve yetkilendirme
Sıralı alt adımlar (her biri kendi kontrolüyle):
- **4a Kimlik doğrulama:** `/giris`, `/kayit`, çıkış, middleware, Türkçe hata mesajları ("E-posta veya şifre hatalı"). Geliştirmede e-posta doğrulaması kapalı, şifre en az 8 karakter.
- **4b Yetkilendirme (uygulama katmanı):** API'de `getUser()` → 401; `user_id` oturumdan; başkasının kaydı 404.
- **4c Yetkilendirme (veritabanı katmanı):** `user_id` migration'ı (mevcut eğitim verisi silinir), RLS politikaları, indeks.
Kabul (iki hesapla güvenlik testi): A, B'nin görevini API ile **ve** doğrudan Supabase istemcisiyle listeleyemez/düzenleyemez/silemez; oturumsuz API çağrısı 401; gövdede `user_id` gönderilse yok sayılır; oturumsuz `/` → `/giris`, oturumlu `/giris` → `/`; yenilemede oturum sürer; `service_role` kodda yok.
Bağımlılık: Aşama 3 (Supabase projesi ve tablo).

## 10. Varsayımlar ve sonra netleşecek konular
- Veri erişimi Route Handler (REST); Server Actions yok.
- Aşama 1'de `localStorage`, Aşama 2'de bellek içi depo geçici ara adımdır.
- Netleşenler: e-posta doğrulaması geliştirmede kapalı (canlıya çıkarken açılır), şifre min. 8 karakter.
- Sonra karar: `CLAUDE.md` dili/ayrıntıları (Aşama 0'da), Supabase proje bölgesi, canlıya alma ve otomatik test (plan dışı).

## 10a. Onaylı sapmalar

- **Next.js 16 `proxy.ts`:** §5'teki `src/middleware.ts` yerine `src/proxy.ts` kullanılır (Next.js 16'da middleware'in yeni adı); işlev aynıdır.
- **Vitest birim testleri (2026-11-26, kullanıcı onayıyla):** §2'de kapsam dışı sayılan "otomatik test altyapısı"ndan dar bir istisna. Yalnızca `vitest` devDependency olarak eklenir (§4 bağımlılık listesine istisna; çalışma zamanı paketi değildir). Kapsam: saf mantık birim testleri — görev filtreleme/sayaç (`filterTasks`, `getTaskStats`, `parseStatusFilter`) ve başlık doğrulama (`validateTaskInput`, `normalizeTaskInput`, `parseCreateTaskBody`, `parseUpdateTaskBody`). Dosyalar: `vitest.config.mts`, `src/lib/*.test.ts`; komut `npm run test`. DOM/bileşen testi, E2E, CI ve kapsama (coverage) aracı hâlâ kapsam dışıdır; genişletme yeniden onay gerektirir. Uygulama kodu ve aşama sırası değişmez.

## 11. Doğrulama kontrolü (plan tutarlılığı)
- Gereksinim 1–4 → Aşama 1–2; 5 → Aşama 4; 6 → §4. Hepsi karşılandı.
- Sıra: kurallar → UI → API sözleşmesi → kalıcılık → kimlik → yetkilendirme; her aşama öncekinin çıktısına dayanır, ileri bağımlılık yok.
- Veri koruma son aşamada iki katmanda (4b sunucu, 4c RLS) ve birbirinden bağımsız test edilir.
- Kapsamda gereksiz özellik yok; tek ek paket zod.
