# Royal Lawrence

## Overview

Royal Lawrence is a veterinary company serving people who rear livestock and other farm animals, including chickens and pigs. It offers veterinary consultations for sick animals, advice on animal health and care, and animal health products for sale. The website will help customers learn about services, request a consultation, browse and buy products, and create accounts to view their previous orders.

## Goals

1. Give livestock rearers a clear way to request a veterinary consultation.
2. Let customers browse animal health products, understand which animals each product is intended for, and purchase products online.
3. Let customers create accounts and view their own previous orders.
4. Give authorized staff an admin area to view paid orders and update delivery statuses.
5. Prepare the website for production with Paystack checkout and appropriate order and account confirmation emails.

## Core User Flow

1. A visitor arrives on the website and can browse products or request a veterinary consultation.
2. The visitor can learn about veterinary services or browse product information.
3. A visitor who needs professional advice can request a consultation before choosing a product.
4. Clicking a product card opens a quick-add panel. The customer selects one of the product's sizes and a single, half box of six, or full box of twelve. Each size/package combination has its own price: single prices for Solution-C, Solution-E, Kappasol 300, and RoyalVite Super are 250ml ₦500, 500ml ₦1,000, 1L ₦2,000, 2L ₦4,000, and 4L ₦8,000; for Royal (Cure) Solution 500ml ₦1,000, 1L ₦1,500, 2L ₦2,500, 4L ₦4,200, and 5L ₦5,000; for Royal (Super) Combact 500ml ₦1,500, 1L ₦2,500, 2L ₦4,000, 4L ₦7,200, and 5L ₦8,000. A half box costs 5.5x and a full box 11x the single price. The cart counts actual product units inside each package toward the six-unit minimum. The customer adds items to a shared cart and can continue shopping across products before checkout. Checkout is separate and collects first name, last name, phone, email, shipping address, city, state/province, and country. ZIP/postal code and custom-order details are optional. Shipping is limited to Nigeria at the current flat ₦5,000 fee. The server validates the cart and starts Paystack. Checkout blocks submission below six total product units across the cart, regardless of price.
5. After Paystack payment is verified, the customer sees an order success page with a unique order ID and a WhatsApp option to ask Royal Lawrence for updates.
6. A customer can create an account and, when signed in, view their own previous orders.
7. Authorized staff sign in to the admin area, review paid orders, and update their delivery statuses.

Guest checkout is available without an account. Resend emails both guest and signed-in customers their unique order ID and payment confirmation after payment is verified (sent to the email address stored with the order at checkout). Signed-in customers can view their own previous orders.

## Features

### Veterinary consultations

- Explain the consultation service for sick livestock and other animals.
- Provide a way to request or book a consultation.
- Direct customers who need diagnosis, treatment advice, or help choosing a medicine toward a veterinary consultation rather than automated product recommendations.

### Product catalogue and shopping

- List animal health products for sale. Clicking a product card opens a quick-add panel with its existing product image, name, available sizes (250ml to 5L, depending on the product), and single/half-box/full-box options. Do not add color variants.
- Provide product descriptions, including intended animal species and product purpose.
- Let customers choose one, six, or twelve units of an existing product size, add them to a shared cart, and proceed to a separate checkout step. Use the approved price for each size/package combination. Count the units inside each package toward the six-unit minimum.
- Collect customer name, phone, email, Nigeria shipping address, city, state/province, and country; ZIP/postal code and custom-order details are optional.
- Send submitted orders to Paystack as the primary payment method. Require at least six total product units, regardless of price, before checkout submission.
- Add instructions for use only when the company supplies and approves the product information.

### Customer accounts

- Allow customers to create and access accounts.
- Let signed-in customers view their own previous orders.

### Staff order administration

- Allow authorized staff to view paid orders.
- Allow staff to change delivery status among Pending delivery, Out for delivery, Delivered, and Cancelled.
- Limit admin account creation to an invitation or an existing admin.

### Shipping

- Charge the current flat fee of ₦5,000 for shipping anywhere in Nigeria. Keep the rate updateable for a later change.

### Transactional email

- Use Resend for transactional email, including sending both guest and signed-in customers their order ID and payment confirmation after verified payment (to the email address stored on the order at checkout).

### Customer reviews

- Provide a review feature for customers. Eligibility, moderation, and display rules remain to be decided.

## Scope

### In Scope

- A public company website explaining veterinary services and products.
- A product catalogue and online checkout.
- Customer account creation and personal order history.
- A protected staff admin area for viewing paid orders and changing delivery statuses.
- A consultation request flow.
- Paystack payment and order confirmation.
- Transactional email support using the planned Resend service.
- Production readiness for the agreed first-release features.

### Out of Scope for the Initial Release

- Newsletter subscriptions and marketing email campaigns. These are planned for a later phase.
- Automated diagnosis or treatment recommendations.
- Automated product recommendations for sick animals.
- Unverified dosage, treatment, or product-use instructions.
- Features beyond the agreed consultation, product, checkout, account, order history, staff admin, and review experience until they are specified.

## Success Criteria

1. A visitor can understand what veterinary services Royal Lawrence offers and submit a consultation request.
2. A customer can browse products and see which animals each product is intended for and what it is for.
3. A customer can complete an online purchase using Paystack.
4. After verified payment, the customer receives an order ID and can ask about the order through WhatsApp.
5. A customer can create an account and view their own previous orders.
6. Authorized staff can view paid orders and update delivery status.
7. The agreed customer and staff flows work on the production website.

## Decisions to Confirm

- Guest checkout is available. Customers may also create accounts to view their own order history.
- The consultation contact method and the details customers must provide.
- Product categories, catalogue fields, stock handling, delivery estimates, and returns.
- Whether staff should manage products and prices in the admin area (deferred).
- Review eligibility, moderation, and display rules.
- How Resend will be used for Supabase Auth messages and application order emails.
- The exact first-release scope and production success checks.
