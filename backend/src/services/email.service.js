import nodemailer from "nodemailer";
import addressParser from "nodemailer/lib/addressparser/index.js";
import { env } from "../config/env.js";
import { getEmailBranding } from "./email-branding.service.js";

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
const htmlTemplate = ({ brandName, logo, title, name, introduction, account, role, activationUrl, category }) => {
  const brand = escapeHtml(brandName);
  const url = escapeHtml(activationUrl);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title></head><body style="margin:0;background:#f4f5fa;font-family:Arial,Helvetica,sans-serif;color:#334155"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f5fa"><tr><td align="center" style="padding:28px 12px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#fff;border:1px solid #e2e8f0;border-radius:16px"><tr><td style="padding:28px 28px 22px;border-bottom:1px solid #eef2f7">${logo ? `<img src="cid:site-brand-logo" alt="${brand}" width="140" style="display:block;max-width:140px;max-height:70px;width:auto;height:auto;margin-bottom:12px">` : ""}<div style="font-size:18px;font-weight:700;color:#312e81">${brand}</div></td></tr><tr><td style="padding:28px"><h1 style="margin:0 0 24px;font-size:24px;line-height:1.35;color:#0f172a">${escapeHtml(title)}</h1><p style="margin:0 0 14px;font-size:15px;line-height:1.7">Hello ${escapeHtml(name)},</p><p style="margin:0 0 22px;font-size:15px;line-height:1.7">${escapeHtml(introduction)}</p>${account ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f5f3ff;border:1px solid #e0e7ff;border-radius:10px"><tr><td style="padding:16px"><div style="font-size:12px;color:#64748b;margin-bottom:7px">Your ${escapeHtml(role)} portal ID</div><div style="font-size:18px;font-weight:600;color:#312e81">${escapeHtml(account.loginId)}</div></td></tr></table><table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0"><tr><td bgcolor="#4f46e5" style="border-radius:8px"><a href="${url}" style="display:inline-block;padding:14px 24px;color:#fff;text-decoration:none;font-size:14px;font-weight:700">Set your password →</a></td></tr></table><p style="font-size:13px;line-height:1.7;color:#64748b">This link expires in <strong>24 hours</strong> and can be used once. Keep it private. If it expires, contact our team for a new link.</p><p style="font-size:12px;line-height:1.7;color:#64748b">If the button does not work, copy this link into your browser:<br><a href="${url}" style="color:#4f46e5;word-break:break-all">${url}</a></p>` : ""}<p style="margin:26px 0 0;font-size:14px;line-height:1.7">Regards,<br><strong>${brand} Team</strong></p></td></tr><tr><td style="padding:18px 28px;border-top:1px solid #eef2f7;font-size:11px;line-height:1.7;color:#94a3b8">${brand} · ${escapeHtml(category || (account ? "Account setup" : "Registration confirmation"))}<br>This is an automated message. Never share your password or setup link.</td></tr></table></td></tr></table></body></html>`;
};

