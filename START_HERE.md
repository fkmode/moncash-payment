🎯 **COMMENCE ICI!**

# MonCash Payment Module

⚠️ **NON-OFFICIEL** - Créé par la communauté

Module simple pour les paiements MonCash en Node.js.

---

## ⚡ Installation

```bash
npm install moncash-payment
```

---

## 🚀 Utilisation Rapide

```typescript
import { MonCashClient } from 'moncash-payment';

const moncash = new MonCashClient({
  clientId: process.env.MONCASH_CLIENT_ID,
  clientSecret: process.env.MONCASH_SECRET,
});

// Créer un paiement
const payment = await moncash.createPayment({
  amount: 1530,
  description: 'Achat',
  returnUrl: 'https://monsite.com/success',
});

// Rediriger: window.location.href = payment.redirectUrl
```

---

## 📚 Documentation

- **README.md** → Documentation complète
- **examples/** → Code réel (Express, Next.js)

---

## 💡 Cas d'Usage

### Créer un paiement
```typescript
const payment = await moncash.createPayment({
  amount: 1530,
  description: 'Achat produits',
  returnUrl: 'https://monsite.com/success',
  orderId: 'ORDER-123',
});
```

### Vérifier un paiement
```typescript
const transaction = await moncash.retrieveTransaction({
  transactionId: '2038525109',
});

if (transaction.status === 'successful') {
  console.log('Paiement reçu');
}
```

### Traiter un webhook
```typescript
const webhookManager = new WebhookManager(moncash, {
  onSuccess: async (transaction) => {
    console.log('Paiement confirmé:', transaction.amount);
  },
});

await webhookManager.handle(req.body);
```

---

## 📝 Configuration

Crée `.env.local`:
```env
MONCASH_CLIENT_ID=ton_id
MONCASH_SECRET=ton_secret
MONCASH_MODE=sandbox
```

---

## 🔗 Liens

- GitHub: https://github.com/yourname/moncash-payment
- NPM: https://www.npmjs.com/package/moncash-payment

---

**C'est tout! Consulte README.md pour plus de détails.**

