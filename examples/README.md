# Exemples d'Utilisation

## 1. Express (01-express-example.ts)

Application Express complète avec paiements MonCash.

```bash
npm install express moncash-payment
tsx examples/01-express-example.ts
```

Routes:
- `POST /api/payment/create` - Créer un paiement
- `POST /api/payment/webhook` - Recevoir les webhooks

---

## 2. Next.js (02-nextjs-example.ts)

Intégration avec Next.js 16 (App Router).

```bash
# Dans ton projet Next.js
npm install moncash-payment
```

Fichiers à créer:
- `app/api/payment/create/route.ts` - Créer un paiement
- `app/api/payment/webhook/route.ts` - Webhook
- `app/actions/payment.ts` - Server Action

---

## 3. Vanilla JavaScript (03-vanilla-js-example.js)

Exemple simple en Node.js pur (CommonJS).

```bash
node examples/03-vanilla-js-example.js
```

---

## 4. HTML + Backend (04-html-simple.html + backend-simple.ts)

**Le plus simple pour démarrer!**

### A. Démarrer le serveur

```bash
# 1. Installe les dépendances
npm install express cors body-parser moncash-payment

# 2. Configure les variables
export MONCASH_CLIENT_ID=ton_id
export MONCASH_SECRET=ton_secret

# 3. Lance le serveur
ts-node examples/backend-simple.ts
```

### B. Ouvre le formulaire

```
http://localhost:3000/examples/04-html-simple.html
```

### C. Utilise le formulaire

1. Remple le montant
2. Clique "Créer Paiement"
3. Tu reçois un lien MonCash
4. Clique pour payer

---

## Configuration

Crée un fichier `.env.local`:

```env
MONCASH_CLIENT_ID=ton_client_id
MONCASH_SECRET=ton_client_secret
MONCASH_MODE=sandbox
BASE_URL=http://localhost:3000
```

---

## Webhooks

MonCash envoie les paiements à: `/api/payment/webhook`

Pour tester localement avec `ngrok`:

```bash
ngrok http 3000
```

Puis configure dans l'admin MonCash:
```
https://xxxxx.ngrok.io/api/payment/webhook
```

---

## Besoin d'aide?

Consulte le `README.md` principal.
