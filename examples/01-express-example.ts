/**
 * Exemple 1: Utilisation simple avec Express
 */

import { MonCashClient, WebhookManager } from 'moncash-payment';

// Configuration
const moncashClient = new MonCashClient({
  mode: 'sandbox',
  clientId: process.env.MONCASH_CLIENT_ID!,
  clientSecret: process.env.MONCASH_SECRET!,
});

// ============================================
// 1️⃣ Créer un paiement
// ============================================
async function createOrderPayment() {
  try {
    const payment = await moncashClient.createPayment({
      amount: 1530, // HTG
      description: 'Achat de produits',
      returnUrl: 'http://localhost:3000/payment/success',
      cancelUrl: 'http://localhost:3000/payment/cancel',
      orderId: `ORDER-${Date.now()}`,
      customerPhone: '50931189675',
    });

    console.log('✅ Paiement créé!');
    console.log('Token:', payment.paymentToken);
    console.log('Redirection URL:', payment.redirectUrl);
    console.log('Expire dans:', payment.expiresIn, 'secondes');

    // Rediriger l'utilisateur vers payment.redirectUrl
    return payment;
  } catch (error: any) {
    console.error('❌ Erreur:', error.message);
  }
}

// ============================================
// 2️⃣ Valider une transaction (webhook)
// ============================================
async function handleWebhook(req: any, res: any) {
  try {
    const webhookManager = new WebhookManager(moncashClient, {
      onSuccess: async (transaction, payload) => {
        console.log('💰 Paiement réussi!');
        console.log('Montant:', transaction.amount);
        console.log('Commande:', transaction.orderId);
        
        // Mettre à jour ta base de données
        // await database.orders.update(transaction.orderId, { status: 'paid' });
      },

      onFailure: async (transaction, payload) => {
        console.log('❌ Paiement échoué');
        // await database.orders.update(transaction.orderId, { status: 'failed' });
      },

      onError: async (error, payload) => {
        console.error('Erreur webhook:', error.message);
      },
    });

    // Traiter le webhook
    await webhookManager.handle(req.body);

    res.status(200).json({ success: true });
  } catch (error: any) {
    console.error('Erreur webhook:', error);
    res.status(500).json({ error: error.message });
  }
}

// ============================================
// 3️⃣ Vérifier une transaction manuellement
// ============================================
async function checkTransaction(transactionId: string) {
  try {
    const transaction = await moncashClient.retrieveTransaction({
      transactionId,
    });

    console.log('Transaction:', transaction.status);
    console.log('Montant:', transaction.amount);
    console.log('Payeur:', transaction.payerPhone);

    if (transaction.status === 'successful') {
      console.log('✅ Paiement confirmé!');
    }
  } catch (error: any) {
    console.error('❌ Erreur:', error.message);
  }
}

// Exporter pour Express
export { createOrderPayment, handleWebhook, checkTransaction };
