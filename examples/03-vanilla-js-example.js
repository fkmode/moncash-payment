/**
 * Exemple 3: Utilisation simple en JavaScript vanilla
 */

// Installation: npm install moncash-payment
const { MonCashClient } = require('moncash-payment');

// Configuration
const client = new MonCashClient({
  mode: 'sandbox',
  clientId: process.env.MONCASH_CLIENT_ID,
  clientSecret: process.env.MONCASH_SECRET,
});

// Exemple 1: Créer un paiement
async function creerPaiement() {
  try {
    const payment = await client.createPayment({
      amount: 1530,
      description: 'Achat de produits',
      returnUrl: 'https://monsite.com/success',
      orderId: 'ORDER-' + Date.now(),
      customerPhone: '50931189675',
    });

    console.log('✅ Paiement créé!');
    console.log('URL de redirection:', payment.redirectUrl);
  } catch (error) {
    console.error('❌ Erreur:', error.message);
  }
}

// Exemple 2: Vérifier une transaction
async function verifierTransaction() {
  try {
    const transaction = await client.retrieveTransaction({
      transactionId: '2038525109',
    });

    console.log('Statut:', transaction.status);
    console.log('Montant:', transaction.amount);

    if (transaction.status === 'successful') {
      console.log('✅ Transaction réussie!');
    }
  } catch (error) {
    console.error('❌ Erreur:', error.message);
  }
}

// Lancer
creerPaiement();
verifierTransaction();
