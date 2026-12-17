# TOSHMI CITY · Talaba hayoti

## Boshlash

Bosh menyuda Personaj orqali yuz, kiyim, soch va yurish uslubini tanlang. Sichqoncha bilan modelni aylantiring. Saqlashni bosing. Hisobga kirgan o‘yinchilarning tanlovlari profilga yoziladi.

F6 tugmasi yoki P → Campus Live orqali ilovalarni oching.

| Bo‘lim | Foydalanish |
| --- | --- |
| T-University | Guruhni Profil orqali tanlang. Xonada dars boshlang, matnli slaydlar yuboring yoki fakultet sardori uchun ovoz bering. |
| T-Contacts | Do‘stlikni ikkala o‘yinchi ham akkauntga kirganida tasdiqlang. Pochta orqali qisqa matnli xatlar yuboring. Oldingi mahalliy kontaktlar uchun do‘stlikni qayta tasdiqlash kerak bo‘lishi mumkin. |
| T-Chat | Xonadagi o‘yinchiga qisqa ovozli xabar yuborish uchun shaxsiy suhbatni oching. Ovoz yozish uchun mikrofon ruxsati kerak. |
| T-Pay | Bir xonada QR yarating. Ikkinchi o‘yinchi QR rasmini tanlaydi yoki 10 belgili kodni kiritadi, summani tekshiradi va tasdiqlaydi. Kod 2 daqiqa amal qiladi. Faqat o‘yin ichidagi mablag‘lar uchun. |
| T-Garage | Avtomobil tanlang, rang va raqamni belgilang. Yoqilg‘i yoki quvvatni shu yerda to‘ldiring. Joylashuv yakka rejimda model bo‘yicha saqlanadi. |
| T-Food | Yetkazishni tanlagan bo‘lsangiz, 45 soniyadan so‘ng ilovada buyurtmani oling. |
| Festival | Bir xonadagi o‘yinchilar favvora yonida 2 daqiqalik musiqa va chiroqlar dasturini boshlashi mumkin. |

## Boshqaruv

- Avtomobilda V salon va tashqi kamerani, Y orqa kamerani, I oynatozalagichni boshqaradi. Salon asboblar paneli ekranga chiziladi.
- Stadionda tarkib to‘lgach uch daqiqalik uchrashuv boshlanadi. Darvozaga yaqin birinchi raqam kengroq masofadan to‘pni qaytara oladi. Q pas, E fint, Shift sprint, Space kuchli zarba. Takroriy lavha uchun avval F9 da yozuv xotirasini yoqing.
- Basketbol, stol tennisi va bilyard 3D mashqlari yakka tartibda o‘ynaladi. Vaqtli multiplayer musobaqalari alohida.
- Sozlamalardan nam yo‘l akslari va quyosh nurlarini yoqish mumkin. Ikkalasi ham ekran tasviriga asoslangan.

## Server

Administrator uchun TOSHMI_ADMIN_ID qiymatiga tekshirilgan to‘liq UUID yoziladi. Bir nechta UUID vergul bilan ajratiladi. Profil → Hisob UUID orqali ko‘rish mumkin. /admin sayt hisobining amaldagi sessiyasini tekshiradi. Muhit sozlamasi bo‘lmasa barcha foydalanuvchilarga ruxsat rad etiladi.

Kuzatuv xaritasi o‘yinchilarning koordinatalarini ko‘rsatadi. Xona tadbirlari, moderatsiya jurnali, cheklovlar va saylovlar server xotirasida. Server qayta ishga tushganda ular tozalanadi. Bloklash hisobga qo‘llanadi. Mehmonlar alohida hisoblanadi.

PostgreSQL da tc_friends va tc_inbox jadvallari do‘stlik va oxirgi 100 xatni saqlaydi. Profil saqlanganda kunning birinchi nusxasi tc_daily ga yoziladi. Yangi kun nusxasi yaratilganda aynan shu hisobning 7 kunlik davrdan eski nusxalari tozalanadi. Baza tashqarisidagi mustaqil zaxirani alohida sozlang. Virtual balans hali to‘liq server nazoratida emas.
