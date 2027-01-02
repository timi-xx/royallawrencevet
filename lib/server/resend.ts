import { formatNairaFromKobo } from "@/lib/cart-utils";
import type { ResendServerConfig } from "@/lib/server/checkout-config";
import { SITE_CONTACT } from "@/lib/site-data";

const RESEND_SEND_EMAIL_URL = "https://api.resend.com/emails";

export interface OrderConfirmationEmailInput {
  publicOrderId: string;
  customerFirstName: string;
  customerEmail: string;
  shippingAddress: string;
  shippingCity: string;
  shippingState: string;
  shippingPostalCode: string | null;
  customOrderDetails: string | null;
  subtotalKobo: number;
  shippingFeeKobo: number;
  totalKobo: number;
}

export type SendOrderConfirmationEmailResult =
  | { sent: true; emailId: string | null }
  | { sent: false };

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function buildOrderConfirmationEmail(
  input: OrderConfirmationEmailInput
): { subject: string; text: string; html: string } {
  const subtotal = formatNairaFromKobo(input.subtotalKobo);
  const shipping = formatNairaFromKobo(input.shippingFeeKobo);
  const total = formatNairaFromKobo(input.totalKobo);

  const addressLines = [
    input.shippingAddress,
    `${input.shippingCity}, ${input.shippingState}`,
    input.shippingPostalCode,
    "Nigeria",
  ].filter((line): line is string => Boolean(line));

  const whatsappMessage = encodeURIComponent(
    `Hello Royal Lawrence Veterinary, I would like an update on my order ${input.publicOrderId}.`
  );
  const whatsappUrl = `https://wa.me/${SITE_CONTACT.whatsappDigits}?text=${whatsappMessage}`;

  const subject = `Payment received — Order ${input.publicOrderId}`;

  const textLines = [
    `Hello ${input.customerFirstName},`,
    "",
    "Payment received. Thank you for your order with Royal Lawrence Veterinary Clinic.",
    "",
    `Order ID: ${input.publicOrderId}`,
    "Status: Pending delivery",
    "",
    "Order totals:",
    `- Product subtotal: ${subtotal}`,
    `- Nigeria shipping: ${shipping}`,
    `- Total paid: ${total}`,
    "",
    "Delivery address:",
    ...addressLines,
  ];

  if (input.customOrderDetails) {
    textLines.push("", "Custom order details:", input.customOrderDetails);
  }

  textLines.push(
    "",
    `For manual order inquiries (not live tracking), message us on WhatsApp with your Order ID: ${whatsappUrl}`,
    "",
    "Royal Lawrence Veterinary Clinic"
  );

  const customDetailsHtml = input.customOrderDetails
    ? `<p style="margin:12px 0 0;font-size:14px;line-height:1.5;color:#1E2433;"><strong>Custom order details:</strong><br/>${escapeHtml(
        input.customOrderDetails
      )}</p>`
    : "";

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#FAF8F5;color:#1E2433;font-family:Arial,sans-serif;">
    <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid rgba(212,175,55,0.45);border-radius:10px;padding:28px;">
      <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#9A7B1C;">Royal Lawrence Veterinary Clinic</p>
      <h1 style="margin:0 0 12px;font-size:24px;line-height:1.25;color:#0B1D51;">Payment received</h1>
      <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#525E75;">
        Hello ${escapeHtml(input.customerFirstName)}, your payment has been verified and your order is now marked <strong>Pending delivery</strong>.
      </p>
      <div style="background:#FAF8F5;border:1px solid rgba(212,175,55,0.35);border-radius:8px;padding:16px;margin:0 0 18px;">
        <p style="margin:0;font-size:12px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#9A7B1C;">Order ID</p>
        <p style="margin:6px 0 0;font-size:22px;font-weight:700;letter-spacing:0.04em;color:#0B1D51;">${escapeHtml(
          input.publicOrderId
        )}</p>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:14px;margin:0 0 16px;">
        <tr>
          <td style="padding:6px 0;color:#525E75;">Product subtotal</td>
          <td style="padding:6px 0;text-align:right;font-weight:600;color:#1E2433;">${escapeHtml(subtotal)}</td>
        </tr>
        <tr>
          <td style="padding:6px 0;color:#525E75;">Nigeria shipping</td>
          <td style="padding:6px 0;text-align:right;font-weight:600;color:#1E2433;">${escapeHtml(shipping)}</td>
        </tr>
        <tr>
          <td style="padding:10px 0 0;border-top:1px solid rgba(212,175,55,0.35);font-weight:700;color:#0B1D51;">Total paid</td>
          <td style="padding:10px 0 0;border-top:1px solid rgba(212,175,55,0.35);text-align:right;font-weight:700;color:#0B1D51;">${escapeHtml(total)}</td>
        </tr>
      </table>
      <p style="margin:12px 0 0;font-size:14px;line-height:1.5;color:#1E2433;">
        <strong>Delivery address:</strong><br/>
        ${addressLines.map(escapeHtml).join("<br/>")}
      </p>
      ${customDetailsHtml}
      <p style="margin:20px 0 0;font-size:13px;line-height:1.55;color:#525E75;">
        Keep your Order ID for manual WhatsApp inquiries with Royal Lawrence Veterinary Clinic (this is not live order tracking):<br/>
        <a href="${escapeHtml(whatsappUrl)}" style="color:#0B1D51;font-weight:700;">Ask for an update on WhatsApp</a>
      </p>
    </div>
  </body>
</html>`;

  return {
    subject,
    text: textLines.join("\n"),
    html,
  };
}

/**
 * Sends a payment confirmation email (guest or signed-in order) via Resend REST API
 * to the email address stored on the order at checkout, using a stable Idempotency-Key
 * derived from the public order ID. Never throws or leaks keys.
 */
export async function sendOrderConfirmationEmail(
  config: ResendServerConfig,
  input: OrderConfirmationEmailInput
): Promise<SendOrderConfirmationEmailResult> {
  const emailContent = buildOrderConfirmationEmail(input);

  let response: Response;
  try {
    response = await fetch(RESEND_SEND_EMAIL_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `order-paid-${input.publicOrderId}`,
      },
      body: JSON.stringify({
        from: config.fromEmail,
        to: [input.customerEmail],
        subject: emailContent.subject,
        html: emailContent.html,
        text: emailContent.text,
      }),
      cache: "no-store",
    });
  } catch {
    return { sent: false };
  }

  if (!response.ok) {
    return { sent: false };
  }

  let body: { id?: unknown } | null = null;
  try {
    body = (await response.json()) as { id?: unknown };
  } catch {
    body = null;
  }

  return {
    sent: true,
    emailId: typeof body?.id === "string" && body.id.trim() ? body.id.trim() : null,
  };
}
