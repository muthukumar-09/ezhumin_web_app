const path = require('path');
const fs = require('fs');
const nodemailer = require('nodemailer');

const LOGO_PATH = path.join(__dirname, '..', '..', 'assets', 'logo.png');

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatType(type) {
    if (type === 'internship') return 'Internship Application';
    if (type === 'job') return 'Job Application';
    if (type === 'webinar') return 'Webinar Registration';
    return 'Career Submission';
}

function getTransporter() {
    const user = (process.env.SMTP_USER || '').trim();
    const pass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');
    if (!user || !pass) return null;

    return nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        auth: { user, pass }
    });
}

function getLogoAttachment() {
    if (!fs.existsSync(LOGO_PATH)) return [];
    return [
        {
            filename: 'ezhumin-logo.png',
            path: LOGO_PATH,
            cid: 'ezhumin-logo'
        }
    ];
}

function buildAdminRecipients() {
    const set = new Set();
    [process.env.COMPANY_EMAIL, process.env.SUPER_ADMIN_EMAIL, process.env.ADMIN_EMAIL, process.env.SMTP_USER]
        .filter(Boolean)
        .forEach(e => {
            const clean = e.trim().toLowerCase();
            if (clean) set.add(clean);
        });
    return Array.from(set);
}

function wrapEmailLayout(title, subtitle, bodyHtml) {
    const hasLogo = fs.existsSync(LOGO_PATH);
    const logoImg = hasLogo
        ? `<img src="cid:ezhumin-logo" alt="Ezhumin Technologies" width="44" height="44" style="display:block;border-radius:10px;border:1px solid #B7D5F6;background:#ffffff;" />`
        : '';

    return `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#F4F7FB;font-family:Inter,Arial,Helvetica,sans-serif;color:#0B111B;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F4F7FB;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#FFFFFF;border:1px solid #DCE4EF;border-radius:16px;overflow:hidden;box-shadow:0 8px 24px rgba(11,17,27,0.06);">
          <tr>
            <td style="background:linear-gradient(135deg,#E3F2FF 0%,#D4E8FF 100%);padding:22px 28px;border-bottom:1px solid #B7D5F6;">
              <table role="presentation" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="padding-right:14px;vertical-align:middle;">${logoImg}</td>
                  <td style="vertical-align:middle;">
                    <div style="font-size:18px;font-weight:800;letter-spacing:0.06em;color:#0B111B;line-height:1.15;">EZHUMIN TECHNOLOGIES</div>
                    <div style="font-size:11px;font-weight:700;letter-spacing:0.16em;color:#0052D4;margin-top:3px;">RISING WITH TECH</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:26px 28px 8px;">
              <h1 style="margin:0 0 6px;font-size:21px;font-weight:800;color:#0B111B;">${escapeHtml(title)}</h1>
              <p style="margin:0;font-size:14px;color:#475569;">${escapeHtml(subtitle)}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:14px 28px 26px;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#EBF4FF;border-top:1px solid #B7D5F6;padding:16px 28px;font-size:12px;color:#1E293B;text-align:center;">
              <strong>EZHUMIN TECHNOLOGIES</strong> &bull; 198, Main Road, Chettimandapam, Kumbakonam - 612001<br/>
              <span style="color:#475569;">+91 74181 59864 | +91 63812 42809 &bull; ezhumintech@gmail.com</span>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function verifySmtpConnection() {
    const transporter = getTransporter();
    if (!transporter) {
        return { configured: false, ok: false, error: 'SMTP_USER or SMTP_PASS missing in .env' };
    }
    try {
        await transporter.verify();
        return { configured: true, ok: true };
    } catch (err) {
        return { configured: true, ok: false, error: err.message };
    }
}

async function sendAdminApplicationNotification(app) {
    const transporter = getTransporter();
    if (!transporter) {
        console.warn('[Mailer] SMTP not configured — skipping admin notification email.');
        return;
    }

    const recipients = buildAdminRecipients();
    if (recipients.length === 0) return;

    const typeLabel = formatType(app.postType);
    const resumeRow = app.resumeUrl
        ? `<tr><td style="padding:8px 0;color:#64748B;width:150px;">Resume / Portfolio</td><td style="padding:8px 0;"><a href="${escapeHtml(app.resumeUrl)}" style="color:#0066FF;font-weight:600;text-decoration:none;">Open Link ↗</a></td></tr>`
        : '';
    const messageBlock = app.message
        ? `<div style="margin-top:16px;padding:14px 16px;background:#F4F7FB;border:1px solid #DCE4EF;border-radius:10px;">
             <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;color:#0052D4;text-transform:uppercase;margin-bottom:6px;">Applicant Note</div>
             <div style="font-size:13px;color:#1E293B;line-height:1.55;">${escapeHtml(app.message)}</div>
           </div>`
        : '';

    const bodyHtml = `
      <div style="display:inline-block;padding:4px 12px;border-radius:999px;background:#DBEAFE;border:1px solid #93C5FD;color:#0047B3;font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;margin-bottom:14px;">
        ${escapeHtml(typeLabel)}
      </div>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:14px;border-top:1px solid #E2E8F0;">
        <tr><td style="padding:8px 0;color:#64748B;width:150px;">Opportunity</td><td style="padding:8px 0;font-weight:700;color:#0B111B;">${escapeHtml(app.postTitle)}</td></tr>
        <tr><td style="padding:8px 0;color:#64748B;">Candidate Name</td><td style="padding:8px 0;font-weight:600;color:#0B111B;">${escapeHtml(app.fullName)}</td></tr>
        <tr><td style="padding:8px 0;color:#64748B;">Email</td><td style="padding:8px 0;"><a href="mailto:${escapeHtml(app.email)}" style="color:#0066FF;text-decoration:none;">${escapeHtml(app.email)}</a></td></tr>
        <tr><td style="padding:8px 0;color:#64748B;">Phone / WhatsApp</td><td style="padding:8px 0;color:#0B111B;">${escapeHtml(app.phone)}</td></tr>
        <tr><td style="padding:8px 0;color:#64748B;">College / Company</td><td style="padding:8px 0;color:#0B111B;">${escapeHtml(app.collegeOrCompany || '—')}</td></tr>
        <tr><td style="padding:8px 0;color:#64748B;">Department</td><td style="padding:8px 0;color:#0B111B;">${escapeHtml(app.department || '—')}</td></tr>
        <tr><td style="padding:8px 0;color:#64748B;">Year / Experience</td><td style="padding:8px 0;color:#0B111B;">${escapeHtml(app.yearOrExperience || '—')}</td></tr>
        <tr><td style="padding:8px 0;color:#64748B;">Verified Via</td><td style="padding:8px 0;color:#0B111B;text-transform:capitalize;">${escapeHtml(app.authProvider || 'local')}</td></tr>
        ${resumeRow}
        <tr><td style="padding:8px 0;color:#64748B;">Submitted At</td><td style="padding:8px 0;color:#0B111B;">${escapeHtml(new Date(app.createdAt || Date.now()).toLocaleString('en-IN'))}</td></tr>
      </table>
      ${messageBlock}
    `;

    const html = wrapEmailLayout(
        `New ${typeLabel}`,
        `${app.fullName} submitted a response for "${app.postTitle}".`,
        bodyHtml
    );

    await transporter.sendMail({
        from: `"Ezhumin Technologies Careers" <${process.env.SMTP_USER.trim()}>`,
        to: recipients.join(', '),
        subject: `[Ezhumin Careers] New ${typeLabel}: ${app.postTitle} — ${app.fullName}`,
        html,
        attachments: getLogoAttachment()
    });
}

async function sendApplicantConfirmation(app) {
    const transporter = getTransporter();
    if (!transporter || !app.email) return;

    const typeLabel = formatType(app.postType);
    const bodyHtml = `
      <p style="margin:0 0 14px;font-size:14px;line-height:1.65;color:#1E293B;">
        Hi <strong>${escapeHtml(app.fullName)}</strong>,<br/><br/>
        Thank you for submitting your <strong>${escapeHtml(typeLabel.toLowerCase())}</strong> for
        <strong>${escapeHtml(app.postTitle)}</strong> at Ezhumin Technologies. Our team has received your details and will reach out to you soon.
      </p>
      <div style="padding:14px 16px;background:#F4F7FB;border:1px solid #DCE4EF;border-radius:10px;font-size:13px;color:#334155;">
        <div><strong>Role / Event:</strong> ${escapeHtml(app.postTitle)}</div>
        <div style="margin-top:4px;"><strong>Type:</strong> ${escapeHtml(typeLabel)}</div>
        ${app.department ? `<div style="margin-top:4px;"><strong>Department:</strong> ${escapeHtml(app.department)}</div>` : ''}
        <div style="margin-top:4px;"><strong>Status:</strong> Received</div>
      </div>
      <p style="margin:16px 0 0;font-size:13px;color:#64748B;">
        If you have any questions, simply reply to this email or contact us via WhatsApp/Phone.
      </p>
    `;

    const html = wrapEmailLayout(
        app.postType === 'webinar' ? 'Registration Confirmed!' : 'Application Received!',
        `We've received your ${typeLabel.toLowerCase()}.`,
        bodyHtml
    );

    await transporter.sendMail({
        from: `"Ezhumin Technologies Careers" <${process.env.SMTP_USER.trim()}>`,
        to: app.email,
        subject: `${typeLabel} Received — ${app.postTitle} | Ezhumin Technologies`,
        html,
        attachments: getLogoAttachment()
    });
}

