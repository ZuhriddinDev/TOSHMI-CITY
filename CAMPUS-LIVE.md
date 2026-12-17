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

Multiplayer xonasida F6 → Hisob orqali ro‘yxatdan o‘ting. Tashqi serverda HTTPS va WSS ishlating. `TOSHMI_DATA` uchun sayt papkasidan tashqaridagi, faqat server jarayoni kira oladigan doimiy disk yo‘lini belgilang. Aks holda fayllar foydalanuvchining uy papkasidagi .toshmi-city-data ichiga yoziladi va vaqtinchalik server almashtirilganda yo‘qolishi mumkin.

`TOSHMI_ADMIN_ID` moderator hisobining to‘liq UUID qiymatiga teng bo‘lsin. Ommaviy profilning qisqa raqami yetarli emas. Hisob fayllarini Git yoki saytga qo‘ymang. .bak fayli faqat oldingi saqlangan nusxani saqlaydi. Alohida avtomatik zaxiralash talab qilinadi.

Profilning bir qismi serverda saqlanadi. Xona aloqalari va o‘yin stollari vaqtinchalik. Balans va rivojlanish ma’lumotlari to‘liq server nazoratida emas. Haqiqiy pul ishlatmang.

## Tekshirish

- `node community-check.cjs` ikki mijozning xabarlari, sovg‘a, guruh, o‘rindiq, shaxmat, shashka va profilni tekshiradi.
- `node campus-check.cjs` Edge orqali menyu, effektlar, telefon, xarid, mikroskop, takroriy lavha va avtobusni tekshiradi.
- `node check.cjs`, `node city-check.cjs` va `node upgrade-check.cjs` asosiy o‘yin, transport, video va ovoz sinovlarini bajaradi. Grafik sinovlarni ketma-ket ishga tushiring. Ular loyiha papkasidagi sinov rasmlarini yangilaydi.
