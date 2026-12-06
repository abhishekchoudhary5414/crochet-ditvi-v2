import nodemailer, { type Transporter } from 'nodemailer';
import siteConfig from '@/data/site-config.json';
import { inlineEmail } from './email-theme';

/**
 * Ditvi Crochet transactional emails.
 * Templates use class names only. Styling lives in email.css and is inlined at send time.
 * Every email is sent as HTML plus a plain-text copy, which mail providers expect.
 */

/* ---------- settings ---------- */

const BRAND_NAME = 'Ditvi Crochet';
const TAGLINE = 'Handmade with love, one stitch at a time';
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://crochet.ditvi.org').replace(/\/$/, '');
const FROM_EMAIL = process.env.SMTP_FROM_EMAIL || process.env.SMTP_FROM?.replace(/^.*<|>.*$/g, '') || siteConfig.contact.email;
const SUPPORT_PHONE = '+91 9517973153';
const STUDIO_ADDRESS = 'Ditvi Crochet Studio, Chanakya Nagar Road, Agam Kua, Patna, Bihar, India - 800007';

/* ---------- transport (one pooled connection, created once) ---------- */

let transporter: Transporter | null | undefined;
let lastEmailSendError: { code: string; responseCode: number | null; syscall: string | null; message: string | null } | null = null;

