import { Resend } from 'resend';

let connectionSettings: any;

async function getCredentials() {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('X_REPLIT_TOKEN not found for repl/depl');
  }

  connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=resend',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  if (!connectionSettings || (!connectionSettings.settings.api_key)) {
    throw new Error('Resend not connected');
  }
  return { apiKey: connectionSettings.settings.api_key, fromEmail: connectionSettings.settings.from_email };
}

async function getUncachableResendClient() {
  const credentials = await getCredentials();
  return {
    client: new Resend(credentials.apiKey),
    fromEmail: credentials.fromEmail
  };
}

export async function sendApprovalEmail(toEmail: string, companyName: string) {
  try {
    const { client, fromEmail } = await getUncachableResendClient();
    
    await client.emails.send({
      from: fromEmail || 'FreightFlow <noreply@freightflow.com>',
      to: toEmail,
      subject: 'Your FreightFlow Application Has Been Approved!',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #2563eb;">Welcome to FreightFlow!</h1>
          <p>Great news! Your application for <strong>${companyName}</strong> has been approved.</p>
          <p>You can now access your dashboard and start using all features of FreightFlow.</p>
          <div style="margin: 30px 0;">
            <a href="${process.env.REPLIT_DEV_DOMAIN ? 'https://' + process.env.REPLIT_DEV_DOMAIN : ''}/dashboard" 
               style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">
              Go to Dashboard
            </a>
          </div>
          <p>Thank you for joining FreightFlow!</p>
          <p style="color: #666; font-size: 12px;">This is an automated message from FreightFlow.</p>
        </div>
      `
    });
    
    console.log(`Approval email sent to ${toEmail}`);
    return true;
  } catch (error) {
    console.error('Failed to send approval email:', error);
    return false;
  }
}

export async function sendRejectionEmail(toEmail: string, companyName: string, reason?: string) {
  try {
    const { client, fromEmail } = await getUncachableResendClient();
    
    await client.emails.send({
      from: fromEmail || 'FreightFlow <noreply@freightflow.com>',
      to: toEmail,
      subject: 'FreightFlow Application Status Update',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #dc2626;">Application Update</h1>
          <p>We regret to inform you that your application for <strong>${companyName}</strong> could not be approved at this time.</p>
          ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ''}
          <p>If you believe this was a mistake or would like to resubmit your application with updated documentation, please contact our support team.</p>
          <p style="color: #666; font-size: 12px;">This is an automated message from FreightFlow.</p>
        </div>
      `
    });
    
    console.log(`Rejection email sent to ${toEmail}`);
    return true;
  } catch (error) {
    console.error('Failed to send rejection email:', error);
    return false;
  }
}
