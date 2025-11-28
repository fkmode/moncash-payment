/**
 * Exemple Backend Simple pour HTML
 * 
 * Utilise cet exemple avec un serveur Express
 * npm install express cors body-parser moncash-payment
 */

import express from 'express';
import cors from 'cors';
import { MonCashClient } from 'moncash-payment';

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public')); // Servir les fichiers HTML

// Initialiser MonCash
const moncash = new MonCashClient({
  clientId: process.env.MONCASH_CLIENT_ID || 'test_id',
  clientSecret: process.env.MONCASH_SECRET || 'test_secret',
  mode: 'sandbox',
});

// ============================================
// Route: Créer un paiement
// ============================================
app.post('/api/payment/create', async (req, res) => {
  try {
    const { amount, description, orderId, customerPhone } = req.body;

    // Validation
    if (!amount || amount <= 0) {
      return res.status(400).json({ error: 'Montant invalide' });
    }

    if (!description) {
      return res.status(400).json({ error: 'Description requise' });
    }

    // Créer le paiement
    const payment = await moncash.createPayment({
      amount,
      description,
      returnUrl: `${process.env.BASE_URL || 'http://localhost:3000'}/payment/success`,
      cancelUrl: `${process.env.BASE_URL || 'http://localhost:3000'}/payment/cancel`,
      orderId: orderId || `ORDER-${Date.now()}`,
      customerPhone,
    });

    res.json({
      success: true,
      payment: {
        paymentToken: payment.paymentToken,
        redirectUrl: payment.redirectUrl,
        expiresIn: payment.expiresIn,
      },
    });

  } catch (error: any) {
    console.error('Erreur création paiement:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// Route: Webhook (MonCash envoie les paiements ici)
// ============================================
app.post('/api/payment/webhook', async (req, res) => {
  try {
    console.log('Webhook reçu:', req.body);

    // Valider la transaction
    const transaction = await moncash.retrieveTransaction({
      transactionId: req.body.transactionId,
    });

    if (transaction.status === 'successful') {
      console.log('✅ Paiement confirmé:', transaction.orderId);
      
      // Mettre à jour ta base de données ici
      // await db.orders.update(transaction.orderId, { paid: true });

      // Envoyer notification Discord (optionnel)
      // await notifyDiscord(`Paiement reçu: ${transaction.amount} HTG`);
    }

    res.json({ success: true });

  } catch (error: any) {
    console.error('Erreur webhook:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================
// Routes de redirection (optionnel)
// ============================================
app.get('/payment/success', (req, res) => {
  res.send(`
    <h1>✅ Paiement Réussi!</h1>
    <p>Merci pour votre achat.</p>
    <a href="/">Retour</a>
  `);
});

app.get('/payment/cancel', (req, res) => {
  res.send(`
    <h1>❌ Paiement Annulé</h1>
    <p>Vous avez annulé le paiement.</p>
    <a href="/">Retour</a>
  `);
});

// ============================================
// Démarrer le serveur
// ============================================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Serveur démarré sur http://localhost:${PORT}`);
  console.log(`📝 Formulaire: http://localhost:${PORT}/04-html-simple.html`);
});
