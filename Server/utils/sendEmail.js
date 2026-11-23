
import nodemailer from "nodemailer";

const sendEmail = async (to, subject, html) => {

    // Create transporter when sending email
    const transporter = nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,

        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        }
    });

    // Send email
    await transporter.sendMail({
        from: `"EncryptX" <${process.env.EMAIL_USER}>`,
        to,
        subject,
        html
    });

};

export default sendEmail;
