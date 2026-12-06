// Dia.Beauty starter catalog used by `npm run seed`.
//
// Prices: taken in USD from the brand's official store (Korean brands) or
// from iHerb (US supplements), then converted to UZS with the Central Bank
// of Uzbekistan rate below and rounded UP to the nearest 1 000 so'm.
// Where the official store showed a sale, `usd` is the sale price and
// `compareUsd` the regular price, so the product appears in "Aksiya".
// Stock numbers are placeholders - set real stock in the admin panel.

const USD_RATE = 12045.97;           // cbu.uz, 03.12.2026
const RATE_DATE = '2026-12-03';
const toUzs = (usd) => (usd == null ? null : Math.ceil((usd * USD_RATE) / 1000) * 1000);

// ---------------------------------------------------------------- categories
// [slug, name, description, parentSlug, sortOrder]
// The shop has three sections only; brands are the second level.
const CATEGORIES = [
    ['skincare', 'Skincare', 'Koreya teri parvarishi vositalari', null, 1],
    ['vitamins', 'Vitaminlar', 'AQShdan keltirilgan vitaminlar, minerallar va BADlar', null, 2],
    ['makeup', 'Makeup', 'Koreya dekorativ kosmetikasi', null, 3]
];

// Product rows below keep a short "type" (toners, minerals, ...) for
// readability; each type belongs to one of the three sections above.
const SECTION_OF = {
    'vitamins-basic': 'vitamins', minerals: 'vitamins', supplements: 'vitamins', 'womens-health': 'vitamins',
    'mens-health': 'vitamins', 'kids-vitamins': 'vitamins', immunity: 'vitamins', energy: 'vitamins',
    cleansers: 'skincare', toners: 'skincare', serums: 'skincare', moisturizers: 'skincare',
    sunscreens: 'skincare', masks: 'skincare', treatments: 'skincare',
    lips: 'makeup', cushions: 'makeup', foundations: 'makeup', blush: 'makeup', eyes: 'makeup', 'makeup-other': 'makeup'
};

// Contact details shown on the site (admin can change them later)
const DEFAULT_SETTINGS = {
    telegram_username: 'theeemiy',
    telegram_channel: 'goods_fromKorea',
    instagram: 'korean_american_products'
};

// ------------------------------------------------------------ text templates
const SUPP_USAGE = 'Qadoqdagi yo‘riqnomada ko‘rsatilgan dozada, ovqat bilan birga qabul qiling. '
    + 'Homiladorlik, emizish davrida yoki doimiy dori qabul qilayotgan bo‘lsangiz, avval shifokor bilan maslahatlashing.';
const SUPP_STORAGE = 'Quruq va salqin (25 °C dan past) joyda, quyosh nuridan va bolalar qo‘li yetmaydigan joyda saqlang. Qopqog‘ini mahkam yoping.';
const SUPP_SHELF = 'Yaroqlilik muddati qadoqda ko‘rsatilgan';

const COS_STORAGE = 'Xona haroratida (15–25 °C), to‘g‘ridan-to‘g‘ri quyosh nuridan uzoqda saqlang. Ishlatgandan keyin qopqog‘ini yoping.';
const COS_SHELF = 'Ochilmagan holda — qadoqdagi muddatgacha; ochilgandan keyin 12 oy ichida ishlating';
const SUN_SHELF = 'Ochilmagan holda — qadoqdagi muddatgacha; ochilgandan keyin 6–12 oy ichida ishlating';

