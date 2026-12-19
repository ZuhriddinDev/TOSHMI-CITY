# TOSHMI CITY · vaqtinchalik xarita muharriri

Owner hisobida yakka o‘yinni boshlang va F7 bosing. B dronni ochadi. O‘yinchi qizil nuqta bilan ko‘rsatiladi. Xaritani bo‘sh joyidan sudrang yoki WASD bilan siljiting. Sichqoncha g‘ildiragi masshtabni o‘zgartiradi.

1. Obyektni bosib sudrang yoki X va Z koordinatalarini kiriting. Qadam 1 sm dan 1 m gacha tanlanadi. Joylar ustma-ust kelsa, **Qatlam** orqali kerakli turni tanlang.
2. **Yo‘l nuqtasi** qatlamida mavjud yo‘l tugunlarini sudrang. Chorrahalardagi alohida yo‘l uchlarini bir xil koordinataga qo‘ying. Yangi yo‘l yoki yo‘lak uchun kutubxonadan turini tanlab, ikki uchini bosing. Bekat belgisini ko‘chirish va qatnov bekatini ko‘chirish alohida amallar. Avtobus belgisi sinovda o‘z marshrutiga moslanadi.
3. R buradi, + va − hajmni o‘zgartiradi. Ctrl+D nusxalaydi, Delete o‘chiradi. Ctrl+Z va Ctrl+Y oxirgi 50 amalni boshqaradi. O‘chirilgan eski obyektni **O‘zgarishlar** ro‘yxatidan bosib qaytaring.
4. **Rasmni xarita ustiga qo‘yish** bo‘limida reja yoki suratni eni, markazi, burchagi va shaffofligi bo‘yicha moslang. Rasm brauzerda qoladi. GLB fayllarda teksturalar ichki bo‘lsin. Bitta model chegarasi 4 MiB, jami qoralama JSON 8 MiB. Modellar metrda bo‘lishi kerak. GLB uchun eni va kengligi to‘qnashuv chegarasini belgilaydi.
5. Ctrl+S qoralamani saqlaydi. Avtomatik saqlash ham bor. **3D sinov** sahifani yangilaydi. Yakka o‘yinni boshlang, dron tanlangan joy ustida ochiladi. B bilan piyoda rejimiga, F7 bilan muharrirga qayting. Oddiy xarita uchun saytning asosiy manziliga qayting.
6. **Zaxira** orqali muhim bosqichlarda JSON oling. Server oxirgi saqlashdan oldingi bitta nusxani saqlaydi. JSON tiklash oldingi tahrir tarixini tozalaydi.
7. Ish tugaganda **Yakunlash ↓** ni bosing. Yuklangan map-edits.json faylini saqlang. Bu amal xaritani ommaga chiqarmaydi.

## Yakuniy versiya

Owner tasdiqlagach, yuklangan faylni tekshirib, versiya nazoratidagi map-edits.json o‘rniga joylang. Oldin serverlarni, GPS, kolliziya, bekatlar va kesishmalarni tekshiring. Muharrir va qoralama API sukut bo‘yicha yopiq. TOSHMI_MAP_EDITOR=on faqat Owner uchun ularni qayta yoqadi. map-kit.js hamda map-edits.json yakuniy xarita uchun qoladi. Asosiy bino geometriyasi, ichki konstruksiyalar va har bir dekorativ detal alohida tahrirlanmaydi. Ko‘cha tarmog‘i va binolar tartibini o‘zgartirganda raqamli identifikatorlarni tekshiring.
