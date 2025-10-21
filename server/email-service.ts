import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

interface SendInvitationEmailParams {
  to: string;
  therapistName: string;
  invitationToken: string;
  subscriptionTier: string;
  expiresInDays: number;
  appUrl: string;
}

export async function sendTherapistInvitationEmail({
  to,
  therapistName,
  invitationToken,
  subscriptionTier,
  expiresInDays,
  appUrl,
}: SendInvitationEmailParams) {
  const invitationUrl = `${appUrl}/accept-invitation/${invitationToken}`;
  
  const tierNames: Record<string, string> = {
    free: "Gratuito",
    basic: "Básico",
    pro: "Profesional",
    enterprise: "Empresarial",
  };

  const html = `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Invitación a Psyqui</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f5;">
  <table role="presentation" style="width: 100%; border-collapse: collapse;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <table role="presentation" style="max-width: 600px; width: 100%; background-color: #ffffff; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
          
          <!-- Header with gradient -->
          <tr>
            <td style="background: linear-gradient(135deg, #4A90E2 0%, #7B68EE 100%); padding: 40px 30px; border-radius: 12px 12px 0 0; text-align: center;">
              <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 600;">Psyqui</h1>
              <p style="margin: 10px 0 0; color: rgba(255,255,255,0.9); font-size: 16px;">Plataforma para Terapeutas</p>
            </td>
          </tr>
          
          <!-- Main content -->
          <tr>
            <td style="padding: 40px 30px;">
              <h2 style="margin: 0 0 20px; color: #1a1a1a; font-size: 24px; font-weight: 600;">
                ¡Bienvenido/a a Psyqui!
              </h2>
              
              <p style="margin: 0 0 16px; color: #4a5568; font-size: 16px; line-height: 1.6;">
                Hola <strong>${therapistName}</strong>,
              </p>
              
              <p style="margin: 0 0 16px; color: #4a5568; font-size: 16px; line-height: 1.6;">
                Has sido invitado/a a unirte a <strong>Psyqui</strong>, la plataforma profesional para gestionar tu práctica terapéutica.
              </p>
              
              <p style="margin: 0 0 24px; color: #4a5568; font-size: 16px; line-height: 1.6;">
                Con Psyqui podrás administrar tus citas, dar seguimiento a pacientes, realizar videollamadas, gestionar pagos y mucho más, todo en un solo lugar.
              </p>
              
              <!-- Subscription tier badge -->
              <div style="background-color: #f7fafc; border-left: 4px solid #4A90E2; padding: 16px 20px; margin: 0 0 30px; border-radius: 4px;">
                <p style="margin: 0; color: #2d3748; font-size: 14px;">
                  <strong>Plan asignado:</strong> ${tierNames[subscriptionTier] || subscriptionTier}
                </p>
                <p style="margin: 8px 0 0; color: #718096; font-size: 14px;">
                  Incluye 30 días de prueba gratis
                </p>
              </div>
              
              <!-- Call to action button -->
              <table role="presentation" style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td align="center" style="padding: 0 0 30px;">
                    <a href="${invitationUrl}" style="display: inline-block; background: linear-gradient(135deg, #4A90E2 0%, #7B68EE 100%); color: #ffffff; text-decoration: none; padding: 16px 40px; border-radius: 8px; font-size: 16px; font-weight: 600; box-shadow: 0 4px 12px rgba(74, 144, 226, 0.3);">
                      Aceptar Invitación
                    </a>
                  </td>
                </tr>
              </table>
              
              <p style="margin: 0 0 16px; color: #718096; font-size: 14px; line-height: 1.6;">
                O copia y pega este enlace en tu navegador:
              </p>
              <p style="margin: 0 0 24px; color: #4A90E2; font-size: 14px; word-break: break-all;">
                ${invitationUrl}
              </p>
              
              <!-- Expiration warning -->
              <div style="background-color: #fef5e7; border-left: 4px solid #f59e0b; padding: 16px 20px; margin: 0 0 20px; border-radius: 4px;">
                <p style="margin: 0; color: #92400e; font-size: 14px;">
                  ⏰ Esta invitación expira en <strong>${expiresInDays} días</strong>
                </p>
              </div>
              
              <p style="margin: 0; color: #718096; font-size: 14px; line-height: 1.6;">
                Si tienes alguna pregunta o necesitas ayuda, no dudes en contactarnos.
              </p>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f7fafc; padding: 30px; border-radius: 0 0 12px 12px; text-align: center; border-top: 1px solid #e2e8f0;">
              <p style="margin: 0 0 8px; color: #718096; font-size: 14px;">
                © ${new Date().getFullYear()} Psyqui. Todos los derechos reservados.
              </p>
              <p style="margin: 0; color: #a0aec0; font-size: 12px;">
                Plataforma profesional para terapeutas en México
              </p>
            </td>
          </tr>
          
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;

  try {
    const { data, error } = await resend.emails.send({
      from: 'Psyqui <onboarding@resend.dev>',
      to: [to],
      subject: '¡Bienvenido/a a Psyqui! 🎉 - Acepta tu invitación',
      html,
    });

    if (error) {
      console.error('Error sending invitation email:', error);
      throw new Error(`Failed to send email: ${error.message}`);
    }

    console.log('Invitation email sent successfully:', data);
    return { success: true, messageId: data?.id };
  } catch (error) {
    console.error('Error in sendTherapistInvitationEmail:', error);
    throw error;
  }
}

interface SendWelcomeEmailParams {
  to: string;
  therapistName: string;
  appUrl: string;
}

interface SendPasswordResetEmailParams {
  to: string;
  therapistName: string;
  resetToken: string;
  appUrl: string;
}

export async function sendPasswordResetEmail({
  to,
  therapistName,
  resetToken,
  appUrl,
}: SendPasswordResetEmailParams) {
  const resetUrl = `${appUrl}/reset-password/${resetToken}`;
  
  const html = `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Restablecer Contraseña - Psyqui</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f5;">
  <table role="presentation" style="width: 100%; border-collapse: collapse;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <table role="presentation" style="max-width: 600px; width: 100%; background-color: #ffffff; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
          
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #4A90E2 0%, #7B68EE 100%); padding: 40px 30px; border-radius: 12px 12px 0 0; text-align: center;">
              <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 600;">Psyqui</h1>
              <p style="margin: 10px 0 0; color: rgba(255,255,255,0.9); font-size: 16px;">Restablecer Contraseña</p>
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 40px 30px;">
              <p style="margin: 0 0 16px; color: #4a5568; font-size: 16px; line-height: 1.6;">
                Hola <strong>${therapistName}</strong>,
              </p>
              
              <p style="margin: 0 0 16px; color: #4a5568; font-size: 16px; line-height: 1.6;">
                Recibimos una solicitud para restablecer tu contraseña en Psyqui.
              </p>
              
              <p style="margin: 0 0 24px; color: #4a5568; font-size: 16px; line-height: 1.6;">
                Haz clic en el botón de abajo para crear una nueva contraseña:
              </p>
              
              <!-- Call to action button -->
              <table role="presentation" style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td align="center" style="padding: 0 0 30px;">
                    <a href="${resetUrl}" style="display: inline-block; background: linear-gradient(135deg, #4A90E2 0%, #7B68EE 100%); color: #ffffff; text-decoration: none; padding: 16px 40px; border-radius: 8px; font-size: 16px; font-weight: 600; box-shadow: 0 4px 12px rgba(74, 144, 226, 0.3);">
                      Restablecer Contraseña
                    </a>
                  </td>
                </tr>
              </table>
              
              <p style="margin: 0 0 16px; color: #718096; font-size: 14px; line-height: 1.6;">
                O copia y pega este enlace en tu navegador:
              </p>
              <p style="margin: 0 0 24px; color: #4A90E2; font-size: 14px; word-break: break-all;">
                ${resetUrl}
              </p>
              
              <!-- Expiration warning -->
              <div style="background-color: #fef5e7; border-left: 4px solid #f59e0b; padding: 16px 20px; margin: 0 0 20px; border-radius: 4px;">
                <p style="margin: 0; color: #92400e; font-size: 14px;">
                  Este enlace expira en <strong>1 hora</strong>
                </p>
              </div>
              
              <p style="margin: 0; color: #718096; font-size: 14px; line-height: 1.6;">
                Si no solicitaste restablecer tu contraseña, ignora este mensaje y tu contraseña permanecerá sin cambios.
              </p>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f7fafc; padding: 30px; border-radius: 0 0 12px 12px; text-align: center; border-top: 1px solid #e2e8f0;">
              <p style="margin: 0; color: #718096; font-size: 14px;">
                © ${new Date().getFullYear()} Psyqui
              </p>
            </td>
          </tr>
          
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;

  try {
    const { data, error } = await resend.emails.send({
      from: 'Psyqui <onboarding@resend.dev>',
      to: [to],
      subject: 'Restablecer tu contraseña en Psyqui',
      html,
    });

    if (error) {
      console.error('Error sending password reset email:', error);
      throw new Error(`Failed to send email: ${error.message}`);
    }

    console.log('Password reset email sent successfully:', data);
    return { success: true, messageId: data?.id };
  } catch (error) {
    console.error('Error in sendPasswordResetEmail:', error);
    throw error;
  }
}

