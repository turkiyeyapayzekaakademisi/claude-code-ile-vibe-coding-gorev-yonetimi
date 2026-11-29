# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Bu dosya projenin kalıcı geliştirme rehberidir. Kapsam ve sıra için tek kaynak [PLAN.md](PLAN.md) dosyasıdır (onaylı plan); bu dosya PLAN.md'yi değiştirmez, ondan türetilir. Çelişki olursa dur ve sor.

## 1. Proje ve mevcut durum

Eğitim amaçlı, aşamalı geliştirilen Türkçe bir görev yönetimi paneli. Görev: başlık (zorunlu), açıklama (isteğe bağlı), öncelik (düşük/orta/yüksek), tamamlanma durumu; ekleme, düzenleme, onaylı silme, filtre (Tümü/Bekleyen/Tamamlanan + sayaç). Son aşamada e-posta + şifre ile kayıt/giriş; her kullanıcı yalnızca kendi görevlerini görür.

**Durum:** Aşama 4 (kimlik doğrulama + yetkilendirme) kodu yazıldı. Oturum `/api/auth/{kayit,giris,cikis}` Route Handler'larıyla yalnızca sunucuda yönetilir (httpOnly çerez); tarayıcı Supabase istemcisi yok. Next.js 16'da `middleware.ts` yerine `src/proxy.ts` kullanılır (PLAN.md §5'ten onaylı sapma). 4c migration'ı (`user_id` + RLS) Supabase'te elle çalıştırılır. Git deposu henüz yok.

**Supabase Auth ayarları (free plan):** Email provider → "Confirm email" kapalı (kayıtta anında oturum açılır), minimum şifre uzunluğu 8.

**Komutlar:** `npm run dev`, `npm run lint`, `npm run typecheck`, `npm run test` (Vitest, tek seferlik; tek dosya: `npx vitest run src/lib/validation.test.ts`), `npm run build`.

**Testler:** Vitest yalnızca saf mantık birim testleri için (PLAN.md §10a onaylı sapma): `src/lib/*.test.ts`, Node ortamı, `vitest.config.mts`. DOM/E2E/CI/coverage kapsam dışıdır.

**Kurulum:** `.env.example` → `.env.local` (Supabase URL + publishable key; secret key asla); `supabase/migrations/*.sql` dosyalarını sırayla Supabase SQL Editor'de çalıştır; `supabase/seed.sql` yalnızca Aşama 3 içindir (4c sonrası çalışmaz).

## 2. Teknoloji seti (sabit)

Next.js (App Router) + TypeScript, Tailwind CSS, Route Handlers (`/api/tasks`; Server Actions kullanılmaz), Supabase PostgreSQL, Supabase Auth + `@supabase/ssr`, Zod (yalnızca Aşama 2'de eklenir).

İzinli bağımlılıklar: next, react, tailwindcss, typescript, `@supabase/supabase-js`, `@supabase/ssr`, zod; geliştirme bağımlılığı olarak vitest (PLAN.md §10a). Başka yok.

## 3. Geliştirme sırası

Aşamalar sırayla ilerler; her aşama öncekinin çıktısına dayanır, ileri bağımlılık yok. Bir aşamanın kabul ölçütleri (PLAN.md §9) sağlanmadan sonrakine geçme.

1. **Frontend:** iskelet, bileşenler, filtre, form, silme onayı; veri `localStorage`'da.
2. **Backend/API:** Route Handler'lar, Zod doğrulama, bellek içi depo; UI yalnızca `fetch` ile API'yi kullanır.
3. **Veritabanı:** Supabase + migration (`user_id`'siz); yalnızca `tasks-store` değişir, API sözleşmesi ve UI değişmez. Gerçek veri girilmez.
4. **Kimlik doğrulama ve yetkilendirme:** 4a kimlik doğrulama → 4b API katmanı yetkilendirme → 4c RLS. Her alt adım kendi kontrolüyle bitirilir.

Mimari omurga: `src/lib/tasks-store.ts` arayüzü aşamalar boyunca sabittir (1: localStorage, 2: bellek içi, 3: Supabase). Hedef klasör yapısı PLAN.md §5'tedir; dosyaları orada belirtilen yerlere ve aşamalara göre ekle.

## 4. Onay gerektiren değişiklikler

Aşağıdakilerden biri gerekirse **önce gerekçeyi açıkla, onay al, sonra uygula**:

- Yeni bağımlılık (izinli liste dışındaki her paket).
- Mimari değişiklik (ör. Server Actions, farklı veri katmanı, klasör yapısı sapması, aşama sırası).
- Kapsam genişletme. Bilinçli olarak kapsam dışı: son tarih, etiket/kategori, arama, sürükle-bırak, paylaşım, sosyal giriş, şifre sıfırlama, bildirim, çoklu dil, koyu tema, dağıtım, otomatik test altyapısı (istisna: PLAN.md §10a'daki Vitest birim testleri).

## 5. Kodlama standartları

- Arayüz metinleri Türkçe; kod, tanımlayıcılar ve yorumlar İngilizce.
- TypeScript `strict: true`. Gerekçesiz `any` yok; bilinmeyen girdi için `unknown` + daralt/Zod. Kaçınılmaz `any`/`@ts-expect-error` varsa yanına neden yazılır.
- Paylaşılan tipler (`Task`, `Priority`) `src/lib/types.ts`'te tek yerde tanımlanır.
- Tailwind ile responsive (360 px'ten masaüstüne); ek UI kütüphanesi yok.
- Klavye ile kullanılabilirlik, boş/yükleniyor/hata durumları zorunlu.
- API: JSON, hata biçimi `{ "error": "mesaj" }`. Kodlar: 200/201/204 başarı, 400 doğrulama, 401 oturum yok, 404 yok ya da başkasının (varlık sızdırılmaz). Sözleşme PLAN.md §7. `PATCH` yalnızca izinli alanları (`title`, `description`, `priority`, `completed`) kabul eder.
- Veri modeli: title 1–120, description ≤1000, priority `low|medium|high` (varsayılan medium); aynı kısıtlar Zod'da ve (Aşama 3'ten sonra) DB CHECK'lerinde.

## 6. Güvenlik kuralları

- **Gizli bilgi:** API anahtarı, parola veya token kaynak koda, istemci paketine ya da git deposuna girmez. Yapılandırma `.env.local`'de tutulur ve `.gitignore`'a eklenir; git deposu kurulurken ilk iş bu olmalı. İstemciye yalnızca `NEXT_PUBLIC_` ile açıkça kamuya açık değerler (Supabase URL, anon key) verilir.
- **`service_role` anahtarı hiçbir yerde kullanılmaz** (RLS'i atlar); yalnızca anon key. Bu, istenen "istemcide kullanma" kuralından daha sıkıdır ve PLAN.md §8 ile uyumludur.
- `user_id` istemciden alınmaz; oturumdan türetilir, gövdede gelirse yok sayılır.
- Her Route Handler `supabase.auth.getUser()` kullanır (`getSession` değil).
- Savunma derinliği: API yetkilendirmesi (4b) ve RLS (4c: select/insert/update/delete `user_id = auth.uid()`, insert/update için `with check`) birbirinden bağımsız çalışır. Middleware yönlendirmesi yalnızca UX'tir.
- `dangerouslySetInnerHTML` yok. Geliştirmede e-posta doğrulaması kapalı (canlıdan önce açılır), şifre en az 8 karakter.

## 7. Doğrulama beklentileri

Bir aşamayı bitirmeden önce:

- `npm run typecheck`, `npm run lint` ve `npm run test` temiz.
- PLAN.md §9'daki o aşamanın kabul ölçütleri tek tek elle denenir ve sonuç raporlanır; denenmeyen madde "denenmedi" diye belirtilir.
- Aşama 4 için iki hesapla güvenlik testi: A, B'nin görevini hem API ile hem doğrudan Supabase istemcisiyle listeleyemez/düzenleyemez/silemez; oturumsuz API çağrısı 401; oturumsuz `/` → `/giris`, oturumlu `/giris` → `/`; yenilemede oturum sürer; kodda `service_role` ve sızmış anahtar yok.
