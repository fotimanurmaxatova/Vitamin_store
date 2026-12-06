// English texts of the information pages. Same structure as legal.uz.js.
export const LEGAL_UPDATED = '2026-12-06';

export const LEGAL = {
    delivery: {
        title: 'Delivery',
        lead: 'We deliver orders to every region of Uzbekistan.',
        adminKey: 'delivery_info',
        adminTitle: 'Delivery terms',
        sections: [
            {
                h: 'Where we deliver',
                p: [
                    'We deliver to Tashkent city, the Republic of Karakalpakstan and all 12 regions. At checkout you enter the region, the city or district and the full address.',
                    'If you save a default address in your profile, it is filled in automatically next time. To send an order somewhere else, press “Change address” at checkout.'
                ]
            },
            {
                h: 'Time and price',
                p: [
                    'Delivery time and price depend on your address. Once your order is confirmed, our operator calls the phone number you gave and tells you the exact time and price.',
                    'Please enter your phone number correctly: if the operator cannot reach you, the order may be delayed.'
                ]
            },
            {
                h: 'Order statuses',
                list: [
                    ['Received', 'the order is in our system and the payment was taken from your card.'],
                    ['Processing', 'the order is being prepared and packed.'],
                    ['Out for delivery', 'the order has been handed to the courier or the post.'],
                    ['Delivered', 'the order has reached you.']
                ],
                p: ['You can follow the status in “My profile” → “My orders”.']
            },
            {
                h: 'Receiving your order',
                p: ['When you receive the order, check that the package is intact. If it is damaged or the product does not match your order, tell the courier and write to us on Telegram straight away.']
            }
        ]
    },
    returns: {
        title: 'Returns and exchanges',
        lead: 'Cosmetics and vitamins are personal hygiene products, so special return rules apply.',
        adminKey: 'return_policy',
        adminTitle: 'Return policy',
        sections: [
            {
                h: 'Cancelling an order',
                p: [
                    'While the order is “Received” you can cancel it yourself in “My orders”. The amount you paid goes back to the same card immediately.',
                    'If the order is already “Processing”, write to us on Telegram to cancel it.'
                ]
            },
            {
                h: 'When we exchange or refund',
                list: [
                    ['Wrong product', 'you received a different product from the one you ordered.'],
                    ['Damaged product', 'the package or the product was damaged on the way.'],
                    ['Expired product', 'the product arrived after its expiry date.']
                ],
                p: ['In these cases do not open or use the product. Send us the order number and a photo of the product on Telegram, and we will exchange it or refund you.']
            },
            {
                h: 'What cannot be returned',
                p: ['For hygiene reasons, opened or used cosmetics and vitamins cannot be returned, and neither can products returned because they “did not suit my skin”. If you are unsure, write to us before ordering and we will help you choose.']
            }
        ]
    },
    privacy: {
        title: 'Privacy policy',
        lead: 'What information we keep, why, and how it is protected.',
        sections: [
            {
                h: 'What we store',
                list: [
                    ['Account', 'full name, username, phone number and email.'],
                    ['Password', 'never in plain text, only as a bcrypt hash. Even we cannot read your password.'],
                    ['Address', 'the addresses of your orders and the default address you saved.'],
                    ['Orders', 'products, amounts, status and your notes.'],
                    ['Cards', 'only the card type, the last 4 digits, the cardholder name, the expiry date and the balance you entered. The full card number and the CVV are never stored.'],
                    ['Messages', 'the name, contact and message you send from the Contact page.']
                ]
            },
            {
                h: 'Why we need it',
                p: ['Your information is used only to process and deliver your orders, contact you and answer your questions. We do not sell it or share it for advertising. Your address and phone number are given only to whoever delivers your order.']
            },
            {
                h: 'How it is protected',
                p: ['The site runs over HTTPS, sign-in is checked with a JWT token, every input is validated on the server and the number of sign-in attempts is limited. Each customer can only see their own orders and cards.']
            },
            {
                h: 'What your browser stores',
                p: ['Your bag and wishlist are kept in your browser’s localStorage. The sign-in token is kept in localStorage if you tick “Remember me”, otherwise in sessionStorage until the tab is closed. No advertising or tracking cookies are used. Some product photos are loaded from the brands’ own websites.']
            },
            {
                h: 'Your rights',
                p: ['You can change your name, phone and address in your profile and remove your cards at any time. To delete your account completely, write to us on Telegram.']
            }
        ]
    },
    terms: {
        title: 'Terms of use',
        lead: 'Rules for using the Dia.Beauty website and shopping with us.',
        sections: [
            {
                h: 'Your account',
                p: ['You need an account to place an order. Enter correct details and do not share your password. You are responsible for actions made from your account.']
            },
            {
                h: 'Prices and products',
                p: [
                    'Prices are shown in Uzbek so‘m (UZS) and may change. The price at the moment you place an order does not change for that order.',
                    'Product photos and descriptions are for information; the manufacturer may change the packaging design.'
                ]
            },
            {
                h: 'Payment',
                p: ['You pay with a card added to your account: the order amount is taken from the balance of the chosen card. If the balance is too low, the order is not placed. If an order is cancelled, the amount returns to the same card.']
            },
            {
                h: 'A note about health',
                p: ['Vitamins and dietary supplements are not medicines. If you are pregnant or breastfeeding, have a chronic condition or take medication regularly, talk to your doctor before use. Test cosmetics on a small area of skin before applying them to your face.']
            },
            {
                h: 'Delivery and returns',
                p: ['Delivery and returns follow the terms on the “Delivery” and “Returns and exchanges” pages.']
            },
            {
                h: 'Changes to these terms',
                p: ['These terms may be updated; the date of the last update is shown at the bottom of the page. If you have questions, write to us from the Contact page.']
            }
        ]
    }
};
