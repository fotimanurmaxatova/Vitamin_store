// English texts for the starter catalog (see catalog.js). `npm run seed` stores them in
// product_translations / category_translations with lang = 'en'.
// Template texts are matched by their Uzbek original, product texts by product name.

const CATEGORY_EN = {
    skincare: ['Skincare', 'Korean skincare'],
    vitamins: ['Vitamins', 'Vitamins, minerals and supplements from the USA'],
    makeup: ['Makeup', 'Korean makeup']
};

const TEMPLATE_EN = {
    // usage
    'Qadoqdagi yo‘riqnomada ko‘rsatilgan dozada, ovqat bilan birga qabul qiling. Homiladorlik, emizish davrida yoki doimiy dori qabul qilayotgan bo‘lsangiz, avval shifokor bilan maslahatlashing.':
        'Take the dose shown on the label with a meal. If you are pregnant, breastfeeding or take medication regularly, talk to your doctor first.',
    'Qadoqda ko‘rsatilgan yoshga mos dozada, ovqat bilan bering. Bolangizga berishdan oldin pediatr bilan maslahatlashing.':
        'Give the dose shown on the label for the child’s age, with a meal. Talk to a paediatrician before giving it to your child.',
    'Tonerdan keyin 2–3 tomchini yuzga surting va yengil urib singdiring. Ustidan namlantiruvchi krem surting.':
        'After toner, apply 2–3 drops to the face and pat gently until absorbed. Follow with a moisturiser.',
    'Parvarishning oxirgi bosqichida, quyoshga chiqishdan 15–20 daqiqa oldin yuz va bo‘yinga yetarli miqdorda surting. Har 2–3 soatda qayta surting.':
        'As the last step of your routine, apply generously to the face and neck 15–20 minutes before sun exposure. Reapply every 2–3 hours.',
    'Yuzni yuvgandan keyin kaft yoki paxta disk bilan yuz va bo‘yinga surting, yengil urib singdiring. Ertalab va kechqurun.':
        'After cleansing, apply to the face and neck with your palms or a cotton pad and pat in gently. Morning and evening.',
    'Toza teriga faqat kerakli joyga nuqtali qilib surting. Kuniga 1–2 marta.':
        'Dab onto clean skin, only where needed. Once or twice a day.',
    'Toza yuzga ko‘z va lab atrofidan tashqari teng qatlam qilib surting, yo‘riqnomada ko‘rsatilgan vaqt kuting va iliq suv bilan yuving (yoki tungi niqob bo‘lsa, ertalab yuving).':
        'Apply an even layer to clean skin, avoiding the eyes and lips. Leave on for the time shown on the label, then rinse with warm water (overnight masks are rinsed off in the morning).',
    'Quruq qo‘l bilan quruq yuzga 2–3 marta bosib oling, makiyaj va quyosh kremi eriguncha massaj qiling. Ozgina suv qo‘shib emulsiyaga aylantiring va yuving. Keyin ko‘pikli yuvish vositasidan foydalaning.':
        'With dry hands, massage 2–3 pumps onto a dry face until makeup and sunscreen melt away. Add a little water to emulsify, then rinse. Follow with a foam cleanser.',
    'Parvarishning oxirgi bosqichida yetarli miqdorni yuz va bo‘yinga surting, to‘liq singguncha yengil massaj qiling.':
        'As the last step of your routine, massage a suitable amount into the face and neck until fully absorbed.',
    'Nam yuzga oz miqdorda surting, ko‘pirtirib 30–60 soniya yumshoq massaj qiling va iliq suv bilan yuving. Ertalab va kechqurun ishlatish mumkin.':
        'Work a small amount into a lather on a wet face, massage gently for 30–60 seconds and rinse with warm water. Suitable for morning and evening.',
    'Toza lablarga to‘g‘ridan-to‘g‘ri surting. Kun davomida kerak bo‘lganda qayta surting.':
        'Apply directly to clean lips. Reapply during the day as needed.',
    'Kechqurun va ertalab ko‘z atrofiga oz miqdorda nuqtali qilib surting va barmoq uchi bilan yengil urib singdiring.':
        'Morning and evening, dot a small amount around the eyes and pat in gently with your fingertips.',
    'Yuzni yuvgandan keyin bitta diskni olib, yuzni ichkaridan tashqariga qarab arting. Ko‘z atrofiga tegizmang. Haftasiga 2–3 marta yoki teri moslashgach har kuni.':
        'After cleansing, wipe one pad over the face from the centre outwards, avoiding the eye area. Use 2–3 times a week, or daily once your skin is used to it.',
    // storage
    'Quruq va salqin (25 °C dan past) joyda, quyosh nuridan va bolalar qo‘li yetmaydigan joyda saqlang. Qopqog‘ini mahkam yoping.':
        'Store in a cool, dry place (below 25 °C), away from sunlight and out of reach of children. Keep the lid tightly closed.',
    'Xona haroratida (15–25 °C), to‘g‘ridan-to‘g‘ri quyosh nuridan uzoqda saqlang. Ishlatgandan keyin qopqog‘ini yoping.':
        'Store at room temperature (15–25 °C), away from direct sunlight. Close the lid after use.',
    // shelf life
    'Yaroqlilik muddati qadoqda ko‘rsatilgan': 'The expiry date is printed on the package',
    'Ochilmagan holda — qadoqdagi muddatgacha; ochilgandan keyin 12 oy ichida ishlating':
        'Unopened: until the date on the package; once opened, use within 12 months',
    'Ochilmagan holda — qadoqdagi muddatgacha; ochilgandan keyin 6–12 oy ichida ishlating':
        'Unopened: until the date on the package; once opened, use within 6–12 months'
};

