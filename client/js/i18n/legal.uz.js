// Texts of the information pages (delivery, returns, privacy, terms) in Uzbek.
// Kept apart from uz.js because they are long; a ru/en copy can sit next to this file.
// The delivery and returns pages also show the admin's own text from Settings (delivery_info, return_policy).

export const LEGAL_UPDATED = '2026-12-06';

export const LEGAL = {
    delivery: {
        title: 'Yetkazib berish',
        lead: 'Buyurtmalarni O‘zbekistonning barcha viloyatlariga yetkazib beramiz.',
        adminKey: 'delivery_info',
        adminTitle: 'Yetkazib berish shartlari',
        sections: [
            {
                h: 'Qaysi hududlarga',
                p: [
                    'Toshkent shahri, Qoraqalpog‘iston Respublikasi va barcha 12 viloyatga yetkazib beramiz. Buyurtma berishda viloyat, shahar yoki tuman hamda aniq manzilni kiritasiz.',
                    'Doimiy manzilingizni profilda saqlab qo‘ysangiz, keyingi buyurtmalarda u avtomatik qo‘yiladi. Boshqa manzilga yubormoqchi bo‘lsangiz, buyurtma sahifasida “Manzilni o‘zgartirish”ni bosing.'
                ]
            },
            {
                h: 'Muddat va narx',
                p: [
                    'Muddat va yetkazib berish narxi manzilingizga bog‘liq. Buyurtmangiz tasdiqlangach, operatorimiz ko‘rsatilgan telefon raqamiga qo‘ng‘iroq qilib, aniq vaqt va narxni aytadi.',
                    'Iltimos, telefon raqamingizni to‘g‘ri kiriting: operator siz bilan bog‘lana olmasa, buyurtma kechikishi mumkin.'
                ]
            },
            {
                h: 'Buyurtma holatlari',
                list: [
                    ['Qabul qilindi', 'buyurtma tizimga tushdi, to‘lov kartangizdan yechildi.'],
                    ['Jarayonda', 'buyurtma tayyorlanmoqda va qadoqlanmoqda.'],
                    ['Yetkazilmoqda', 'buyurtma kuryerga yoki pochtaga topshirildi.'],
                    ['Yetkazildi', 'buyurtma sizga yetib keldi.']
                ],
                p: ['Holatni “Mening profilim” → “Buyurtmalarim” bo‘limida kuzatib borasiz.']
            },
            {
                h: 'Buyurtmani qabul qilish',
                p: ['Buyurtmani olayotganda qadoq butunligini tekshiring. Qadoq shikastlangan yoki mahsulot buyurtmangizga mos kelmasa, kuryer oldida ayting va bizga darhol Telegram orqali yozing.']
            }
        ]
    },
    returns: {
        title: 'Qaytarish va almashtirish',
        lead: 'Kosmetika va vitaminlar shaxsiy gigiyena mahsulotlari, shuning uchun ularni qaytarish shartlari alohida.',
        adminKey: 'return_policy',
        adminTitle: 'Qaytarish shartlari',
        sections: [
            {
                h: 'Buyurtmani bekor qilish',
                p: [
                    'Buyurtma “Qabul qilindi” holatida bo‘lsa, uni “Buyurtmalarim” bo‘limida o‘zingiz bekor qilishingiz mumkin. To‘langan summa o‘sha zahoti to‘lov qilgan kartangizga qaytadi.',
                    'Buyurtma “Jarayonda” holatiga o‘tgan bo‘lsa, bekor qilish uchun bizga Telegram orqali yozing.'
                ]
            },
            {
                h: 'Qachon almashtiramiz yoki qaytaramiz',
                list: [
                    ['Noto‘g‘ri mahsulot', 'siz buyurtma qilgan mahsulot emas, boshqasi kelgan bo‘lsa.'],
                    ['Shikastlangan mahsulot', 'qadoq yoki mahsulot yo‘lda shikastlangan bo‘lsa.'],
                    ['Muddati o‘tgan mahsulot', 'yaroqlilik muddati tugagan mahsulot kelgan bo‘lsa.']
                ],
                p: ['Bunday holatda mahsulotni ochmang va ishlatmang. Buyurtma raqami va mahsulot rasmini Telegram orqali yuboring, biz almashtirib beramiz yoki pulni qaytaramiz.']
            },
            {
                h: 'Qaytarilmaydigan holatlar',
                p: ['Gigiyena sababli ochilgan yoki ishlatilgan kosmetika va vitaminlar, shuningdek “yoqmadi” yoki “teri turimga to‘g‘ri kelmadi” degan sabab bilan qaytarilmaydi. Tanlashda ikkilansangiz, buyurtmadan oldin bizga yozing — mos mahsulot tanlashga yordam beramiz.']
            }
        ]
    },
    privacy: {
        title: 'Maxfiylik siyosati',
        lead: 'Qaysi ma’lumotlaringizni saqlaymiz, nima uchun va ular qanday himoyalanadi.',
        sections: [
            {
                h: 'Qanday ma’lumot saqlanadi',
                list: [
                    ['Hisob', 'ism-familiya, username, telefon raqami va email.'],
                    ['Parol', 'ochiq holda emas, faqat bcrypt bilan shifrlangan ko‘rinishda saqlanadi. Parolingizni hatto biz ham ko‘ra olmaymiz.'],
                    ['Manzil', 'buyurtmalaringizdagi manzillar va siz saqlagan doimiy manzil.'],
                    ['Buyurtmalar', 'mahsulotlar, summa, holat va izohlaringiz.'],
                    ['Kartalar', 'faqat karta turi, oxirgi 4 ta raqami, egasining ismi, amal qilish muddati va siz kiritgan balans. To‘liq karta raqami va CVV hech qachon saqlanmaydi.'],
                    ['Xabarlar', 'Aloqa sahifasidan yuborgan ismingiz, kontaktingiz va xabaringiz.']
                ]
            },
            {
                h: 'Nima uchun kerak',
                p: ['Ma’lumotlaringiz faqat buyurtmani rasmiylashtirish, yetkazib berish, siz bilan bog‘lanish va savollaringizga javob berish uchun ishlatiladi. Ularni sotmaymiz va reklama uchun boshqalarga bermaymiz. Manzil va telefon raqami faqat buyurtmani yetkazib beruvchiga beriladi.']
            },
            {
                h: 'Qanday himoyalanadi',
                p: ['Sayt HTTPS orqali ishlaydi, kirish JWT tokeni bilan tekshiriladi, kiritilgan har bir ma’lumot serverda tekshiriladi va kirishga urinishlar soni cheklangan. Har bir foydalanuvchi faqat o‘z buyurtmalari va kartalarini ko‘ra oladi.']
            },
            {
                h: 'Brauzeringizda nima saqlanadi',
                p: ['Savat va sevimlilar ro‘yxati brauzeringizning localStorage xotirasida saqlanadi. Kirish tokeni “Meni eslab qol” belgilansa localStorage’da, aks holda faqat oyna yopilguncha sessionStorage’da turadi. Reklama yoki kuzatuv cookie’lari ishlatilmaydi. Ayrim mahsulot rasmlari brendlarning o‘z saytlaridan yuklanadi.']
            },
            {
                h: 'Sizning huquqlaringiz',
                p: ['Profilingizdagi ism, telefon va manzilni istalgan vaqtda o‘zgartirishingiz, kartalarni o‘chirishingiz mumkin. Hisobingizni butunlay o‘chirmoqchi bo‘lsangiz, bizga Telegram orqali yozing.']
            }
        ]
    },
    terms: {
        title: 'Foydalanish shartlari',
        lead: 'Dia.Beauty saytidan foydalanish va xarid qilish qoidalari.',
        sections: [
            {
                h: 'Hisob',
                p: ['Buyurtma berish uchun ro‘yxatdan o‘tishingiz kerak. Ma’lumotlaringizni to‘g‘ri kiriting va parolingizni boshqalarga bermang. Hisobingizdan qilingan harakatlar uchun o‘zingiz javob berasiz.']
            },
            {
                h: 'Narxlar va mahsulotlar',
                p: [
                    'Narxlar o‘zbek so‘mida ko‘rsatiladi va o‘zgarishi mumkin. Buyurtma berilgan paytdagi narx o‘sha buyurtma uchun o‘zgarmaydi.',
                    'Mahsulot rasmlari va tavsiflari ma’lumot uchun berilgan; qadoq dizayni ishlab chiqaruvchi tomonidan o‘zgartirilishi mumkin.'
                ]
            },
            {
                h: 'To‘lov',
                p: ['To‘lov hisobingizga qo‘shilgan karta orqali amalga oshiriladi: buyurtma summasi tanlangan karta balansidan yechiladi. Balans yetmasa, buyurtma berilmaydi. Buyurtma bekor qilinsa, summa o‘sha kartaga qaytariladi.']
            },
            {
                h: 'Salomatlik haqida eslatma',
                p: ['Vitaminlar va biologik faol qo‘shimchalar dori vositasi emas. Homiladorlik, emizish davrida, surunkali kasallik bo‘lsa yoki doimiy dori qabul qilsangiz, ishlatishdan oldin shifokor bilan maslahatlashing. Kosmetikani yuzga surtishdan oldin terining kichik qismida sinab ko‘ring.']
            },
            {
                h: 'Yetkazib berish va qaytarish',
                p: ['Yetkazib berish va qaytarish “Yetkazib berish” hamda “Qaytarish va almashtirish” sahifalarida yozilgan shartlar asosida amalga oshiriladi.']
            },
            {
                h: 'Shartlarning o‘zgarishi',
                p: ['Bu shartlar yangilanishi mumkin; sahifa tepasida oxirgi yangilanish sanasi ko‘rsatiladi. Savollaringiz bo‘lsa, Aloqa sahifasi orqali yozing.']
            }
        ]
    }
};