function getTransporter(): Transporter | null {
    if (transporter !== undefined) return transporter;
    const cleanEnv = (value: string | undefined) => (value || '').trim().replace(/^['"]|['"]$/g, '').trim();
    const host = cleanEnv(process.env.SMTP_HOST);
    const configuredPort = parseInt(cleanEnv(process.env.SMTP_PORT) || '465', 10);
    const user = cleanEnv(process.env.SMTP_USER);
    const pass = cleanEnv(process.env.SMTP_PASSWORD || process.env.SMTP_PASS).replace(/\s+/g, '');

    transporter =
        !host || !user || !pass || host.includes('example.com')
            ? null
            : nodemailer.createTransport({
                host,
                port: configuredPort,
                secure: configuredPort === 465,
                pool: true,
                maxConnections: 3,
                auth: { user, pass },
                connectionTimeout: 15_000,
                greetingTimeout: 15_000,
                socketTimeout: 20_000,
            });
    return transporter;
}

/* ---------- helpers ---------- */

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
/** Customer text is always escaped, so names and messages can never inject HTML. */
const esc = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);
const oneLine = (value: string) => value.replace(/[\r\n]+/g, ' ').trim();
const inr = (amount: number) => `₹${Math.round(amount).toLocaleString('en-IN')}`;
const trackUrl = (orderNumber: string) => `${SITE_URL}/track-order?orderNumber=${encodeURIComponent(orderNumber)}`;

/* ---------- building blocks ---------- */

function layout({ preheader, tagline = TAGLINE, body }: { preheader: string; tagline?: string; body: string }) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${esc(BRAND_NAME)}</title>
</head>
<body>
<div class="preheader">${esc(preheader)}</div>
<table role="presentation" class="outer" width="100%" cellpadding="0" cellspacing="0">
<tr><td class="outer-pad" align="center">
<table role="presentation" class="wrap card" width="600" cellpadding="0" cellspacing="0">
<tr><td class="header">
<div class="brand">${esc(BRAND_NAME)}</div>
<div class="tagline">${esc(tagline)}</div>
</td></tr>
<tr><td class="stitch"></td></tr>
<tr><td class="body">${body}</td></tr>
<tr><td class="footer">
<p class="footer-brand">${esc(BRAND_NAME)}</p>
<p>${esc(STUDIO_ADDRESS)}</p>
<p>Questions? Write to <a href="mailto:${esc(FROM_EMAIL)}">${esc(FROM_EMAIL)}</a> or call ${esc(SUPPORT_PHONE)}.</p>
<p>You are receiving this email because of an order or message on <a href="${esc(SITE_URL)}">${esc(SITE_URL.replace(/^https?:\/\//, ''))}</a>.</p>
<p>&copy; ${new Date().getFullYear()} ${esc(BRAND_NAME)}</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

const textFooter = `\n--\n${BRAND_NAME}\n${STUDIO_ADDRESS}\nSupport: ${FROM_EMAIL} | ${SUPPORT_PHONE}\n${SITE_URL}\n`;

const button = (href: string, label: string) =>
    `<table role="presentation" class="btn-table" align="center" cellpadding="0" cellspacing="0"><tr><td class="btn-cell"><a class="btn" href="${esc(href)}">${esc(label)}</a></td></tr></table>`;

const STEPS = ['Placed', 'Packed', 'Shipped', 'Delivered'];

/** current: 0-3 highlights that step, 4 marks every step as done. */
function tracker(current: number) {
    const cells = STEPS.map((label, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'todo';
        return `<td class="step"><span class="dot dot-${state}">${i + 1}</span><div class="step-label step-label-${state}">${label}</div></td>`;
    }).join('');
    return `<table role="presentation" class="tracker" width="100%" cellpadding="0" cellspacing="0"><tr>${cells}</tr></table>`;
}

function summaryRows(rows: Array<[string, string, string?]>) {
    const html = rows.map(([label, value, cls]) => `<tr class="summary-row"><td class="label">${esc(label)}</td><td class="value ${cls ?? ''}">${esc(value)}</td></tr>`).join('');
    return `<table role="presentation" class="summary" width="100%" cellpadding="0" cellspacing="0">${html}</table>`;
}

/* ---------- sending ---------- */

async function deliver({ to, subject, html, text, replyTo, fromLabel = BRAND_NAME }: { to: string; subject: string; html: string; text: string; replyTo?: string; fromLabel?: string }) {
    const cleanEnv = (value: string | undefined) => (value || '').trim().replace(/^['"]|['"]$/g, '').trim();
    const host = cleanEnv(process.env.SMTP_HOST);
    const configuredPort = parseInt(cleanEnv(process.env.SMTP_PORT) || '465', 10);
    const user = cleanEnv(process.env.SMTP_USER);
    const pass = cleanEnv(process.env.SMTP_PASSWORD || process.env.SMTP_PASS).replace(/\s+/g, '');

    if (!host || !user || !pass || host.includes('example.com')) {
        if (process.env.NODE_ENV !== 'production') {
            console.log(`[Email mock] To: ${to} | Subject: ${subject}`);
            return true;
        }
        console.error(`Email configuration missing: SMTP_HOST, SMTP_USER, and SMTP_PASSWORD/SMTP_PASS are required (${subject})`);
        return false;
    }

    const ports = [...new Set([configuredPort, configuredPort === 465 ? 587 : 465])];

    for (const port of ports) {
        const smtp = nodemailer.createTransport({
            host,
            port,
            secure: port === 465,
            auth: { user, pass },
            connectionTimeout: 15_000,
            greetingTimeout: 15_000,
            socketTimeout: 20_000,
        });

        try {
            await smtp.sendMail({
                from: `"${fromLabel}" <${FROM_EMAIL}>`,
                to,
                replyTo,
                subject: oneLine(subject),
                html: inlineEmail(html),
                text,
            });
            return true;
        } catch (err) {
            const smtpError = err as { code?: string; responseCode?: number; syscall?: string; message?: string };
            lastEmailSendError = {
                code: smtpError.code || 'SMTP_SEND_FAILED',
                responseCode: smtpError.responseCode ?? null,
                syscall: smtpError.syscall ?? null,
                message: smtpError.message ? smtpError.message.slice(0, 200) : null,
            };
            console.error(`Email error on SMTP port ${port} (${subject}):`, lastEmailSendError);
        } finally {
            smtp.close?.();
        }
    }

    return false;
}

/* =====================================================================
   1. Order confirmation
   ===================================================================== */

export async function sendOrderConfirmationEmail({
    to,
    customerName,
    orderNumber,
    totalAmount,
    items,
    paymentMethod,
}: {
    to: string;
    customerName: string;
    orderNumber: string;
    totalAmount: number;
    items: Array<{ name: string; quantity: number; price: number }>;
    paymentMethod: string;
}) {
    const rows = items
        .map((i) => `<tr><td class="item-name">${esc(i.name)}</td><td class="col-qty">${esc(i.quantity)}</td><td class="col-price">${inr(i.price)}</td></tr>`)
        .join('');

    const body = `
<h2 class="h2">Thank you, ${esc(customerName)}</h2>
<p class="text">Your order is confirmed. We are getting your handmade crochet pieces ready, and we will email you again when they are packed and shipped.</p>
${summaryRows([
    ['Order number', orderNumber, 'mono'],
    ['Payment', paymentMethod],
    ['Status', 'Order confirmed'],
])}
${tracker(0)}
<table role="presentation" class="items" width="100%" cellpadding="0" cellspacing="0">
<thead><tr><th>Item</th><th class="col-qty">Qty</th><th class="col-price">Price</th></tr></thead>
<tbody>${rows}</tbody>
<tfoot><tr><td class="total-label" colspan="2">Total</td><td class="total-value">${inr(totalAmount)}</td></tr></tfoot>
</table>
${button(trackUrl(orderNumber), 'Track your order')}
<p class="note">Every piece is made by hand, so small differences in stitches and shade are part of its charm.</p>`;

    const text = [
        `Thank you, ${customerName}`,
        '',
        'Your order is confirmed. We are getting your handmade crochet pieces ready.',
        '',
        `Order number: ${orderNumber}`,
        `Payment: ${paymentMethod}`,
        '',
        ...items.map((i) => `- ${i.name} x ${i.quantity}: ${inr(i.price)}`),
        `Total: ${inr(totalAmount)}`,
        '',
        `Track your order: ${trackUrl(orderNumber)}`,
        textFooter,
    ].join('\n');

    return deliver({
        to,
        subject: `Order confirmed #${orderNumber} - ${BRAND_NAME}`,
        html: layout({ preheader: `Your order #${orderNumber} is confirmed. Total ${inr(totalAmount)}.`, tagline: 'Your order is confirmed', body }),
        text,
    });
}

/* =====================================================================
   2. Order status update
   ===================================================================== */

type Tone = 'primary' | 'info' | 'success' | 'warning' | 'danger';

interface StatusCopy {
    subject: string;
    heading: string;
    message: string;
    tone: Tone;
    /** 0-3 highlights a step, 4 marks all as done, null hides the tracker. */
    step: number | null;
    note?: string;
}

function statusCopy(upper: string, c: { orderNumber: string; courier: string; amount?: number; reason?: string }): StatusCopy {
    const reason = c.reason ? ` Reason: ${c.reason}.` : '';
    switch (upper) {
        case 'PACKED':
            return {
                subject: `Your order #${c.orderNumber} is packed`,
                heading: 'Packed with care',
                message: 'Your crochet pieces are finished, checked stitch by stitch and carefully packed. They will be handed to the courier soon.',
                tone: 'primary',
                step: 1,
            };
        case 'DISPATCHED':
        case 'SHIPPED':
            return {
                subject: `Your ${BRAND_NAME} order #${c.orderNumber} has shipped`,
                heading: 'On its way to you',
                message: `Your handmade order has been shipped with ${c.courier}. Use the tracking number below to follow it.`,
                tone: 'info',
                step: 2,
            };
        case 'DELIVERED':
            return {
                subject: `Your ${BRAND_NAME} order #${c.orderNumber} was delivered`,
                heading: 'Delivered',
                message: 'Your crochet pieces have arrived. We hope you love them as much as we loved making them.',
                tone: 'success',
                step: 4,
                note: 'Care tip: hand wash gently in cool water with mild soap, press out the water without wringing, and dry flat to keep every stitch in shape.',
            };
        case 'REFUNDED':
            return {
                subject: `Refund processed for order #${c.orderNumber}`,
                heading: 'Refund completed',
                message: `We have refunded ${c.amount ? inr(c.amount) : 'the full order amount'} for order #${c.orderNumber}.${reason} Depending on your bank or payment method, it can take 3-5 business days to show in your account.`,
                tone: 'warning',
                step: null,
            };
        case 'CANCELLED':
            return {
                subject: `Order #${c.orderNumber} has been cancelled`,
                heading: 'Order cancelled',
                message: `Your order #${c.orderNumber} has been cancelled.${reason} If any payment was taken, we will refund it to your original payment method.`,
                tone: 'danger',
                step: null,
            };
        default:
            return {
                subject: `Update on your order #${c.orderNumber}`,
                heading: 'Order update',
                message: 'The status of your order has changed. You can see the latest details any time with the button below.',
                tone: 'primary',
                step: null,
            };
    }
}

export async function sendOrderStatusEmail({
    to,
    customerName,
    orderNumber,
    status,
    trackingNumber,
    trackingCourier = 'our courier partner',
    amount,
    reason,
}: {
    to: string;
    customerName: string;
    orderNumber: string;
    status: string;
    trackingNumber?: string | null;
    trackingCourier?: string | null;
    amount?: number;
    reason?: string;
}) {
    const courier = trackingCourier || 'our courier partner';
    const statusLabel = status.replaceAll('_', ' ');
    const copy = statusCopy(status.toUpperCase(), { orderNumber, courier, amount, reason });

    const body = `
<h2 class="h2">Hello ${esc(customerName)}</h2>
<p class="text">${esc(copy.message)}</p>
<table role="presentation" class="status status-${copy.tone}" width="100%" cellpadding="0" cellspacing="0">
<tr><td>
<div class="status-label">Order #${esc(orderNumber)}</div>
<div class="status-name">${esc(copy.heading)}</div>
<div class="status-extra">Status: ${esc(statusLabel)}${amount ? ` &middot; ${inr(amount)}` : ''}</div>
</td></tr>
</table>
${copy.step !== null ? tracker(copy.step) : ''}
${trackingNumber ? summaryRows([['Courier', courier], ['Tracking number', trackingNumber, 'mono']]) : ''}
${button(trackUrl(orderNumber), 'View your order')}
${copy.note ? `<p class="note">${esc(copy.note)}</p>` : ''}`;

    const text = [
        `Hello ${customerName}`,
        '',
        copy.message,
        '',
        `Order: #${orderNumber}`,
        `Status: ${statusLabel}`,
        ...(trackingNumber ? [`Courier: ${courier}`, `Tracking number: ${trackingNumber}`] : []),
        '',
        `View your order: ${trackUrl(orderNumber)}`,
        ...(copy.note ? ['', copy.note] : []),
        textFooter,
    ].join('\n');

    return deliver({
        to,
        subject: copy.subject,
        html: layout({ preheader: `${copy.heading} - order #${orderNumber}`, tagline: copy.heading, body }),
        text,
    });
}

/* =====================================================================
   3. Customer contact notification (sent to the shop)
   ===================================================================== */

export async function sendContactNotification({
    name,
    email,
    phone,
    subject,
    message,
}: {
    name: string;
    email: string;
    phone?: string;
    subject: string;
    message: string;
}) {
    console.log(`[Contact Form] From: ${name} (${email}) - ${oneLine(subject)}`);

    const body = `
<h2 class="h2">New message from ${esc(name)}</h2>
<p class="text muted">Reply to this email to answer the customer directly.</p>
${summaryRows([
    ['Name', name],
    ['Email', email],
    ['Phone', phone || 'Not provided'],
    ['Subject', subject],
])}
<div class="message-box">${esc(message).replace(/\n/g, '<br>')}</div>`;

    const text = [`New message from ${name}`, '', `Email: ${email}`, `Phone: ${phone || 'Not provided'}`, `Subject: ${subject}`, '', message, textFooter].join('\n');

    return deliver({
        to: FROM_EMAIL,
        replyTo: email,
        fromLabel: `${BRAND_NAME} Contact`,
        subject: `Customer inquiry: ${oneLine(subject)} - ${oneLine(name)}`,
        html: layout({ preheader: `${oneLine(subject)} - from ${oneLine(name)}`, tagline: 'Customer inquiry', body }),
        text,
    });
}

/* =====================================================================
   4. One-time codes (password reset and sign-up verification)
   ===================================================================== */

interface OtpEmailInput {
    to: string;
    name: string;
    code: string;
    expiresInMinutes?: number;
}

interface OtpCopy {
    subject: string;
    tagline: string;
    heading: string;
    intro: string;
    ignore: string;
    preheader: string;
}

/** The subject and preview never contain the code itself, so it does not show on lock screens. */
async function sendOtpEmail({ to, name, code, expiresInMinutes = 15 }: OtpEmailInput, copy: OtpCopy) {
    // SMTP configuration is mandatory for real verification codes.
    if (!getTransporter() && process.env.NODE_ENV === 'production') {
        console.error(`Email error: SMTP is not configured, so "${copy.subject}" was not sent.`);
        return false;
    }

    const body = `
<h2 class="h2">${esc(copy.heading)}</h2>
<p class="text">Hello ${esc(name)}, ${esc(copy.intro)}</p>
<div class="otp-box">
<div class="otp-code">${esc(code)}</div>
<div class="otp-note">This code works for ${expiresInMinutes} minutes.</div>
</div>
<p class="note">For your safety, never share this code with anyone. ${esc(BRAND_NAME)} will never ask you for it.</p>
<p class="text muted">${esc(copy.ignore)}</p>`;

    const text = [
        `Hello ${name}`,
        '',
        copy.intro,
        `Your code is: ${code}`,
        `It works for ${expiresInMinutes} minutes. Never share it with anyone.`,
        '',
        copy.ignore,
        textFooter,
    ].join('\n');

    return deliver({
        to,
        subject: copy.subject,
        html: layout({ preheader: copy.preheader, tagline: copy.tagline, body }),
        text,
        fromLabel: `${BRAND_NAME} Security`,
    });
}

export function sendPasswordResetOtpEmail(input: OtpEmailInput) {
    const minutes = input.expiresInMinutes ?? 15;
    return sendOtpEmail(input, {
        subject: `Your ${BRAND_NAME} password reset code`,
        tagline: 'Password reset',
        heading: 'Reset your password',
        intro: `we received a request to reset the password for your ${BRAND_NAME} account. Enter this code on the reset page:`,
        ignore: 'If you did not ask to reset your password, you can ignore this email. Your password will stay the same.',
        preheader: `Use this code to reset your password. It works for ${minutes} minutes.`,
    });
}

export function sendRegistrationOtpEmail(input: OtpEmailInput) {
    const minutes = input.expiresInMinutes ?? 15;
    return sendOtpEmail(input, {
        subject: `Verify your ${BRAND_NAME} account`,
        tagline: 'Welcome to our crochet family',
        heading: 'Verify your email',
        intro: `thank you for joining ${BRAND_NAME}. Enter this code to finish creating your account:`,
        ignore: 'If you did not try to create an account, you can ignore this email and nothing will happen.',
        preheader: `Use this code to finish creating your account. It works for ${minutes} minutes.`,
    });
}

export function getEmailSendError() {
    return lastEmailSendError;
}