export const createEmailService = ({ transport, from, clientUrl, getBranding = async () => ({}) }) => {
  const send = async (build) => {
    if (!transport || !from) return { status: "not_configured" };
    try {
      const branding = await getBranding();
      const sender = typeof from === "string" ? addressParser(from)[0] : from;
      const brandName = String(branding.brandName || sender?.name || "Our team").replace(/[\r\n]/g, " ").trim();
      const message = build(brandName);
      const html = htmlTemplate({ ...message, brandName, logo: branding.logo });
      const result = await transport.sendMail({
        from: sender?.address ? { address: sender.address, name: brandName } : from,
        to: message.to, subject: `${brandName}: ${message.title}`, text: message.text, html,
        ...(branding.logo ? { attachments: [{ filename: "brand-logo", content: branding.logo.content, contentType: branding.logo.contentType, cid: "site-brand-logo", contentDisposition: "inline" }] } : {}),
      });
      return { status: result.rejected?.length ? "failed" : "sent" };
    } catch {
      // Never log message bodies, passwords or activation tokens.
      console.error("Email delivery failed. Check SMTP configuration and provider logs.");
      return { status: "failed" };
    }
  };
  return {
    sendRegistrationConfirmation: (role, profile) => send((brandName) => {
      const title = role === "teacher" ? "Teacher application received" : "Tuition request received";
      const introduction = role === "teacher"
        ? `Thank you for applying to teach with ${brandName}. We have received your teacher profile and our team will review it. Once approved, you will receive an email with instructions to set your portal password.`
        : `Thank you for contacting ${brandName}. We have received your tuition request. Our team will contact you shortly to discuss your requirements.`;
      return { to: profile.email, title, name: profile.fullName, introduction,
        text: `Hello ${profile.fullName},\n\n${introduction}\n\nRegards,\n${brandName} Team` };
    }),
    sendStudentAssignmentNotification: (assignment, status) => send((brandName) => {
      const student = assignment.studentEnquiryId;
      const tutor = assignment.tutorId;
      const started = status === "tuition_started";
      const title = started ? "Your tuition has started" : "Your teacher has been assigned";
      const date = assignment.tuitionStartedAt ? new Date(assignment.tuitionStartedAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "long", year: "numeric" }) : "";
      const introduction = started
        ? `Your tuition with ${tutor.fullName} has started${date ? ` on ${date}` : ""}. Please contact our team if you need help with your classes.`
        : `${tutor.fullName} has been assigned as your teacher. Our team will help coordinate your classes and the next steps.`;
      return { to: student.email, title, name: student.fullName, introduction, category: "Tuition update",
        text: `Hello ${student.fullName},\n\n${introduction}\n\nRegards,\n${brandName} Team` };
    }),
    sendTeacherStatusNotification: (profile, status) => {
      if (!["rejected", "suspended"].includes(status)) return Promise.resolve({ status: "not_applicable" });
      return send((brandName) => {
        const title = status === "rejected" ? "Your teacher application was not approved" : "Your teacher profile has been suspended";
        const introduction = status === "rejected"
          ? "Thank you for your interest in teaching with us. After reviewing your application, we are unable to approve your teacher profile at this time. If you have questions or would like to clarify your details, please contact our team."
          : "Your teacher profile has been suspended. Access to your teacher portal is unavailable while this suspension remains in place. Please contact our team if you have questions or need help with the next steps.";
        return { to: profile.email, title, name: profile.fullName, introduction, category: "Teacher profile update",
          text: `Hello ${profile.fullName},\n\n${introduction}\n\nRegards,\n${brandName} Team` };
      });
    },
    sendPortalSuspensionNotification: (role, profile) => send((brandName) => {
      const title = "Your portal access has been suspended";
      const introduction = `Access to your ${role} portal has been suspended. You cannot sign in while access is suspended. Please contact our team if you have questions or need assistance.`;
      return { to: profile.email, title, name: profile.fullName, introduction, category: "Portal access update",
        text: `Hello ${profile.fullName},\n\n${introduction}\n\nRegards,\n${brandName} Team` };
    }),
    sendPortalInvitation: (role, profile, account, token, { approved = false } = {}) => send((brandName) => {
      const activationUrl = new URL(`/portal/activate?token=${encodeURIComponent(token)}`, clientUrl).href;
      const title = approved ? "Your teacher profile is approved" : "Set your portal password";
      const introduction = approved ? "Congratulations! Your teacher profile has been approved. Set your password to access your teaching portal." : "Your portal is ready. Use the secure button below to set your password.";
      return { to: profile.email, title, name: profile.fullName, introduction, account, role, activationUrl,
        text: `Hello ${profile.fullName},\n\n${introduction}\n\nSet your password:\n${activationUrl}\n\nYour ${role} portal ID: ${account.loginId}\nThis link expires in 24 hours and can be used once. If it expires, contact our team for a new link. Do not share this link.\n\nRegards,\n${brandName} Team` };
    }),
  };
};

const transport = env.smtpHost ? nodemailer.createTransport({
  host: env.smtpHost, port: env.smtpPort, secure: env.smtpSecure,
  requireTLS: !env.smtpSecure,
  ...(env.smtpUser ? { auth: { user: env.smtpUser, pass: env.smtpPassword } } : {}),
  connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
}) : null;
export const { sendStudentAssignmentNotification, sendRegistrationConfirmation, sendPortalInvitation, sendTeacherStatusNotification, sendPortalSuspensionNotification } = createEmailService({ transport, from: env.mailFrom, clientUrl: env.clientOrigins[0], getBranding: getEmailBranding });
export const emailDeliveryMessage = (delivery) => delivery.status === "missing_recipient" ? "Student email address is missing; no email sent." : delivery.status === "access_restricted" ? "Portal access remains suspended or revoked; no setup email sent." : delivery.status === "sent" ? "Email sent." : delivery.status === "not_configured" ? "Email is not configured; contact the administrator." : "Email delivery failed; please check the email configuration.";
