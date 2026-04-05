import nodemailer from 'nodemailer'

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_PASS
  }
})

export async function sendApprovalEmail(clientEmail, clientName) {
  await transporter.sendMail({
    from: `"Agenda Virtual" <${process.env.GMAIL_USER}>`,
    to: clientEmail,
    subject: '✅ Tu solicitud fue aprobada',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
        <h2 style="color: #7C3AED;">¡Hola ${clientName}! 👋</h2>
        <p>Tu solicitud ha sido <strong>aprobada</strong>.</p>
        <p>Ya puedes iniciar sesión y consultar la disponibilidad.</p>
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/login"
           style="background: #7C3AED; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; display: inline-block; margin: 16px 0;">
          Iniciar sesión
        </a>
        <p style="color: #94A3B8; font-size: 12px; margin-top: 24px;">Agenda Virtual</p>
      </div>
    `
  })
}

export async function sendRejectionEmail(clientEmail, clientName) {
  await transporter.sendMail({
    from: `"Agenda Virtual" <${process.env.GMAIL_USER}>`,
    to: clientEmail,
    subject: 'Actualización de tu solicitud',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
        <h2 style="color: #1E293B;">Hola ${clientName}</h2>
        <p>Gracias por tu interés. En este momento tu solicitud no pudo ser aceptada.</p>
        <p style="color: #94A3B8; font-size: 12px; margin-top: 24px;">Agenda Virtual</p>
      </div>
    `
  })
}

export async function sendAguinaldoEmail(clientEmail, clientName, accountNumber) {
  const isDecember = new Date().getMonth() === 11
  if (!isDecember) return { error: 'Solo disponible en diciembre' }

  await transporter.sendMail({
    from: `"Agenda Virtual" <${process.env.GMAIL_USER}>`,
    to: clientEmail,
    subject: '🎄 Felices fiestas',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
        <h2 style="color: #7C3AED;">🎄 ¡Felices fiestas!</h2>
        <p>Hola ${clientName}, le deseo una maravillosa temporada navideña.</p>
        <p>Si gusta hacerme llegar un aguinaldo voluntario, mis datos son:</p>
        <div style="background: #F3F0FF; padding: 16px; border-radius: 8px; margin: 16px 0;">
          <p style="margin: 0;"><strong>Número de cuenta:</strong> ${accountNumber}</p>
          <p style="margin: 8px 0 0;"><strong>Concepto:</strong> Aguinaldo</p>
        </div>
        <p style="color: #64748B; font-size: 13px;">Queda completamente a su consideración.</p>
        <p style="color: #94A3B8; font-size: 12px; margin-top: 24px;">Agenda Virtual</p>
      </div>
    `
  })
}
export async function sendConfirmationEmail(clientEmail, clientName, date, time, adminNotes) {
  await transporter.sendMail({
    from: `"Agenda Virtual" <${process.env.GMAIL_USER}>`,
    to: clientEmail,
    subject: '✅ Cita confirmada',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
        <h2 style="color: #7C3AED;">¡Hola ${clientName}! 📅</h2>
        <p>Tu cita ha sido <strong>confirmada</strong>.</p>
        <div style="background: #F3F0FF; padding: 16px; border-radius: 8px; margin: 16px 0;">
          <p style="margin: 0;"><strong>📆 Fecha:</strong> ${date}</p>
          <p style="margin: 8px 0 0;"><strong>🕐 Hora:</strong> ${time}</p>
          ${adminNotes ? `<p style="margin: 8px 0 0;"><strong>💬 Mensaje:</strong> ${adminNotes}</p>` : ''}
        </div>
        <p style="color: #64748B; font-size: 13px;">
          Si tienes alguna duda puedes responder este correo.
        </p>
        <p style="color: #94A3B8; font-size: 12px; margin-top: 24px;">Agenda Virtual</p>
      </div>
    `
  })
}