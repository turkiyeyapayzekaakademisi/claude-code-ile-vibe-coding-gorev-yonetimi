---
name: proje-incele
description: Görev yönetimi uygulamasının belirli bir katmanını veya dosya grubunu (ui, api, auth, veri, db, guvenlik, tumu ya da dosya/klasör yolu) PLAN.md ve CLAUDE.md'deki sabit kriterlerle salt okunur olarak inceler ve aynı biçimde rapor verir. Kullanıcı "/proje-incele", "katmanı incele", "API'yi gözden geçir", "RLS'i kontrol et" gibi bir istekte bulunduğunda kullan.
argument-hint: "[ui|api|auth|veri|db|guvenlik|tumu|<dosya-veya-klasör-yolu>]"
allowed-tools: Read, Grep, Glob, Bash(npm run lint), Bash(npm run typecheck), Bash(git status:*), Bash(git diff:*)
---

# /proje-incele — Katman / dosya grubu incelemesi

Bu skill **salt okunurdur**: hiçbir dosyayı düzenlemez, oluşturmaz veya silmez; paket kurmaz; Supabase'e veya başka bir harici servise istek atmaz. Yalnızca bulgu raporu üretir. Düzeltme istenirse rapordan sonra ayrıca onay alınır (CLAUDE.md §4).

Hedef: `$ARGUMENTS`

## 1. Hazırlık (her çalıştırmada aynı)

1. `PLAN.md` ve `CLAUDE.md` dosyalarını oku; kriterlerin tek kaynağı bunlardır. Bu skill ile çeliştiğinde **onlar geçerlidir** — çelişkiyi raporda belirt.
2. `CLAUDE.md` §1'deki **Durum** satırından mevcut aşamayı belirle. Henüz gelinmemiş aşamanın gerekliliklerini "eksik" sayma; "aşama dışı" diye işaretle.
3. `AGENTS.md` uyarısını dikkate al: Next.js 16 kullanılıyor; bir API'nin doğru kullanımından emin değilsen `node_modules/next/dist/docs/` altındaki ilgili belgeye bak, eğitim verisinden varsayma.
4. Hedefi aşağıdaki tabloya göre dosya kümesine çevir. Argüman yoksa kullanıcıya hangi katmanı istediğini sor (seçenekler: tablodaki anahtarlar). Argüman bir yol ise o dosya/klasörü incele ve uygun kriter gruplarını (A–G) dosya türüne göre seç.

| Anahtar | Dosyalar | Kriter grupları |
|---|---|---|
| `ui` | `src/app/**/page.tsx`, `src/app/layout.tsx`, `src/app/globals.css`, `src/components/**`, `src/lib/use-tasks.ts`, `src/lib/tasks-api.ts`, `src/lib/task-utils.ts` | A, B, G |
| `api` | `src/app/api/**/route.ts`, `src/lib/validation.ts` | A, C, E, G |
| `auth` | `src/app/api/auth/**`, `src/app/giris/**`, `src/app/kayit/**`, `src/components/Auth*.tsx`, `src/components/LogoutButton.tsx`, `src/lib/auth.ts`, `src/lib/auth-errors.ts`, `src/lib/supabase/**`, `src/proxy.ts` | A, C, E, F |
| `veri` | `src/lib/tasks-store.ts`, `src/lib/types.ts`, `src/lib/supabase/**` | A, D, E |
| `db` | `supabase/migrations/*.sql`, `supabase/seed.sql` | D, E |
| `guvenlik` | Tüm `src/**`, `supabase/**`, `.gitignore`, `.env.example`, `package.json` | E, F |
| `tumu` | Yukarıdakilerin hepsi | A–G |

`node_modules/`, `.next/`, `package-lock.json`, `tsconfig.tsbuildinfo` hiçbir zaman incelenmez. **`.env.local` içeriği asla okunmaz ve rapora yazılmaz**; yalnızca `.gitignore` tarafından dışlandığı kontrol edilir.

## 2. Kriterler

Her maddeyi kodda kanıta dayanarak değerlendir (dosya:satır). Tahminle "geçti" deme.

