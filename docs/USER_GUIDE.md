# User guide

Dia.Beauty works in any modern browser on a phone, tablet or computer: https://vitamin-store.onrender.com
If the site takes a while to open, the free server is waking up; wait up to a minute and it will load.

## Choosing the language

Press **UZ | EN** at the top right (on a phone: open the menu ☰ and press **English** / **O‘zbekcha**).
The page reloads in the chosen language and the choice is remembered. On the first visit the site follows the
browser language: Uzbek or Russian browsers get Uzbek, all others English.

## For customers

### Browsing the shop

- **Home** shows the two featured slides, the category circles (Vitamins, Skincare, Make Up, Bestsellers,
  New Arrivals), bestsellers, products on sale and new arrivals.
- **Shop** starts with the three sections. Open one, or use the **search** icon in the header.
- In a section, use the **brand chips** to show one brand, the **Filters** panel for price range, in-stock,
  on-sale, bestseller and new products, and **Sort by** for popularity, newest, price or name. Filters are part
  of the address, so a filtered page can be bookmarked or shared.
- A product page shows the price (the old price is crossed out when the product is on sale), stock, size,
  origin, and the sections **About the product**, **How to use**, **Storage** and **Shelf life**.
  **Share** opens the phone's share menu, or copies the link on a computer.

### Bag and wishlist

- **Add to bag** on a card or product page; the bag opens on the right. Change quantities with − / +, or
  remove a product. The bag is kept in the browser, so it is still there after you close the page.
- Tap the **heart** to save a product to the **Wishlist** (heart icon in the header).

### Account

1. **Create account**: full name, username (3–30 Latin letters, digits, `_` or `.`), phone `+998…`,
   email and a password of at least 8 characters with letters and digits. Accept the terms.
2. **Sign in** with your username and password. Leave **Remember me** ticked to stay signed in after closing
   the browser; untick it on a shared computer.
3. The person icon opens **My profile**:
   - **My profile**: change your name, phone and **default delivery address**.
   - **My orders**: every order with its status; open one to see the items, address and card.
   - **Wishlist** and **Payment methods** (add a card, top up its balance, remove it).
   - **Sign out**.

### Paying with a card

Payment is simulated for this project: you add a card and type the balance you want it to have. The site
checks that the number is valid (Uzcard, Humo, Visa or Mastercard) and stores **only the last 4 digits**;
the CVV (asked for Visa and Mastercard) is never stored. Test cards:

| Type | Number | CVV |
|---|---|---|
| Uzcard | 8600 0000 0000 0007 | — |
| Visa | 4242 4242 4242 4242 | any 3 digits |

### Placing an order

1. Open the bag and press **Checkout** (you are asked to sign in if needed).
2. **Delivery details**: the first time, enter the recipient, phone, region, city or district and address.
   Leave **"Is this your usual address? Yes, save it"** ticked to save it.
   Next time the saved address is shown ready; press **Change address** to send an order somewhere else
   (the saved address stays the same unless you tick **Save the new address as my default**).
3. **Payment**: choose a card. If its balance is too low, top it up right there, or add a new card.
4. Press **Place order**. The order number is shown and the bag is emptied.

### Following and cancelling an order

| Status | Meaning |
|---|---|
| Received | the order is in, and the money was taken from your card |
| Processing | it is being prepared |
| Out for delivery | it was handed to the courier |
| Delivered | it has arrived |
| Cancelled | it was cancelled and the money returned to your card |

While an order is **Received** you can press **Cancel** in **My orders**: the money goes back to the same card
at once. After that, write to the shop on Telegram.

### Contact and help

**Contact** shows the Telegram account, Telegram channel and Instagram, and has a message form.
**FAQ**, **Delivery**, **Returns and exchanges**, **Privacy policy** and **Terms of use** are linked in the footer.

## For the administrator

Sign in with the admin account (created by `npm run seed` from `ADMIN_USERNAME` / `ADMIN_PASSWORD`). You are
taken to the **Admin panel**; the person icon in the header also leads there. **Back to the shop** returns to
the site.

### Dashboard

Revenue (cancelled orders excluded), number of orders, products on sale and customers; orders by status
(click a status to see those orders); best sellers; products with fewer than 5 left; the latest 5 orders.

### Products

- Search by name or brand, filter by category, sort, and page through the list. Archived products are greyed out.
- **+ New product** or the pencil icon opens the form:
  - **Name**, **Brand**, **Category**, **Made in**, **Size**, **Description**, and the details
    **Benefits**, **How to use**, **Storage**, **Shelf life** (in Uzbek).
  - **English text (optional)**: the same texts for English visitors; an empty field shows the Uzbek text.
  - **Image link**: an `https://` link or a `/assets/images/...` path; a preview appears at once.
  - **Price (UZS)**, **Old price** (fill it in to put the product on sale; it must be higher than the price),
    **In stock**.
  - **Show on the site**, **Bestseller**, **New**.
- The bin icon deletes a product. A product that has ever been ordered is **archived** instead (hidden from
  the shop, kept for order history); open it and tick **Show on the site** to bring it back.

### Orders

Filter by status. Open an order to see the items, customer, phone, address and note. **Change status**
offers only the allowed next steps:

```
Received → Processing → Out for delivery → Delivered
Received or Processing → Cancel (the customer is refunded and the stock returns)
```

### Messages

Messages from the Contact form. New ones are marked and counted next to **Messages** in the menu.
**Mark as read** or **Delete**.

### Settings

- **Contact details**: Telegram account, Telegram channel, Instagram (as `@name`), phone, email, address,
  working hours. They appear in the footer and on the Contact page.
- **Texts on the site**: the announcement bar (separate up to 4 items with `|`), delivery information and
  return policy (shown at the top of the Delivery and Returns pages).
- **Texts in English**: the English versions of the address, working hours, announcement, delivery and
  return texts.

Visitors see the changes after reloading the page.