// Short product descriptions (also used as "benefits"), by product name.
const PRODUCT_EN = {
    'Magnesium Glycinate 100 mg': 'Well-absorbed magnesium glycinate. According to the maker it supports muscle and nerve function and restful sleep.',
    'Vitamin D3 & K2': 'A combination of vitamins D3 and K2 for healthy bones and teeth and proper calcium absorption.',
    'Omega-3 Fish Oil 1000 mg': 'A source of EPA and DHA. Supports heart, brain and eye health.',
    'Zinc 50 mg': 'Zinc gluconate. An essential mineral for immunity, skin and hair.',
    'Liposomal Vitamin C 500 mg': 'Vitamin C in liposomal form for good absorption. For immunity and antioxidant protection.',
    'Biotin 5000 mcg': 'Vitamin B7 (biotin). Supports healthy hair, skin and nails.',
    'KSM-66 Ashwagandha 600 mg': 'KSM-66 ashwagandha root extract. Helps the body adapt to stress and supports overall vitality.',
    'Probiotic-10': '10 probiotic strains. Supports the gut microbiome and digestion.',
    'Iron 36 mg': 'Iron bisglycinate, a form of iron that is gentle on the stomach.',
    'L-Arginine 1000 mg': 'The amino acid L-arginine. Supports circulation and physical activity.',
    'Omega-3 EPA & DHA Triple Strength 950 mg': 'Triple-strength concentrated omega-3. For heart, brain and joint health.',
    'Gentle Iron 25 mg': 'Iron bisglycinate that is gentle on the stomach and known for not causing constipation.',
    'Vitamin D3 5000 IU': 'High-dose vitamin D3. For bones, immunity and mood.',
    'B-Complex "100"': 'A complex of B vitamins. For energy metabolism and the nervous system.',
    'Skin, Nails & Hair, Advanced MSM Formula': 'MSM, vitamin C, zinc and copper. A popular formula for beautiful hair, skin and nails.',
    'Ester-C Plus Vitamin C 500 mg': 'Ester-C, a stomach-friendly vitamin C. For immunity and collagen formation.',
    'Folate 666 mcg DFE': 'Folic acid. An important vitamin for women planning a pregnancy.',
    'Magnesium with Vitamin B6': 'Magnesium combined with vitamin B6. For the nervous system and muscles.',
    'High Absorption Magnesium Glycinate': 'Highly absorbable magnesium glycinate. For muscle relaxation and restful sleep.',
    'Vitamin D3 + K2': 'D3 and K2 (MK-7). Helps direct calcium to the bones.',
    'Kids Vitamins & Minerals Chewable, Black Cherry': 'A chewable multivitamin for children with a black cherry flavour. Daily vitamins and minerals.',
    'Tongkat Ali 400 mg': 'Tongkat ali root extract. Supports vitality and physical activity for men.',
    'Zinc Copper with Kelp & Pumpkin Seed': 'Zinc and copper with kelp and pumpkin seed. For men’s health.',
    'Vitex 400 mg': 'Vitex (chasteberry) fruit. Traditionally used to support women’s hormonal balance.',
    'Calcium Magnesium Zinc': 'A combination of calcium, magnesium and zinc. For bones and teeth.',
    'Madagascar Centella Ampoule': '100% Madagascar centella extract. Calms redness and irritation and hydrates. For sensitive skin.',
    'Hyalu-Cica Water-Fit Sun Serum SPF50+': 'A light sunscreen with a serum texture. Leaves no white cast and hydrates with hyaluronic acid and centella.',
    'Probio-Cica Essence Toner': 'An essence toner with probiotics and centella. Strengthens the skin barrier and smooths the skin.',
    'Tea-Trica Spot Cream': 'A spot cream with tea tree and centella. Calms breakouts and inflamed areas.',
    'Poremizing Quick Clay Stick Mask': 'A clay mask in a stick. Cleans pores and reduces oiliness.',
    'Heartleaf 77% Soothing Toner': '77% heartleaf extract. Soothes sensitive, redness-prone skin. pH 5.5.',
    'Heartleaf Pore Control Cleansing Oil': 'A cleansing oil that melts makeup, SPF and blackheads without drying the skin.',
    'Rice Ceramide 7 Hydrating Barrier Serum': 'Rice extract and 7 ceramides. Repairs the skin barrier and hydrates deeply.',
    'PDRN Collagen Peptide Glow Rich Cream': 'A rich cream with PDRN, collagen and peptides. For elasticity and radiance.',
    '1025 Dokdo Toner': 'A gentle exfoliating toner with sea water from Dokdo island. Balances oil and moisture.',
    'Birch Juice Moisturizing UVLock Sunscreen SPF45': 'A moisturising sunscreen with birch juice and hyaluronic acid. For dry skin.',
    'Triple PDRN Barrier Boost Serum': 'A serum with three types of PDRN. Strengthens the skin barrier and speeds up recovery.',
    'Artichoke Intensive Skin Barrier Ampoule': 'An ampoule with artichoke extract. Tightens pores and firms the skin.',
    'Panthenol 10 Skin Smoothing Shield Cream': 'A protective cream with 10% panthenol. Reduces dryness and irritation.',
    'Kojic Yuzu Pack Cleanser': 'A mask-cleanser with kojic acid and yuzu. Evens out skin tone and adds radiance.',
    'Vita Glow Lip Oil — Chilled Berry': 'A vitamin lip oil in a berry shade. Moisturises and gives a natural shine.',
    'Vita Glow Lip Oil — Cozy Fig': 'A vitamin lip oil in a fig shade. Softens the lips without feeling sticky.',
    'Vita Glow Lip Oil — Dreamy Olive': 'A vitamin lip oil in an olive shade. Sheer shine and moisture.',
    'Collagen Night Wrapping Mask': 'An overnight peel-off wrapping mask. Collagen leaves the skin firm and glowing. Remove in the morning.',
    '345 Relief Cream': 'A light gel cream with niacinamide, panthenol and opuntia. For post-acne marks and redness.',
    'Mung Bean pH-Balanced Cleansing Foam': 'A gentle foam with mung bean extract. Cleans pores without leaving the skin tight.',
    'Mung Bean Cleansing Oil': 'A mung bean cleansing oil. Gently melts makeup and blackheads.',
    'Mung Bean Pore Clay Mask': 'A mung bean and clay mask. Absorbs excess oil and cleans pores.',
    'Relief Sun: Rice + Niacinamide SPF50+': 'A light, creamy sunscreen with rice extract. No white cast; made for everyday use.',
    'Glow Serum: Propolis + Niacinamide': 'Propolis and niacinamide. Calms breakouts, evens out skin tone and adds glow.',
    'Dynasty Cream': 'A traditional Korean cream with rice water and ginseng. Deeply hydrates and adds radiance.',
    'Red Bean Water Gel': 'A light gel with red bean. Hydration and pore control for oily and combination skin.',
    'Ginseng Cleansing Oil': 'A cleansing oil with ginseng seed oil. Gently melts makeup and nourishes the skin.',
    'Revive Eye Serum: Ginseng + Retinal': 'An eye serum with ginseng and retinal. Targets fine lines and dark circles.',
    'Green Plum Refreshing Toner: AHA + BHA': 'A toner with green plum, AHA and BHA. Gently removes dead skin cells.',
    'Tinted Mineral Dayscreen SPF30': 'A tinted mineral sunscreen: light coverage and SPF30 protection in one product.',
    'Pore + Dark Spot Brightening Cream': 'A brightening cream that targets pores and dark spots.',
    'Dual Barrier Creamy Toner': 'A creamy toner that gives dry skin moisture and barrier protection.',
    'The Vita-A Retinal Shot Tightening Booster': 'A concentrated booster with retinal. For firmer, smoother skin. Use in the evening; SPF is a must during the day.',
    'Derma Nature Fresh Blackhead Jojoba Cleansing Oil': 'A cleansing oil with jojoba oil. Clears blackheads and makeup.',
    'Ji Woo Gae Heartleaf BHA Peeling Pad': 'Peeling pads with heartleaf and BHA. Target pores and uneven texture.',
    'Rice + LHA Pore Control Rice Cake Cleanser': 'A rice cleanser with a mochi texture and LHA. Cleans pores with gentle exfoliation.',
    'Azelaic Acid 10% Booster Shot Serum': '10% azelaic acid. For redness, post-acne marks and uneven tone.',
    'Rice Mucin Glow Overnight Serum': 'An overnight serum with rice and mucin. Hydrates and brightens the skin by morning.'
};

// "120 kapsula" -> "120 capsules"
const volumeEn = (volume) => volume && volume
    .replace('chaynaladigan tabletka', 'chewable tablets')
    .replace('tabletka', 'tablets')
    .replace('kapsula', 'capsules')
    .replace('softgel', 'softgels')
    .replace(/\bdona\b/, 'pads');

// English row for one product of catalog.js; null if a text is missing.
const productEn = (p) => {
    const text = PRODUCT_EN[p.name];
    if (!text) return null;
    return {
        description: text,
        benefits: text,
        usage_instructions: TEMPLATE_EN[p.usage] || null,
        storage_conditions: TEMPLATE_EN[p.storage] || null,
        shelf_life: TEMPLATE_EN[p.shelf] || null,
        volume: volumeEn(p.volume) || null
    };
};

const DEFAULT_SETTINGS_EN = {
    announcement_en: 'Delivery across Uzbekistan | Genuine products | For your best version'
};

module.exports = { CATEGORY_EN, productEn, DEFAULT_SETTINGS_EN };
