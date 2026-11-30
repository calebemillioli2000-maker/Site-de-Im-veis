import { initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { logger } from 'firebase-functions';
import { defineSecret, defineString } from 'firebase-functions/params';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';

initializeApp();

const FIRESTORE_DATABASE_ID = 'ai-studio-millioliimveis-931f9e72-9685-405e-9bb7-0cafd5db50b6';
const db = getFirestore(FIRESTORE_DATABASE_ID);

// Optional secret managed via Firebase Secret Manager:
// firebase functions:secrets:set EMAIL_PROVIDER_API_KEY
const EMAIL_PROVIDER_API_KEY = defineSecret('EMAIL_PROVIDER_API_KEY');
const EMAIL_FROM_ADDRESS = defineString('EMAIL_FROM_ADDRESS', {
  default: 'Millioli Imóveis <no-reply@millioliimoveis.com.br>',
});
const DEFAULT_NOTIFY_EMAIL = 'millioli.imoveis.consultoria@outlook.com';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Optional Firestore trigger that sends an email alert whenever a new contact is saved.
 * Contact creation in Firestore never depends on this function succeeding.
 */
export const notifyOnNewContact = onDocumentCreated(
  {
    document: 'contacts/{contactId}',
    database: FIRESTORE_DATABASE_ID,
    region: 'southamerica-east1',
    secrets: [EMAIL_PROVIDER_API_KEY],
  },
  async (event) => {
    const snapshot = event.data;
    if (!snapshot) return;

    const apiKey = EMAIL_PROVIDER_API_KEY.value()?.trim();
    if (!apiKey) {
      logger.info('EMAIL_PROVIDER_API_KEY not set; skipping optional email notification.');
      await snapshot.ref.update({
        emailNotified: false,
        notificationStatus: 'disabled',
        updatedAt: FieldValue.serverTimestamp(),
      });
      return;
    }

    const data = snapshot.data() as Record<string, unknown>;
    const name = String(data.name ?? '');
    const phone = String(data.phone ?? '');
    const email = String(data.email ?? '');
    const subject = String(data.subject ?? 'Contato pelo site');
    const message = String(data.message ?? '');
    const contactDate = String(data.contactDate ?? '');
    const contactTime = String(data.contactTime ?? '');
    const propertyCode = typeof data.propertyCode === 'string' ? data.propertyCode : '';
    const propertyTitle = typeof data.propertyTitle === 'string' ? data.propertyTitle : '';

    let recipient = DEFAULT_NOTIFY_EMAIL;
    try {
      const settingsSnap = await db.doc('site_settings/main').get();
      const configuredEmail = settingsSnap.data()?.email;
      if (typeof configuredEmail === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(configuredEmail)) {
        recipient = configuredEmail;
      }
    } catch {
      // Keep default recipient
    }

    const safeSubject = subject.replace(/[\r\n]+/g, ' ').trim().slice(0, 120);
    const propertyBlock = propertyTitle
      ? `<p><strong>Imóvel relacionado:</strong> ${escapeHtml(
          `${propertyCode ? `${propertyCode} — ` : ''}${propertyTitle}`,
        )}</p>`
      : '';

    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: EMAIL_FROM_ADDRESS.value(),
          to: [recipient],
          reply_to: email,
          subject: `[Millioli Imóveis] Novo contato: ${safeSubject}`,
          html: `
            <div style="font-family: Arial, sans-serif; color: #3F1C20; max-width: 600px;">
              <h2 style="color: #6A1424;">Novo contato — Millioli Imóveis</h2>
              <p><strong>Data / Horário:</strong> ${escapeHtml(`${contactDate} ${contactTime}`.trim())}</p>
              <p><strong>Nome:</strong> ${escapeHtml(name)}</p>
              <p><strong>Telefone / WhatsApp:</strong> ${escapeHtml(phone)}</p>
              <p><strong>E-mail:</strong> ${escapeHtml(email)}</p>
              <p><strong>Assunto:</strong> ${escapeHtml(subject)}</p>
              ${propertyBlock}
              <hr style="border: none; border-top: 1px solid #E4DDD8; margin: 16px 0;" />
              <p><strong>Mensagem:</strong></p>
              <p style="white-space: pre-wrap;">${escapeHtml(message)}</p>
            </div>
          `,
        }),
      });

      if (!response.ok) {
        throw new Error(`Email API HTTP ${response.status}`);
      }

      await snapshot.ref.update({
        emailNotified: true,
        notificationStatus: 'sent',
        updatedAt: FieldValue.serverTimestamp(),
      });
    } catch (error) {
      logger.error('Failed to send optional email alert:', error);
      await snapshot.ref.update({
        emailNotified: false,
        notificationStatus: 'failed',
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
  },
);
