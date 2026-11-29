import nodemailer from "nodemailer";

export async function sendCustomerNotification({ to, subject, text }) {
  if (!process.env.SMTP_HOST) {
    console.log(
      `[Automated Email Simulated] To: ${to} | Subject: ${subject} | Body: ${text}`,
    );
    return { delivered: true, mode: "simulated" };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  const info = await transporter.sendMail({
    from: `"Store CRM" <${process.env.SMTP_USER}>`,
    to,
    subject,
    text,
  });

  return { delivered: true, mode: "smtp", messageId: info.messageId };
}
