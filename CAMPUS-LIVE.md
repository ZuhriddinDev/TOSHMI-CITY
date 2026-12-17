# TOSHMI CITY · Campus Live

Node.js va npm o‘rnatilgan kompyuterda loyiha papkasida `npm ci`, keyin `npm start` buyrug‘ini bajaring. Terminal ko‘rsatgan manzilni oching. Birgalikda o‘ynash uchun bir server va bir xil xonaga kiring.

| Tugma | Amal |
| --- | --- |
| P yoki F6 | Telefon yoki bevosita Campus Live |
| Alt | Yaqin o‘yinchi bilan aloqa, kelgan taklif yoki faol qo‘ng‘iroq |
| N | Mikrofon uchun ruxsat berilganda bosib turib gapirish |
| M | Xarita |
| F5 | Surat |
| F8 | Video yozishni boshlash yoki tugatish |
| F9 | Kinostudiya va takroriy lavha xotirasini yoqish |
| F10 | Xotiraga yig‘ilgan so‘nggi kadrlarni ko‘rish |

## Server va saqlash

Google orqali kirish uchun Google Cloud'dagi Web client sozlamalarida JavaScript origin sifatida `https://toshmi-city.onrender.com` manzilini qo‘shing. Render xizmatida `GOOGLE_CLIENT_ID` ga shu ochiq identifikatorni yozing. Maxfiy kalit talab qilinmaydi. Sozlama bo‘lmasa oddiy hisob orqali kirish ishlaydi.

F6 → Stadion orqali bir xonadagi o‘yinchilar bir xil sport turini tanlaydi. Qo‘shilish uchun 7 soniya, musobaqaga 20 soniya beriladi. Sprint va velosipedda chap va o‘ngni navbat bilan bosing. Basketbol, stol tennisi va bowlingda belgi markazga kelganda zarba bering. Anatomiya duelida lotincha nomga mos javobni tanlang. 3D futbol maydonida kuchli zarba uchun to‘pga yaqinlashib Space bosing.

Bosh menyudan Google yoki login va parol orqali kiring. Birinchi profilda mahalliy progressni import qilish uchun oldingi brauzerda tegishli belgini tanlang. O‘yinchi nomi bilan saqlang va personajni sozlang. Mehmon profili shu brauzerda alohida qoladi. Eslab qolish 30 kun, oddiy sessiya ko‘pi bilan bir kun. Boshqa qurilmada yangi login oldingi sessiyani bekor qiladi.

Render xizmatida DATABASE_URL PostgreSQL ulanish manziliga sozlanadi. Ulanish satrini Git yoki mijoz kodiga yozmang. /api/storage bazaning ulanishini tekshiradi. PostgreSQL ishlatilmasa TOSHMI_DATA ni sayt papkasidan tashqaridagi doimiy diskka sozlang. TOSHMI_ADMIN_ID uchun to‘liq UUID kerak.

Profil avtomatik saqlanadi. Oldingi yozuv PostgreSQL jadvalining previous ustunida qoladi. Mustaqil zaxiralashni baza provayderida sozlang. Mahalliy yuklab olingan JSON nusxada profil ma’lumoti bor, uni ommaga bermang. Balans o‘yin uchun, u to‘liq server nazoratida emas.

## Tekshirish

- node identity-check.cjs akkaunt va mahalliy importni Edge orqali tekshiradi. node storage-check.cjs PostgreSQL so‘rovlarini PGlite ichida sinaydi.

- `node community-check.cjs` ikki mijozning xabarlari, sovg‘a, guruh, o‘rindiq, shaxmat, shashka va profilni tekshiradi.
- `node campus-check.cjs` Edge orqali menyu, effektlar, telefon, xarid, mikroskop, takroriy lavha va avtobusni tekshiradi.
- `node check.cjs`, `node city-check.cjs` va `node upgrade-check.cjs` asosiy o‘yin, transport, video va ovoz sinovlarini bajaradi. Grafik sinovlarni ketma-ket ishga tushiring. Ular loyiha papkasidagi sinov rasmlarini yangilaydi.
