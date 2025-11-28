/**
 * Exemple 2: Utilisation avec Next.js 16 (App Router)
 */

import { MonCashClient, WebhookManager } from 'moncash-payment';
import { NextRequest, NextResponse } from 'next/server';

const moncashClient = new MonCashClient({
  mode: process.env.NODE_ENV === 'production' ? 'production' : 'sandbox',
  clientId: process.env.MONCASH_CLIENT_ID!,
  clientSecret: process.env.MONCASH_SECRET!,
});

// ============================================
// API Route: Créer un paiement
// ============================================
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const payment = await moncashClient.createPayment({
      amount: body.amount,
      description: body.description,
      returnUrl: `${process.env.NEXT_PUBLIC_URL}/payment/success`,
      cancelUrl: `${process.env.NEXT_PUBLIC_URL}/payment/cancel`,
      orderId: body.orderId,
      customerPhone: body.customerPhone,
    });

    return NextResponse.json({
      success: true,
      paymentToken: payment.paymentToken,
      redirectUrl: payment.redirectUrl,
      expiresIn: payment.expiresIn,
    });
  } catch (error: any) {
    console.error('Erreur création paiement:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

// ============================================
// API Route: Recevoir le webhook
// ============================================
export async function POST_WEBHOOK(req: NextRequest) {
  try {
    const body = await req.json();

    const webhookManager = new WebhookManager(moncashClient, {
      onSuccess: async (transaction, payload) => {
        // Mettre à jour la commande en Firestore
        // const db = getFirestore();
        // await db.collection('orders').doc(transaction.orderId).update({
        //   status: 'paid',
        //   transactionId: transaction.transactionId,
        //   paidAt: new Date(),
        // });

        // Envoyer notification Discord
        // await fetch(process.env.DISCORD_WEBHOOK_URL!, {
        //   method: 'POST',
        //   body: JSON.stringify({ message: `Paiement reçu: ${transaction.amount} HTG` }),
        // });
      },

      onFailure: async (transaction, payload) => {
        // Mettre à jour la commande
        // await db.collection('orders').doc(transaction.orderId).update({
        //   status: 'failed',
        // });
      },

      onError: async (error, payload) => {
        console.error('Erreur webhook MonCash:', error);
      },
    });

    await webhookManager.handle(body);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Erreur webhook:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

// ============================================
// Server Action: Vérifier le statut d'un paiement
// ============================================
export async function checkPaymentStatus(transactionId: string) {
  'use server';

  try {
    const transaction = await moncashClient.retrieveTransaction({
      transactionId,
    });

    return {
      success: true,
      status: transaction.status,
      amount: transaction.amount,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
    };
  }
}