const USAGE = {
    cleanser: 'Nam yuzga oz miqdorda surting, ko‘pirtirib 30–60 soniya yumshoq massaj qiling va iliq suv bilan yuving. Ertalab va kechqurun ishlatish mumkin.',
    oil: 'Quruq qo‘l bilan quruq yuzga 2–3 marta bosib oling, makiyaj va quyosh kremi eriguncha massaj qiling. Ozgina suv qo‘shib emulsiyaga aylantiring va yuving. Keyin ko‘pikli yuvish vositasidan foydalaning.',
    toner: 'Yuzni yuvgandan keyin kaft yoki paxta disk bilan yuz va bo‘yinga surting, yengil urib singdiring. Ertalab va kechqurun.',
    serum: 'Tonerdan keyin 2–3 tomchini yuzga surting va yengil urib singdiring. Ustidan namlantiruvchi krem surting.',
    cream: 'Parvarishning oxirgi bosqichida yetarli miqdorni yuz va bo‘yinga surting, to‘liq singguncha yengil massaj qiling.',
    sun: 'Parvarishning oxirgi bosqichida, quyoshga chiqishdan 15–20 daqiqa oldin yuz va bo‘yinga yetarli miqdorda surting. Har 2–3 soatda qayta surting.',
    mask: 'Toza yuzga ko‘z va lab atrofidan tashqari teng qatlam qilib surting, yo‘riqnomada ko‘rsatilgan vaqt kuting va iliq suv bilan yuving (yoki tungi niqob bo‘lsa, ertalab yuving).',
    spot: 'Toza teriga faqat kerakli joyga nuqtali qilib surting. Kuniga 1–2 marta.',
    lip: 'Toza lablarga to‘g‘ridan-to‘g‘ri surting. Kun davomida kerak bo‘lganda qayta surting.',
    pad: 'Yuzni yuvgandan keyin bitta diskni olib, yuzni ichkaridan tashqariga qarab arting. Ko‘z atrofiga tegizmang. Haftasiga 2–3 marta yoki teri moslashgach har kuni.',
    eye: 'Kechqurun va ertalab ko‘z atrofiga oz miqdorda nuqtali qilib surting va barmoq uchi bilan yengil urib singdiring.'
};

// Short helpers for building rows
const supp = (sub, brand, name, volume, usd, benefits, extra = {}) => ({
    sub, brand, name, volume, usd, origin: 'USA', benefits,
    usage: SUPP_USAGE, storage: SUPP_STORAGE, shelf: SUPP_SHELF, ...extra
});
const cos = (sub, brand, name, volume, usd, usageKey, benefits, extra = {}) => ({
    sub, brand, name, volume, usd, origin: 'Korea', benefits,
    usage: USAGE[usageKey], storage: COS_STORAGE, shelf: usageKey === 'sun' ? SUN_SHELF : COS_SHELF, ...extra
});

const IHERB = 'https://www.iherb.com';
const CDN = 'https://cdn.shopify.com/s/files/1';
// Product photos for supplements and a few brands come from Vitacost (iHerb group store).
const VC = 'https://cdn.shopify.com/s/files/1/0804/8974/2651/files/';