module.exports = {
    verifySmtpConnection,
    sendAdminApplicationNotification,
    sendApplicantConfirmation
};


async function sendPasswordResetEmail(toEmail, name, code) {
    const transporter = getTransporter();
    if (!transporter) {
        throw new Error('Email service is not configured.');
    }

    const bodyHtml = `
      <p style="margin:0 0 14px;font-size:14px;line-height:1.65;color:#1E293B;">
        Hi <strong>${escapeHtml(name || 'there')}</strong>,<br/><br/>
        Use the 6-digit verification code below to reset your Ezhumin Technologies Careers password.
        This code expires in <strong>15 minutes</strong>.
      </p>
      <div style="text-align:center;margin:20px 0;">
        <div style="display:inline-block;padding:14px 28px;background:#EBF4FF;border:1px solid #93C5FD;border-radius:12px;font-size:28px;font-weight:800;letter-spacing:0.28em;color:#0047B3;">
          ${escapeHtml(code)}
        </div>
      </div>
      <p style="margin:14px 0 0;font-size:12px;color:#64748B;">
        If you didn't request a password reset, you can safely ignore this email.
      </p>
    `;

    const html = wrapEmailLayout(
        'Reset Your Password',
        'Use this code to set a new password for your account.',
        bodyHtml
    );

    await transporter.sendMail({
        from: `"Ezhumin Technologies Careers" <${process.env.SMTP_USER.trim()}>`,
        to: toEmail,
        subject: `Password Reset Code: ${code} | Ezhumin Technologies`,
        html,
        attachments: getLogoAttachment()
    });
}