export async function sendWelcomeEmail({
  to,
  therapistName,
  appUrl,
}: SendWelcomeEmailParams) {
  const html = `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Bienvenido/a a Psyqui</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f5;">
  <table role="presentation" style="width: 100%; border-collapse: collapse;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <table role="presentation" style="max-width: 600px; width: 100%; background-color: #ffffff; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
          
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #4A90E2 0%, #7B68EE 100%); padding: 40px 30px; border-radius: 12px 12px 0 0; text-align: center;">
              <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 600;">🎉 ¡Cuenta Activada!</h1>
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 40px 30px;">
              <p style="margin: 0 0 16px; color: #4a5568; font-size: 16px; line-height: 1.6;">
                Hola <strong>${therapistName}</strong>,
              </p>
              
              <p style="margin: 0 0 16px; color: #4a5568; font-size: 16px; line-height: 1.6;">
                ¡Tu cuenta en Psyqui ha sido activada exitosamente! Ya puedes comenzar a usar todas las funcionalidades de la plataforma.
              </p>
              
              <p style="margin: 0 0 24px; color: #4a5568; font-size: 16px; line-height: 1.6;">
                Ahora puedes:
              </p>
              
              <ul style="margin: 0 0 24px; padding-left: 20px; color: #4a5568; font-size: 16px; line-height: 1.8;">
                <li>Gestionar tus citas y pacientes</li>
                <li>Realizar videollamadas con tus pacientes</li>
                <li>Generar links de pago con Stripe</li>
                <li>Llevar registro de sesiones y notas</li>
                <li>Ver estadísticas de tu práctica</li>
              </ul>
              
              <table role="presentation" style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td align="center" style="padding: 0 0 20px;">
                    <a href="${appUrl}/login" style="display: inline-block; background: linear-gradient(135deg, #4A90E2 0%, #7B68EE 100%); color: #ffffff; text-decoration: none; padding: 16px 40px; border-radius: 8px; font-size: 16px; font-weight: 600; box-shadow: 0 4px 12px rgba(74, 144, 226, 0.3);">
                      Ir a Psyqui
                    </a>
                  </td>
                </tr>
              </table>
              
              <p style="margin: 0; color: #718096; font-size: 14px; line-height: 1.6;">
                Si necesitas ayuda para comenzar, no dudes en contactarnos.
              </p>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f7fafc; padding: 30px; border-radius: 0 0 12px 12px; text-align: center; border-top: 1px solid #e2e8f0;">
              <p style="margin: 0; color: #718096; font-size: 14px;">
                © ${new Date().getFullYear()} Psyqui
              </p>
            </td>
          </tr>
          
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;

  try {
    const { data, error } = await resend.emails.send({
      from: 'Psyqui <onboarding@resend.dev>',
      to: [to],
      subject: '¡Bienvenido/a a Psyqui! Tu cuenta está lista',
      html,
    });

    if (error) {
      console.error('Error sending welcome email:', error);
      throw new Error(`Failed to send email: ${error.message}`);
    }

    console.log('Welcome email sent successfully:', data);
    return { success: true, messageId: data?.id };
  } catch (error) {
    console.error('Error in sendWelcomeEmail:', error);
    throw error;
  }
}
