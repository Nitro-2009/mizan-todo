# Mizan — Vazifalar va kundalik yordamchi

Mizan — telefon va kompyuterda ishlaydigan vazifalar boshqaruvchisi (PWA). Uni bir bosishda
qurilmaga ilova sifatida o‘rnatish mumkin; vazifa vaqti kelganda bildirishnoma yuboradi.

**Jonli sayt:** https://nitro-2009.github.io/mizan-todo/

## Imkoniyatlar

**Asosiy bo‘lim — Vazifalar** (ilovaga birinchi kirganda faqat shu ko‘rinadi):

- Bugun / Rejalar / Bajarilgan / Barchasi bo‘limlari, muddati o‘tganlar alohida ajratiladi
- Tezkor qo‘shish: `Dars 14:30 ertaga`, `Har kuni 7:00 zaryadka` — vaqt va sana avtomatik aniqlanadi
- Vaqt belgilangan vazifaga eslatma (o‘z vaqtida yoki 5/15/30/60 daqiqa oldin)
- Har kunlik odatlar, ertaga ko‘chirish, fokus taymer, sudrab tartiblash, “Qaytarish” bilan o‘chirish
- Ertalabki kun rejasi bildirishnomasi

**Qo‘shimcha imkoniyatlar** (Menyu → Sozlamalar → “Qo‘shimcha imkoniyatlar”da yoqiladi):

| Modul | Nima qiladi |
| --- | --- |
| Namoz vaqtlari | Shahar bo‘yicha 5 mahal vaqt (10 kunlik taqvim), oldindan eslatma |
| Kun jadvali | Vazifalar va namozlar soat bo‘yicha bitta tasmada |
| Suv balansi | Kunlik maqsad va har N soatda eslatma |
| Xarajatlar daftari | Kunlik va oylik xarajatlar, toifalar bo‘yicha |
| Statistika | 7 kunlik faollik, fokus vaqti, seriya, Telegram’ga ulashish |

**Qurilmaga moslashgan dizayn:** kompyuterda chap yon panel va o‘ng tomonda “Bugun” paneli,
telefonda pastki tab-bar, “+” tugmasi va pastdan chiqadigan oynalar.

## Bildirishnomalar qanday ishlaydi

| Holat | Qanday keladi |
| --- | --- |
| Ilova ochiq | Ilova ichida banner + ovoz |
| Ilova fonda (oyna ochiq, boshqa ilovadasiz) | Tizim bildirishnomasi |
| Ilova va brauzer **yopiq** | Web Push orqali, xuddi Telegram kabi. Buning uchun quyidagi server sozlanishi kerak |

Bildirishnomadagi **“✅ Bajarildi”** tugmasi ilovani ochmasdan vazifani belgilaydi.

> iPhone/iPad’da fon bildirishnomalari faqat ilova **bosh ekranga qo‘shilgan** bo‘lsa ishlaydi (iOS 16.4+).

## Ishga tushirish (dasturchi uchun)

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # dist/ papkaga
npm run lint
```

## Deploy

`main` tarmog‘iga har bir push GitHub Actions orqali avtomatik GitHub Pages’ga chiqadi
(`.github/workflows/deploy.yml`).

**Bir martalik sozlama:** GitHub → Settings → Pages → *Build and deployment* → **Source: GitHub Actions**.
Aks holda Pages build qilinmagan xom kodni ko‘rsatadi (bo‘sh sahifa).

## Fon bildirishnomalari va bulutni yoqish (Supabase)

Ilova yopiq paytda ham eslatma kelishi uchun server kerak — Supabase’ning bepul tarifi yetarli.

1. **Supabase loyiha** yarating: https://supabase.com → New project.
2. **VAPID kalitlar** yarating:
   ```bash
   npx web-push generate-vapid-keys
   ```
3. **Edge Function**ni joylang (Supabase CLI bilan):
   ```bash
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npx supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... \
     VAPID_SUBJECT=mailto:siz@example.com CRON_SECRET=uzun-maxfiy-soz
   npx supabase functions deploy mizan-push --no-verify-jwt
   ```
4. **SQL**: `supabase_schema.sql` faylidagi `YOUR_PROJECT_REF`, `YOUR_ANON_KEY`, `YOUR_CRON_SECRET`
   qiymatlarini almashtirib, Supabase → SQL Editor’da ishga tushiring. U jadvallarni va har daqiqada
   eslatmalarni yuboradigan `pg_cron` vazifasini yaratadi.
5. **GitHub** → Settings → Secrets and variables → Actions → **Variables**ga qo‘shing:
   `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_VAPID_PUBLIC_KEY`.
   Keyin `main`ga push qiling yoki Actions’da workflow’ni qayta ishga tushiring.
6. Mahalliy ishlash uchun ham shu qiymatlarni `.env` fayliga yozing (`.env.example`ga qarang).

Shundan so‘ng Sozlamalar → Bildirishnomalar → **“Ilova yopiq bo‘lganda ham”** “Faol” bo‘ladi.

### Arxitektura

```
Ilova (brauzer)                          Supabase
───────────────                          ────────
buildReminders() ── 7 kunlik eslatmalar ─► mizan-push (sync) ─► mizan_push_queue
                                                                     │
Service Worker ◄── Web Push ◄── mizan-push (dispatch) ◄── pg_cron (har daqiqa)
  └─ bildirishnoma / ilova ichida banner
```

- `src/utils/reminders.js` — eslatmalar jadvali (ilova ichidagi taymer va server uchun yagona manba)
- `src/utils/push.js` — push obunasi va serverga sinxronlash
- `public/sw.js` — oflayn kesh, push, bildirishnoma tugmalari
- `supabase/functions/mizan-push` — obuna, navbat va yuborish

## Ma’lumotlar

Barcha ma’lumotlar qurilmada (`localStorage`) saqlanadi. Akkaunt bilan kirilsa, Supabase orqali
qurilmalar o‘rtasida sinxronlanadi. Sozlamalar → Ma’lumotlar bo‘limida JSON zaxira nusxa olish va
tiklash mumkin.