module.exports.sendPasswordResetEmail = sendPasswordResetEmail;


async function sendContactInquiryNotification(inquiry) {
    const transporter = getTransporter();
    if (!transporter) {
        console.warn('[Mailer] SMTP not configured — skipping contact inquiry email.');
        return;
    }

    const recipients = buildAdminRecipients();
    if (recipients.length === 0) return;

    const cleanWa = String(inquiry.whatsapp || '').replace(/[^\d]/g, '');
    const waLink = cleanWa
        ? `<a href="https://wa.me/${escapeHtml(cleanWa)}" style="color:#0066FF;text-decoration:none;">${escapeHtml(inquiry.whatsapp)} ↗</a>`
        : escapeHtml(inquiry.whatsapp);

    const bodyHtml = `
      <div style="display:inline-block;padding:4px 12px;border-radius:999px;background:#DBEAFE;border:1px solid #93C5FD;color:#0047B3;font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;margin-bottom:14px;">
        Website Contact Inquiry
      </div>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:14px;border-top:1px solid #E2E8F0;">
        <tr><td style="padding:8px 0;color:#64748B;width:150px;">Phone Number</td><td style="padding:8px 0;font-weight:600;color:#0B111B;">${escapeHtml(inquiry.phone)}</td></tr>
        <tr><td style="padding:8px 0;color:#64748B;">WhatsApp Number</td><td style="padding:8px 0;font-weight:600;color:#0B111B;">${waLink}</td></tr>
        <tr><td style="padding:8px 0;color:#64748B;">Email Address</td><td style="padding:8px 0;"><a href="mailto:${escapeHtml(inquiry.email)}" style="color:#0066FF;text-decoration:none;">${escapeHtml(inquiry.email)}</a></td></tr>
        <tr><td style="padding:8px 0;color:#64748B;">Submitted At</td><td style="padding:8px 0;color:#0B111B;">${escapeHtml(new Date(inquiry.createdAt || Date.now()).toLocaleString('en-IN'))}</td></tr>
      </table>
      <div style="margin-top:16px;padding:14px 16px;background:#F4F7FB;border:1px solid #DCE4EF;border-radius:10px;">
        <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;color:#0052D4;text-transform:uppercase;margin-bottom:6px;">Inquiry Message</div>
        <div style="font-size:14px;color:#1E293B;line-height:1.6;white-space:pre-wrap;">${escapeHtml(inquiry.message)}</div>
      </div>
    `;

    const html = wrapEmailLayout(
        'New Contact Inquiry',
        `A visitor submitted a contact inquiry from the Ezhumin Technologies website.`,
        bodyHtml
    );

    await transporter.sendMail({
        from: `"Ezhumin Technologies Website" <${process.env.SMTP_USER.trim()}>`,
        replyTo: inquiry.email,
        to: recipients.join(', '),
        subject: `[Ezhumin Contact] New Inquiry from ${inquiry.email}`,
        html,
        attachments: getLogoAttachment()
    });
}

module.exports.sendContactInquiryNotification = sendContactInquiryNotification;