### A. Genel kod standartları (CLAUDE.md §5)
- A1. Arayüz metinleri Türkçe; kod, tanımlayıcılar ve yorumlar İngilizce.
- A2. Gerekçesiz `any`, `as any`, `@ts-ignore`/`@ts-expect-error` yok; bilinmeyen girdi `unknown` + daraltma ile işlenir.
- A3. `Task`, `Priority` vb. paylaşılan tipler yalnızca `src/lib/types.ts`'te tanımlı; başka yerde yeniden tanımlanmamış.
- A4. Ölü kod, kullanılmayan import/değişken, tekrar eden mantık.
- A5. Hata durumları yutulmuyor; sunucu ayrıntıları istemciye sızmıyor (genel mesaj + sunucu log'u).

### B. Arayüz (Aşama 1 kabul ölçütleri)
- B1. CRUD, tamamla/geri al, Tümü/Bekleyen/Tamamlanan filtresi + sayaç mevcut.
- B2. Boş başlık istemcide engelleniyor; title ≤120, description ≤1000 sınırları formda da var.
- B3. Silme onay diyaloğu üzerinden yapılıyor.
- B4. Boş, yükleniyor ve hata durumları her veri akışında var.
- B5. Erişilebilirlik ve klavye: etiketli form alanları, `button` yerine tıklanabilir `div` yok, diyalogda odak yönetimi ve Escape, ikon butonlarında `aria-label`.
- B6. Responsive: 360 px'te taşma riski (sabit genişlik, `whitespace-nowrap`, uzun başlık kırılması) Tailwind sınıflarından değerlendirilir.
- B7. UI veriye yalnızca `fetch` ile `/api/...` üzerinden erişir; istemci bileşeninde Supabase istemcisi veya `@/lib/supabase/server` / `tasks-store` importu yok.

### C. API sözleşmesi (PLAN.md §7)
- C1. Uç noktalar ve durum kodları: GET 200, POST 201, PATCH 200, DELETE 204; doğrulama 400, oturum yok 401, yok/başkasının 404; beklenmeyen hata 500.
- C2. Hata gövdesi her yerde `{ "error": "mesaj" }` (Türkçe mesaj).
- C3. Gövde ve sorgu parametresi doğrulaması: geçersiz JSON, JSON olmayan gövde, `status` dışı değer, geçersiz `id` (UUID değil) → 400 veya 404, asla 500.
- C4. `PATCH` yalnızca `title`, `description`, `priority`, `completed` alanlarını kabul eder (mass-assignment yok); bilinmeyen alanlar yok sayılır veya reddedilir — hangisi olduğu tutarlı mı?
- C5. Liste sırası yeniden eskiye.
- C6. Doğrulama kuralları (`validation.ts`) DB CHECK'leri ve UI sınırlarıyla aynı.

### D. Veri katmanı ve veritabanı (Aşama 3 + 4c)
- D1. `tasks-store.ts` dışa açtığı fonksiyon imzaları aşamalar boyunca sabit sözleşmeyi koruyor; snake_case → camelCase dönüşümü tek yerde.
- D2. Her sorgu `user_id` ile kapsamlanmış (4b); `select` yalnızca gerekli sütunları alıyor.
- D3. Migration'lar: CHECK kısıtları (title 1–120, description ≤1000, priority in low/medium/high), varsayılanlar, `updated_at` trigger'ı, `user_id` FK `on delete cascade`, indeks `(user_id, completed, created_at desc)`.
- D4. RLS açık; select/insert/update/delete politikaları `user_id = auth.uid()`; insert ve update için `with check`; `anon` rolünün erişimi kaldırılmış.
- D5. Migration'lar tekrar çalıştırmaya / kısmi hataya karşı güvenli (transaction, `if not exists`), veri silmeyen yaklaşım.
- D6. `seed.sql` 4c sonrası çalıştırılmayacağı açıkça belirtilmiş.

### E. Güvenlik (CLAUDE.md §6, PLAN.md §8)
- E1. `service_role` / secret key kodda, yorumda veya `.env.example`'da kullanılmıyor (`Grep: service_role|SERVICE_ROLE|secret`).
- E2. Kaynak kodda sabit yazılmış URL dışı anahtar, token, parola yok; `.env.local` `.gitignore`'da.
- E3. İstemciye yalnızca `NEXT_PUBLIC_` değerler gidiyor; sunucu modülleri (`supabase/server.ts`, `tasks-store.ts`, `auth.ts`) istemci bileşenlerinden import edilmiyor.
- E4. Her korumalı Route Handler işin başında `getUser()` tabanlı kontrol yapıyor; `getSession()` hiçbir yerde güvenlik kararı için kullanılmıyor.
- E5. `user_id` istek gövdesinden/sorgusundan asla okunmuyor; oturumdan türetiliyor.
- E6. Başkasının kaydı için 404 (varlık sızdırılmaz); hata mesajları e-posta var/yok bilgisini sızdırmıyor.
- E7. `dangerouslySetInnerHTML`, `eval`, `new Function` yok.
- E8. Oturum çerezleri httpOnly, `sameSite` ayarlı, üretimde `secure`; çıkış çerezleri temizliyor.
- E9. Auth uç noktalarında açık yönlendirme (kullanıcı kontrollü `redirect` parametresi) yok.
- E10. `proxy.ts` yönlendirmesi yalnızca UX; korumanın tek dayanağı değil (API 401 + RLS bağımsız çalışıyor).

### F. Kimlik doğrulama akışı (Aşama 4a)
- F1. `/giris`, `/kayit`, çıkış mevcut; şifre en az 8 karakter hem istemcide hem sunucuda.
- F2. Türkçe ve genel hata mesajları ("E-posta veya şifre hatalı"); Supabase ham hata metni kullanıcıya gösterilmiyor.
- F3. Oturumsuz `/` → `/giris`, oturumlu `/giris` ve `/kayit` → `/`; yenilenen çerezler yönlendirme yanıtına taşınıyor.
- F4. Tarayıcı tarafında Supabase istemcisi yok (CLAUDE.md §1'deki mimari karar).

### G. Kapsam ve bağımlılıklar (CLAUDE.md §2, §4)
- G1. `package.json` bağımlılıkları izinli listeyle uyumlu (next, react, react-dom, tailwindcss, typescript, `@supabase/supabase-js`, `@supabase/ssr`, zod + bunların tip/lint/build araçları). Listede olup yüklü olmayan paket (ör. zod) varsa bunu bilgi olarak not et, hata sayma.
- G2. Kapsam dışı özellik izi yok: son tarih, etiket/kategori, arama, sürükle-bırak, paylaşım, sosyal giriş, şifre sıfırlama, bildirim, çoklu dil, koyu tema.
- G3. Server Actions (`"use server"`) kullanılmıyor.
- G4. Klasör yapısı PLAN.md §5 ile uyumlu; onaylı sapmalar (`src/proxy.ts`, `/api/auth/*`) hata sayılmaz.

## 3. Otomatik kontroller

Hedef `ui`, `api`, `auth`, `veri` veya `tumu` ise şunları çalıştır ve sonucu rapora ekle (yalnızca okuma; `--fix` kullanma):

- `npm run typecheck`
- `npm run lint`

Hedef `guvenlik` veya `tumu` ise ayrıca Grep ile tara: `service_role`, `SERVICE_ROLE`, `getSession`, `dangerouslySetInnerHTML`, `"use server"`, `: any`, `as any`, `@ts-ignore`, `user_id` (gövde/sorgudan okunuyor mu), `console.log` (hassas veri yazdırılıyor mu).

Bir komut çalıştırılamazsa "çalıştırılamadı" ve nedenini yaz; sonucu tahmin etme.

## 4. Rapor biçimi (her zaman aynı, Türkçe)

```
# Proje İnceleme Raporu — <hedef>

**Tarih:** <YYYY-MM-DD>  **Aşama (CLAUDE.md):** <ör. 4>  **İncelenen dosya sayısı:** <n>

## Özet
<2–4 cümle: genel durum, en önemli risk>

| Önem | Sayı |
|---|---|
| Kritik | n |
| Yüksek | n |
| Orta | n |
| Düşük | n |

## Otomatik kontroller
- typecheck: geçti / <n> hata / çalıştırılmadı
- lint: geçti / <n> hata, <n> uyarı / çalıştırılmadı

## Bulgular
### [Kritik] <kısa başlık> — <kriter kodu, ör. E4>
- **Konum:** [dosya.ts:42](src/.../dosya.ts#L42)
- **Sorun:** <ne yanlış, kanıt>
- **Etki:** <somut senaryo>
- **Öneri:** <ne yapılmalı; kod değiştirilmez>

(… önem sırasına göre diğer bulgular …)

## Kriter kontrol listesi
| Kod | Durum | Not |
|---|---|---|
| A1 | ✅ Geçti / ⚠️ Kısmen / ❌ Kaldı / ➖ Aşama dışı / ❔ Denetlenemedi | <kısa kanıt> |

## Elle denenmesi gerekenler
<Koddan doğrulanamayan kabul ölçütleri (ör. 360 px görünümü, iki hesapla RLS testi, Supabase panel ayarları) — "denenmedi" olarak listelenir>
```

Önem tanımları:
- **Kritik:** veri sızıntısı, yetki atlama, sızmış anahtar, `service_role` kullanımı.
- **Yüksek:** yanlış durum kodu/sözleşme ihlali, doğrulama eksikliği, kabul ölçütünü bozan hata.
- **Orta:** erişilebilirlik, hata/yükleniyor durumu eksikliği, tutarsızlık.
- **Düşük:** stil, okunabilirlik, küçük temizlik.

## 5. Kurallar

- Yalnızca seçilen hedefin dosyalarını incele; kapsam dışında gözüne çarpan kritik bir şey olursa ayrı bir "Kapsam dışı not" başlığında kısaca belirt.
- Her bulgu dosya:satır kanıtı içermeli; kanıtsız bulgu yazma. Bulgu yoksa "bulgu yok" de, uydurma.
- Aynı hedef için tekrar çalıştırıldığında aynı kriter kodlarını ve aynı rapor başlıklarını kullan ki raporlar karşılaştırılabilsin.
- Raporun sonunda tek satırla sor: "Bulgulardan hangilerini düzeltmemi istersiniz?" — onay gelmeden hiçbir dosyaya dokunma.