// ------------------------------------------------------------------ products
const PRODUCTS = [
    // ===== NOW Foods (iHerb) =====
    supp('minerals', 'NOW Foods', 'Magnesium Glycinate 100 mg', '180 tabletka', 19.59,
        'Yaxshi so‘riladigan magniy glitsinat. Ishlab chiqaruvchiga ko‘ra mushak va asab tizimi faoliyatini, sokin uyquni qo‘llab-quvvatlaydi.',
        { bestseller: true, image: `${VC}62_cca99c7f-df1c-4c25-ac33-6705f88d9aa9.jpg?v=1781990457`, source: IHERB }),
    supp('vitamins-basic', 'NOW Foods', 'Vitamin D3 & K2', '120 kapsula', 7.58,
        'D3 va K2 vitaminlari birikmasi: suyak va tishlar salomatligi, kalsiyning to‘g‘ri so‘rilishi uchun.',
        { bestseller: true, image: `${VC}132_13802ada-7e01-4c51-be32-282a1f6f58d0.jpg?v=1781993504`, source: IHERB }),
    supp('supplements', 'NOW Foods', 'Omega-3 Fish Oil 1000 mg', '100 softgel', 7.95,
        'EPA va DHA manbai. Yurak-qon tomir, miya va ko‘z salomatligini qo‘llab-quvvatlaydi.', { image: `${VC}58_0f725dca-60ad-4d14-a4b0-fec842e512ad.jpg?v=1795064935`, source: IHERB }),
    supp('immunity', 'NOW Foods', 'Zinc 50 mg', '100 tabletka', 4.21,
        'Rux glyukonat. Immunitet, teri va soch salomatligi uchun muhim mineral.', { image: `${VC}30_191971a6-db1e-4b39-b396-571ee6510088.jpg?v=1781990539`, source: IHERB }),
    supp('immunity', 'NOW Foods', 'Liposomal Vitamin C 500 mg', '120 kapsula', 14.04,
        'Liposomal shakldagi C vitamini — yaxshi so‘riladi. Immunitet va antioksidant himoya uchun.', { image: `${VC}60_734c6523-ab9f-497d-b025-11bb6f35e12a.jpg?v=1781998148`, source: IHERB, isNew: true }),
    supp('womens-health', 'NOW Foods', 'Biotin 5000 mcg', '120 kapsula', 10.37,
        'B7 vitamini (biotin). Soch, teri va tirnoqlar salomatligini qo‘llab-quvvatlaydi.', { image: `${VC}68_57ebf1f6-40ba-4402-9849-bb327086f4f2.jpg?v=1781994093`, source: IHERB }),
    supp('energy', 'NOW Foods', 'KSM-66 Ashwagandha 600 mg', '90 kapsula', 18.63,
        'KSM-66 ashvaganda ildizi ekstrakti. Stressga moslashish va umumiy tetiklik uchun.', { image: `${VC}8_111c85aa-dc6f-44f1-ad57-52ace3f71597.jpg?v=1781951186`, source: IHERB }),
    supp('supplements', 'NOW Foods', 'Probiotic-10', '100 kapsula', 23.42,
        '10 xil probiotik shtammi. Ichak mikroflorasi va hazm qilishni qo‘llab-quvvatlaydi.', { image: `${VC}69_5e6386b7-52b0-4505-be45-d8919aea0744.jpg?v=1781991043`, source: IHERB }),
    supp('minerals', 'NOW Foods', 'Iron 36 mg', '90 kapsula', 9.57,
        'Temir bisglitsinat — oshqozonga yumshoq ta’sir qiluvchi temir shakli.', { image: `${VC}61_bfde484d-a443-439b-bbfd-01a26f48a3c9.jpg?v=1789628280`, source: IHERB }),
    supp('mens-health', 'NOW Foods', 'L-Arginine 1000 mg', '120 tabletka', 17.04,
        'L-arginin aminokislotasi. Qon aylanishi va jismoniy faollikni qo‘llab-quvvatlaydi.', { image: `${VC}59_ec017b2d-23e1-4681-a1f3-c71d06d11880.jpg?v=1791253500`, source: IHERB }),

    // ===== Solgar (iHerb) =====
    supp('supplements', 'Solgar', 'Omega-3 EPA & DHA Triple Strength 950 mg', '100 softgel', 32.05,
        'Uch karra konsentrlangan omega-3. Yurak, miya va bo‘g‘imlar salomatligi uchun.',
        { bestseller: true, image: `${VC}132_6d7b54e4-cda2-49b8-ac4b-faad96094cfd.jpg?v=1781993635`, source: IHERB }),
    supp('womens-health', 'Solgar', 'Gentle Iron 25 mg', '90 kapsula', 9.65,
        'Oshqozonga yumshoq temir bisglitsinat. Ich qotishiga sabab bo‘lmasligi bilan tanilgan.', { image: `${VC}127_3341a71e-1d76-437f-9e8c-43c6660beea0.jpg?v=1785543690`, source: IHERB }),
    supp('vitamins-basic', 'Solgar', 'Vitamin D3 5000 IU', '100 softgel', 13.13,
        'Yuqori dozali D3 vitamini. Suyaklar, immunitet va kayfiyat uchun.', { image: `${VC}112_9bdf9c0e-9ab4-47e7-acd7-a9a6059af099.jpg?v=1781997008`, source: IHERB }),
    supp('energy', 'Solgar', 'B-Complex "100"', '100 kapsula', 18.92,
        'B guruhi vitaminlari kompleksi. Energiya almashinuvi va asab tizimi uchun.', { image: `${VC}94_c7a23627-9e36-47c5-91e1-67adf33da691.jpg?v=1781997499`, source: IHERB }),
    supp('womens-health', 'Solgar', 'Skin, Nails & Hair, Advanced MSM Formula', '60 tabletka', 12.31,
        'MSM, C vitamini, rux va mis. Soch, teri va tirnoq go‘zalligi uchun mashhur formula.',
        { bestseller: true, image: `${VC}65_517f3599-27b1-4ce9-8323-ec16547eecd1.jpg?v=1781993403`, source: IHERB }),
    supp('immunity', 'Solgar', 'Ester-C Plus Vitamin C 500 mg', '100 kapsula', 12.74,
        'Ester-C — oshqozonga yumshoq C vitamini. Immunitet va kollagen hosil bo‘lishi uchun.', { image: `${VC}111_32f27da2-e875-4cb8-badf-3a60de463d6f.jpg?v=1781991257`, source: IHERB }),
    supp('womens-health', 'Solgar', 'Folate 666 mcg DFE', '250 tabletka', 11.19,
        'Foliy kislotasi. Homiladorlikni rejalashtirayotgan ayollar uchun muhim vitamin.', { image: `${VC}78_bde39395-914d-439e-aa76-baef0bbfeb31.jpg?v=1782003441`, source: IHERB }),
    supp('minerals', 'Solgar', 'Magnesium with Vitamin B6', '100 tabletka', 9.06,
        'Magniy va B6 vitamini birikmasi. Asab tizimi va mushaklar uchun.', { image: `${VC}24_3f531429-c293-427c-9090-8148f7999a4f.jpg?v=1781990310`, source: IHERB }),

    // ===== Solaray (iHerb) =====
    supp('minerals', 'Solaray', 'High Absorption Magnesium Glycinate', '120 kapsula', 18.39,
        'Yuqori so‘riluvchan magniy glitsinat. Mushak bo‘shashishi va sokin uyqu uchun.', { image: `${VC}30_3a68fd59-876b-4263-85ef-76c3f1e4d6fa.jpg?v=1781990760`, source: IHERB }),
    supp('vitamins-basic', 'Solaray', 'Vitamin D3 + K2', '60 kapsula', 18.39,
        'D3 va K2 (MK-7). Kalsiyni suyaklarga yo‘naltirishga yordam beradi.', { image: `${VC}100_237d4216-76dd-4012-ad82-d6f2e9ee1764.jpg?v=1781991207`, source: IHERB }),
    supp('kids-vitamins', 'Solaray', 'Kids Vitamins & Minerals Chewable, Black Cherry', '120 chaynaladigan tabletka', 16.09,
        'Bolalar uchun chaynaladigan multivitamin, olcha ta’mli. Kunlik vitamin va minerallar.',
        { image: `${VC}57_ab28f715-effa-463b-808c-8f641c47f2f1.jpg?v=1781991445`, source: IHERB, isNew: true, usage: 'Qadoqda ko‘rsatilgan yoshga mos dozada, ovqat bilan bering. Bolangizga berishdan oldin pediatr bilan maslahatlashing.' }),
    supp('mens-health', 'Solaray', 'Tongkat Ali 400 mg', '60 kapsula', 15.39,
        'Tongkat ali ildizi ekstrakti. Erkaklar uchun tetiklik va jismoniy faollikni qo‘llab-quvvatlaydi.', { image: `${VC}56_4ff1c847-f524-45ad-b003-2e013e1fd44e.jpg?v=1781994347`, source: IHERB }),
    supp('mens-health', 'Solaray', 'Zinc Copper with Kelp & Pumpkin Seed', '100 kapsula', 11.89,
        'Rux va mis, qo‘ng‘ir suv o‘ti va qovoq urug‘i bilan. Erkaklar salomatligi uchun.', { image: `${VC}55_7d7cbae1-9cac-4512-8df2-aea5a0e0234a.jpg?v=1781991918`, source: IHERB }),
    supp('womens-health', 'Solaray', 'Vitex 400 mg', '100 kapsula', 10.19,
        'Vitex (Chasteberry) mevasi. Ayollar gormonal muvozanatini qo‘llab-quvvatlashda an’anaviy foydalaniladi.', { image: `${VC}63_4c3ac02c-79f6-4b31-a54a-963ced79741c.jpg?v=1781997343`, source: IHERB }),
    supp('minerals', 'Solaray', 'Calcium Magnesium Zinc', '100 kapsula', 12.69,
        'Kalsiy, magniy va rux birikmasi. Suyak va tishlar uchun.', { image: `${VC}40_f385a65f-1bcb-4cb5-abe6-e94da30821dc.jpg?v=1781994069`, source: IHERB }),

    // ===== SKIN1004 (skin1004.com) =====
    cos('serums', 'SKIN1004', 'Madagascar Centella Ampoule', '100 ml', 19.80, 'serum',
        'Madagaskar sentella ekstrakti 100%. Qizarish va tirnalishni tinchlantiradi, terini namlaydi. Sezgir teri uchun.',
        { compareUsd: 22.00, bestseller: true, image: `${CDN}/0590/4538/0253/files/skin1004-ampoule-serum-centella-ampoule-1253199402.jpg?v=1786012992`, source: 'https://skin1004.com' }),
    cos('sunscreens', 'SKIN1004', 'Hyalu-Cica Water-Fit Sun Serum SPF50+', '50 ml', 17.10, 'sun',
        'Serum teksturali yengil quyosh kremi. Oq iz qoldirmaydi, gialuron va sentella bilan namlaydi.',
        { compareUsd: 19.00, bestseller: true, image: '/assets/images/products/skin1004-sun-serum.jpg', source: 'https://skin1004.com' }),
    cos('toners', 'SKIN1004', 'Probio-Cica Essence Toner', '210 ml', 21.00, 'toner',
        'Probiotik va sentella bilan essensiya-toner. Teri to‘sig‘ini mustahkamlaydi va silliqlaydi.',
        { image: `${CDN}/0590/4538/0253/files/skin1004-toner-210-ml-probio-cica-essence-toner-40032155336950.png?v=1709706722`, source: 'https://skin1004.com' }),
    cos('treatments', 'SKIN1004', 'Tea-Trica Spot Cream', '20 ml', 13.30, 'spot',
        'Choy daraxti va sentella bilan nuqtali krem. Toshmalar va yallig‘langan joylarni tinchlantiradi.',
        { compareUsd: 19.00, image: `${CDN}/0590/4538/0253/files/skin1004-tea-trica-spot-cream-40537571131638.png?v=1715325774`, source: 'https://skin1004.com' }),
    cos('masks', 'SKIN1004', 'Poremizing Quick Clay Stick Mask', '27 g', 22.00, 'mask',
        'Stik shaklidagi gil niqob. G‘ovaklarni tozalaydi va yog‘ ajralishini kamaytiradi.',
        { image: `${CDN}/0590/4538/0253/files/skin1004-mask-pad-27g-poremizing-quick-clay-stick-mask-1259546235.png?v=1790066589`, source: 'https://skin1004.com' }),

    // ===== Anua (anua.us) =====
    cos('toners', 'Anua', 'Heartleaf 77% Soothing Toner', '250 ml', 23.00, 'toner',
        '77% heartleaf ekstrakti. Sezgir va qizarishga moyil terini tinchlantiradi, pH 5.5.',
        { bestseller: true, image: `${CDN}/0753/1429/9158/files/anua-us-toner-heartleaf-77-soothing-toner-1239193744.jpg?v=1779181932`, source: 'https://anua.us' }),
    cos('cleansers', 'Anua', 'Heartleaf Pore Control Cleansing Oil', '200 ml', 22.00, 'oil',
        'Gidrofil moy: makiyaj, SPF va qora nuqtalarni eritadi, terini quritmaydi.',
        { bestseller: true, image: `${CDN}/0753/1429/9158/files/anua-us-cleanser-heartleaf-pore-control-cleansing-oil-1239193742.jpg?v=1779181871`, source: 'https://anua.us' }),
    cos('serums', 'Anua', 'Rice Ceramide 7 Hydrating Barrier Serum', null, 23.00, 'serum',
        'Guruch ekstrakti va 7 xil seramid. Teri to‘sig‘ini tiklaydi, chuqur namlaydi.',
        { isNew: true, image: `${CDN}/0753/1429/9158/files/anua-us-ampoule-serum-rice-ceramide-7-hydrating-barrier-serum-1239193730.jpg?v=1779178029`, source: 'https://anua.us' }),
    cos('moisturizers', 'Anua', 'PDRN Collagen Peptide Glow Rich Cream', null, 35.00, 'cream',
        'PDRN, kollagen va peptidlar bilan to‘yimli krem. Elastiklik va yorqinlik uchun.',
        { isNew: true, image: `${CDN}/0753/1429/9158/files/anua-us-moisturizer-pdrn-collagen-peptide-glow-rich-cream-1268283592.jpg?v=1794999189`, source: 'https://anua.us' }),

    // ===== Round Lab (official store blocks automated access; Ulta list price, authorised retailer) =====
    cos('toners', 'Round Lab', '1025 Dokdo Toner', '200 ml', 16.99, 'toner',
        'Dokdo orolining dengiz suvi bilan yumshoq eksfoliatsiyalovchi toner. Yog‘-namlik muvozanati uchun.',
        { bestseller: true, image: `${VC}57_e93dddf6-a7cf-4c66-bb64-48ede8302fb1.jpg?v=1781957263`, source: 'https://www.ulta.com/brand/round-lab' }),
    cos('sunscreens', 'Round Lab', 'Birch Juice Moisturizing UVLock Sunscreen SPF45', '50 ml', 24.99, 'sun',
        'Qayin sharbati va gialuron kislotasi bilan namlantiruvchi quyosh kremi. Quruq teri uchun.',
        { image: `${VC}20_26926992-b16f-4499-b465-501d593f4467.jpg?v=1781958797`, source: 'https://www.ulta.com/brand/round-lab' }),

    // ===== AXIS-Y (axis-y.com) =====
    cos('serums', 'AXIS-Y', 'Triple PDRN Barrier Boost Serum', null, 18.99, 'serum',
        'Uch xil PDRN bilan serum. Teri to‘sig‘ini kuchaytiradi va tiklanishni tezlashtiradi.',
        { isNew: true, image: `${CDN}/0578/0157/2530/files/2608_TriplePDRNBarrierBoostSerum_01.png?v=1787549391`, source: 'https://axis-y.com' }),
    cos('serums', 'AXIS-Y', 'Artichoke Intensive Skin Barrier Ampoule', null, 17.99, 'serum',
        'Artishok ekstrakti bilan ampula. G‘ovaklarni toraytiradi va terini mustahkamlaydi.',
        { image: `${CDN}/0578/0157/2530/files/475348effd6c0dea346d925a628b9b92.png?v=1781505709`, source: 'https://axis-y.com' }),
    cos('moisturizers', 'AXIS-Y', 'Panthenol 10 Skin Smoothing Shield Cream', null, 16.99, 'cream',
        '10% pantenol bilan himoya kremi. Quruqlik va tirnalishni kamaytiradi.',
        { image: `${CDN}/0578/0157/2530/files/18fb02e9ae2b81a06b971c5b3a55800e.png?v=1781505875`, source: 'https://axis-y.com' }),
    cos('cleansers', 'AXIS-Y', 'Kojic Yuzu Pack Cleanser', null, 17.99, 'cleanser',
        'Kojik kislota va yuzu bilan niqob-yuvish vositasi. Rangni tekislaydi va yorqinlik beradi.',
        { image: `${CDN}/0578/0157/2530/files/KojicYuzuPackCleanser_1.png?v=1782968927`, source: 'https://axis-y.com' }),
    cos('lips', 'AXIS-Y', 'Vita Glow Lip Oil — Chilled Berry', '4.5 g', 11.99, 'lip',
        'Vitaminli lab moyi, rezavor tusli. Lablarni namlaydi va tabiiy yaltiroq beradi.',
        { image: `${CDN}/0578/0157/2530/files/1b63e20d165a2630f2050e022500516d.png?v=1781509603`, source: 'https://axis-y.com' }),
    cos('lips', 'AXIS-Y', 'Vita Glow Lip Oil — Cozy Fig', '4.5 g', 11.99, 'lip',
        'Vitaminli lab moyi, anjir tusli. Lablarni yumshatadi, yopishqoqlik qoldirmaydi.',
        { image: `${CDN}/0578/0157/2530/files/a9d99e0c967f786ca548c99d227b0e60.png?v=1781509627`, source: 'https://axis-y.com' }),
    cos('lips', 'AXIS-Y', 'Vita Glow Lip Oil — Dreamy Olive', '4.5 g', 11.99, 'lip',
        'Vitaminli lab moyi, zaytun tusli. Shaffof yaltiroqlik va namlik.',
        { isNew: true, image: `${CDN}/0578/0157/2530/files/76747ae48635b0c1602cdb688f484822.png?v=1781509652`, source: 'https://axis-y.com' }),

    // ===== Medicube (medicube.us) =====
    cos('masks', 'Medicube', 'Collagen Night Wrapping Mask', null, 24.00, 'mask',
        'Tungi plyonka-niqob. Kollagen bilan terini elastik va yaltiroq qiladi. Ertalab olib tashlanadi.',
        { bestseller: true, image: `${CDN}/0156/3905/2336/files/00_6d878aff-381d-4cd6-b9e1-d8b924225025.jpg?v=1766713832`, source: 'https://medicube.us' }),

    // ===== Dr.Althea (official store unreachable; Vitacost listed price) =====
    cos('moisturizers', 'Dr.Althea', '345 Relief Cream', '50 ml', 27.00, 'cream',
        'Niatsinamid, pantenol va opuntsiya bilan yengil gel-krem. Toshmadan keyingi dog‘lar va qizarish uchun.',
        { bestseller: true, image: `${VC}17_f50ee300-d040-4766-846e-1977c660f86e.jpg?v=1781994508`, source: 'https://www.vitacost.com' }),

    // ===== beplain (official Olive Young Global brand store) =====
    cos('cleansers', 'beplain', 'Mung Bean pH-Balanced Cleansing Foam', '160 ml', 20.90, 'cleanser',
        'Mosh (mung bean) ekstrakti bilan yumshoq ko‘pik. G‘ovaklarni tozalaydi, terini tortmaydi.',
        { image: `${VC}91_82a483e1-06dc-49d9-bb1e-9e96db0a2527.jpg?v=1781924428`, source: 'https://us.oliveyoung.com/brands/B00306' }),
    cos('cleansers', 'beplain', 'Mung Bean Cleansing Oil', '200 ml', 23.10, 'oil',
        'Moshli gidrofil moy. Makiyaj va qora nuqtalarni yumshoq eritadi.',
        { image: `${VC}56_856e35b9-bcc1-4b35-a71c-5f1febcfbb3f.jpg?v=1781907631`, source: 'https://us.oliveyoung.com/brands/B00306' }),
    cos('masks', 'beplain', 'Mung Bean Pore Clay Mask', '120 ml', 20.79, 'mask',
        'Mosh va gil niqob. Ortiqcha yog‘ni yutadi, g‘ovaklarni tozalaydi.',
        { image: `${VC}44_81d453b0-02c9-48d7-9d74-fb39a6477423.jpg?v=1781892369`, source: 'https://us.oliveyoung.com/brands/B00306' }),

    // ===== Beauty of Joseon (beautyofjoseon.com) =====
    cos('sunscreens', 'Beauty of Joseon', 'Relief Sun: Rice + Niacinamide SPF50+', '50 ml', 18.00, 'sun',
        'Kremsimon yengil quyosh kremi, guruch ekstrakti bilan. Oq iz qoldirmaydi, har kunlik foydalanish uchun.',
        { bestseller: true, image: `${CDN}/0558/4135/7989/files/03_0805__-_ROW.jpg?v=1787196277`, source: 'https://beautyofjoseon.com' }),
    cos('serums', 'Beauty of Joseon', 'Glow Serum: Propolis + Niacinamide', '30 ml', 15.30, 'serum',
        'Propolis va niatsinamid. Toshmalarni tinchlantiradi, teri rangini tekislaydi va yorqinlik beradi.',
        { compareUsd: 17.00, bestseller: true, image: `${CDN}/0558/4135/7989/files/glow-serum-propolis-niacinamide-1-front.webp?v=1770278801`, source: 'https://beautyofjoseon.com' }),
    cos('moisturizers', 'Beauty of Joseon', 'Dynasty Cream', '30 ml', 15.00, 'cream',
        'Guruch suvi va jenshen bilan an’anaviy koreys kremi. Chuqur namlaydi va yorqinlik beradi.',
        { image: `${CDN}/0558/4135/7989/files/dynasty-cream-1-front.webp?v=1770618339`, source: 'https://beautyofjoseon.com' }),
    cos('moisturizers', 'Beauty of Joseon', 'Red Bean Water Gel', '100 ml', 16.20, 'cream',
        'Qizil loviya bilan yengil gel. Yog‘li va aralash teri uchun namlik va g‘ovak nazorati.',
        { compareUsd: 18.00, image: `${CDN}/0558/4135/7989/files/red-bean-water-gel-1-front.webp?v=1770286899`, source: 'https://beautyofjoseon.com' }),
    cos('cleansers', 'Beauty of Joseon', 'Ginseng Cleansing Oil', '210 ml', 20.00, 'oil',
        'Jenshen urug‘i moyi bilan gidrofil moy. Makiyajni yumshoq eritadi, terini oziqlantiradi.',
        { image: `${CDN}/0558/4135/7989/files/cleansing_oil_renewal_with_badge.png?v=1791427332`, source: 'https://beautyofjoseon.com' }),
    cos('treatments', 'Beauty of Joseon', 'Revive Eye Serum: Ginseng + Retinal', '30 ml', 17.00, 'eye',
        'Jenshen va retinal bilan ko‘z atrofi serumi. Mayda ajinlar va qorayishga qarshi.',
        { image: `${CDN}/0558/4135/7989/files/revive-eye-serum-ginseng-retinal-1-front.webp?v=1770287139`, source: 'https://beautyofjoseon.com' }),
    cos('toners', 'Beauty of Joseon', 'Green Plum Refreshing Toner: AHA + BHA', '150 ml', 18.00, 'toner',
        'Yashil olxo‘ri, AHA va BHA bilan toner. O‘lik hujayralarni yumshoq tozalaydi.',
        { image: `${CDN}/0558/4135/7989/files/green-plum-refreshing-toner-aha-bha-1-front.webp?v=1770279162`, source: 'https://beautyofjoseon.com' }),
    cos('foundations', 'Beauty of Joseon', 'Tinted Mineral Dayscreen SPF30', '40 ml', 20.00, 'sun',
        'Tusli mineral quyosh kremi: yengil tonal qoplama va SPF30 himoya bir mahsulotda.',
        { image: `${CDN}/0558/4135/7989/files/04_0612_23N.jpg?v=1781575304`, source: 'https://beautyofjoseon.com' }),

    // ===== celimax (celimax.us) =====
    cos('moisturizers', 'celimax', 'Pore + Dark Spot Brightening Cream', '35 ml', 16.80, 'cream',
        'G‘ovaklar va pigment dog‘lariga qarshi yorituvchi krem.',
        { image: `${CDN}/0400/6930/0374/files/celimax-pore-dark-spot-brightening-cream-1265127388.png?v=1793250609`, source: 'https://celimax.us' }),
    cos('toners', 'celimax', 'Dual Barrier Creamy Toner', '150 ml', 15.40, 'toner',
        'Kremsimon toner: quruq teriga namlik va to‘siq himoyasi.',
        { image: `${CDN}/0400/6930/0374/files/celimax-150ml-dual-barrier-creamy-toner-1234223780.jpg?v=1777029369`, source: 'https://celimax.us' }),
    cos('treatments', 'celimax', 'The Vita-A Retinal Shot Tightening Booster', '15 ml', 16.80, 'serum',
        'Retinal bilan konsentrlangan buster. Elastiklik va silliq teri uchun. Kechqurun ishlating, kunduzi SPF majburiy.',
        { isNew: true, image: `${CDN}/0400/6930/0374/files/celimax-serum-ampoule-1-viral-the-vita-a-retinal-shot-tightening-booster-1269402834.png?v=1795403110`, source: 'https://celimax.us' }),
    cos('cleansers', 'celimax', 'Derma Nature Fresh Blackhead Jojoba Cleansing Oil', '150 ml', 12.60, 'oil',
        'Jojoba moyi bilan gidrofil moy. Qora nuqtalar va makiyajni tozalaydi.',
        { image: `${CDN}/0400/6930/0374/files/celimax-cleanser-150ml-derma-nature-fresh-blackhead-jojoba-cleansing-oil-1268940881.jpg?v=1795266575`, source: 'https://celimax.us' }),
    cos('treatments', 'celimax', 'Ji Woo Gae Heartleaf BHA Peeling Pad', '60 dona', 10.50, 'pad',
        'Heartleaf va BHA bilan pilling-disklar. G‘ovaklar va notekis teksturaga qarshi.',
        { image: `${CDN}/0400/6930/0374/files/celimax-exfoliant-60pcs-125ml-celimax-ji-woo-gae-heartleaf-bha-peeling-pad-36500726710422.jpg?v=1721669406`, source: 'https://celimax.us' }),

    // ===== Arencia (arencia.us) =====
    cos('cleansers', 'Arencia', 'Rice + LHA Pore Control Rice Cake Cleanser', null, 24.00, 'cleanser',
        'Mochi teksturali guruchli yuvish vositasi LHA bilan. G‘ovaklarni tozalaydi, yumshoq eksfoliatsiya.',
        { isNew: true, image: `${CDN}/0592/7400/2585/files/Thumb_8.png?v=1751008240`, source: 'https://arencia.us' }),
    cos('serums', 'Arencia', 'Azelaic Acid 10% Booster Shot Serum', null, 20.90, 'serum',
        '10% azelain kislotasi. Qizarish, toshmadan keyingi dog‘lar va notekis rang uchun.',
        { image: `${CDN}/0592/7400/2585/files/ENG_Azelaic_Acid_Booster_Shot.png?v=1793262367`, source: 'https://arencia.us' }),
    cos('serums', 'Arencia', 'Rice Mucin Glow Overnight Serum', '30 ml', 22.99, 'serum',
        'Guruch va mutsin bilan tungi serum. Ertalabgacha terini namlaydi va yorqinlashtiradi.',
        { image: `${CDN}/0592/7400/2585/files/KakaoTalk_20250307_154104568.png?v=1763530987`, source: 'https://arencia.us' })
];

module.exports = { CATEGORIES, SECTION_OF, DEFAULT_SETTINGS, PRODUCTS, toUzs, USD_RATE, RATE_DATE };
