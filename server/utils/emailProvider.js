const nodemailer = require('nodemailer');

const isConfigured = () =>
    Boolean(process.env.SMTP_HOST &&
        process.env.SMTP_PORT &&
        process.env.SMTP_USER &&
        process.env.SMTP_PASS &&
        process.env.EMAIL_FROM);

const sendMail = async ({ to, subject, text }) => {
    if (!isConfigured()) {
        throw new Error('EMAIL_PROVIDER_NOT_CONFIGURED');
    }
    const transport = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
        }
    });
    await transport.sendMail({
        from: process.env.EMAIL_FROM,
        to,
        subject,
        text
    });
};

module.exports = { isConfigured, sendMail };
