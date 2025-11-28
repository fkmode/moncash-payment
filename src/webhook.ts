/**
 * Gestionnaire de webhooks MonCash
 */

import {
  WebhookPayload,
  TransactionData,
  MonCashException,
} from './types';
import { MonCashClient } from './client';

export interface WebhookHandler {
  /**
   * Callback quand le paiement est réussi
   */
  onSuccess?: (transaction: TransactionData, payload: WebhookPayload) => Promise<void>;

  /**
   * Callback quand le paiement échoue
   */
  onFailure?: (transaction: TransactionData, payload: WebhookPayload) => Promise<void>;

  /**
   * Callback pour toute transaction (avant les handlers spécifiques)
   */
  onTransaction?: (transaction: TransactionData, payload: WebhookPayload) => Promise<void>;

  /**
   * Callback quand une erreur se produit
   */
  onError?: (error: MonCashException, payload: WebhookPayload) => Promise<void>;
}

export class WebhookManager {
  private client: MonCashClient;
  private handlers: WebhookHandler;

  constructor(client: MonCashClient, handlers?: WebhookHandler) {
    this.client = client;
    this.handlers = handlers || {};
  }

  /**
   * 🔗 Traiter un webhook reçu de MonCash
   *
   * @example
   * ```typescript
   * // Dans ton endpoint Express/Next.js
   * const webhookManager = new WebhookManager(client, {
   *   onSuccess: async (transaction) => {
   *     // Mettre à jour la commande en base de données
   *     await updateOrder(transaction.orderId, { status: 'paid' });
   *   },
   *   onFailure: async (transaction) => {
   *     await updateOrder(transaction.orderId, { status: 'failed' });
   *   },
   * });
   *
   * await webhookManager.handle(req.body);
   * ```
   */
  async handle(payload: WebhookPayload): Promise<void> {
    console.log('[Webhook] Reçu:', payload);

    if (!payload.transactionId) {
      const error = new MonCashException(
        'INVALID_WEBHOOK',
        'transactionId manquant dans le webhook'
      );

      if (this.handlers.onError) {
        await this.handlers.onError(error, payload);
      }

      throw error;
    }

    try {
      // Valider la transaction auprès de MonCash
      console.log(`[Webhook] Validation transaction ${payload.transactionId}...`);
      const transaction = await this.client.retrieveTransaction({
        transactionId: payload.transactionId,
      });

      console.log(`[Webhook] Transaction validée: ${transaction.status}`);

      // Callback général
      if (this.handlers.onTransaction) {
        await this.handlers.onTransaction(transaction, payload);
      }

      // Callbacks spécifiques selon le statut
      if (transaction.status === 'successful') {
        if (this.handlers.onSuccess) {
          console.log('[Webhook] Traitement succès...');
          await this.handlers.onSuccess(transaction, payload);
        }
      } else if (transaction.status === 'failed') {
        if (this.handlers.onFailure) {
          console.log('[Webhook] Traitement échec...');
          await this.handlers.onFailure(transaction, payload);
        }
      }

      console.log('[Webhook] ✅ Traité avec succès');
    } catch (error: any) {
      const monCashError = error instanceof MonCashException
        ? error
        : new MonCashException('WEBHOOK_ERROR', error.message);

      if (this.handlers.onError) {
        await this.handlers.onError(monCashError, payload);
      }

      throw monCashError;
    }
  }

  /**
   * Mettre à jour les handlers
   */
  setHandlers(handlers: WebhookHandler): void {
    this.handlers = handlers;
  }

  /**
   * Ajouter un handler sans supprimer les autres
   */
  addHandler(key: keyof WebhookHandler, handler: any): void {
    this.handlers[key] = handler;
  }
}

export default WebhookManager;
