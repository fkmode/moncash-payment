/**
 * Client principal pour MonCash Payment
 */

import {
  MonCashConfig,
  CreatePaymentRequest,
  PaymentResponse,
  RetrieveTransactionRequest,
  TransactionData,
  MonCashException,
} from './types';

export class MonCashClient {
  private config: Required<MonCashConfig>;
  private baseUrl: string;
  private token: string | null = null;
  private tokenExpiresAt: number = 0;

  constructor(config: MonCashConfig) {
    if (!config.clientId || !config.clientSecret) {
      throw new MonCashException('CONFIG_ERROR', 'clientId et clientSecret sont requis');
    }

    this.config = {
      mode: config.mode || 'sandbox',
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      webhookUrl: config.webhookUrl || '',
      timeout: config.timeout || 10000,
    };

    this.baseUrl =
      this.config.mode === 'sandbox'
        ? 'https://sandbox.moncashbutton.digicelgroup.com'
        : 'https://moncashbutton.digicelgroup.com';
  }

  /**
   * 🔐 Générer un token d'authentification
   */
  private async generateToken(): Promise<string> {
    // Vérifier si on a un token valide en cache
    if (this.token && this.tokenExpiresAt > Date.now()) {
      return this.token;
    }

    try {
      const credentials = Buffer.from(
        `${this.config.clientId}:${this.config.clientSecret}`
      ).toString('base64');

      const response = await fetch(`${this.baseUrl}/Api/oauth/token`, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${credentials}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: 'grant_type=client_credentials&scope=read,write',
        signal: AbortSignal.timeout(this.config.timeout),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new MonCashException(
          'TOKEN_ERROR',
          `Erreur génération token: ${response.status}`,
          response.status,
          { error }
        );
      }

      const data = (await response.json()) as any;
      this.token = data.access_token;
      this.tokenExpiresAt = Date.now() + (data.expires_in || 3600) * 1000;

      return this.token;
    } catch (error: any) {
      if (error instanceof MonCashException) throw error;
      throw new MonCashException('TOKEN_ERROR', error.message);
    }
  }

  /**
   * 💳 Créer un paiement
   *
   * @example
   * ```typescript
   * const client = new MonCashClient({
   *   clientId: 'your-id',
   *   clientSecret: 'your-secret',
   * });
   *
   * const payment = await client.createPayment({
   *   amount: 1530,
   *   description: 'Achat de produits',
   *   returnUrl: 'https://yoursite.com/payment/success',
   *   orderId: 'ORDER-123456',
   * });
   *
   * // Rediriger l'utilisateur vers payment.redirectUrl
   * ```
   */
  async createPayment(request: CreatePaymentRequest): Promise<PaymentResponse> {
    if (!request.amount || request.amount <= 0) {
      throw new MonCashException('INVALID_AMOUNT', 'Le montant doit être > 0');
    }

    if (!request.description) {
      throw new MonCashException('INVALID_DESCRIPTION', 'La description est requise');
    }

    if (!request.returnUrl) {
      throw new MonCashException('INVALID_RETURN_URL', 'L\'URL de retour est requise');
    }

    try {
      const token = await this.generateToken();

      const payload = {
        amount: request.amount,
        currency: request.currency || 'HTG',
        description: request.description,
        reference: request.orderId || `ORDER-${Date.now()}`,
        return_url: request.returnUrl,
        cancel_url: request.cancelUrl || request.returnUrl,
        ...(request.customerPhone && { customer_phone: request.customerPhone }),
        ...(request.customerEmail && { customer_email: request.customerEmail }),
      };

      const response = await fetch(`${this.baseUrl}/Api/v1/CreatePayment`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(this.config.timeout),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new MonCashException(
          'CREATE_PAYMENT_ERROR',
          `Erreur création paiement: ${response.status}`,
          response.status,
          { error }
        );
      }

      const data = (await response.json()) as any;

      return {
        paymentToken: data.payment_token,
        redirectUrl: `${this.baseUrl}/?payment_token=${data.payment_token}`,
        expiresIn: data.expires_in || 600,
        expiresAt: Math.floor((Date.now() + (data.expires_in || 600) * 1000) / 1000),
      };
    } catch (error: any) {
      if (error instanceof MonCashException) throw error;
      throw new MonCashException('CREATE_PAYMENT_ERROR', error.message);
    }
  }

  /**
   * 🔍 Récupérer les détails d'une transaction
   *
   * @example
   * ```typescript
   * const transaction = await client.retrieveTransaction({
   *   transactionId: '2038525109',
   * });
   *
   * if (transaction.status === 'successful') {
   *   console.log('Paiement confirmé:', transaction.amount);
   * }
   * ```
   */
  async retrieveTransaction(request: RetrieveTransactionRequest): Promise<TransactionData> {
    if (!request.transactionId) {
      throw new MonCashException('INVALID_TRANSACTION_ID', 'ID transaction requis');
    }

    try {
      const token = await this.generateToken();

      const response = await fetch(`${this.baseUrl}/Api/v1/RetrieveTransactionPayment`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ transactionId: request.transactionId }),
        signal: AbortSignal.timeout(this.config.timeout),
      });

      if (!response.ok) {
        // Les transactions expirées retournent 500
        if (response.status === 500) {
          throw new MonCashException(
            'TRANSACTION_EXPIRED',
            'Transaction expirée (plus disponible)',
            response.status
          );
        }

        const error = await response.text();
        throw new MonCashException(
          'RETRIEVE_ERROR',
          `Erreur récupération transaction: ${response.status}`,
          response.status,
          { error }
        );
      }

      const data = (await response.json()) as any;

      return {
        status: data.status?.toLowerCase() || 'pending',
        transactionId: data.transactionId,
        amount: data.amount,
        payerPhone: data.payer || data.phoneNumber,
        orderId: data.reference,
        createdAt: new Date(data.date_created).getTime(),
        rawData: data,
      };
    } catch (error: any) {
      if (error instanceof MonCashException) throw error;
      throw new MonCashException('RETRIEVE_ERROR', error.message);
    }
  }

  /**
   * ✅ Valider une transaction (utile pour les webhooks)
   *
   * @example
   * ```typescript
   * // Dans ton webhook handler
   * const isValid = await client.validateTransaction({
   *   transactionId: '2038525109',
   * });
   *
   * if (isValid) {
   *   // Mettre à jour le statut de la commande
   * }
   * ```
   */
  async validateTransaction(request: RetrieveTransactionRequest): Promise<boolean> {
    try {
      const transaction = await this.retrieveTransaction(request);
      return transaction.status === 'successful';
    } catch {
      return false;
    }
  }

  /**
   * Obtenir l'URL de base (pour les tests ou configurations)
   */
  getBaseUrl(): string {
    return this.baseUrl;
  }

  /**
   * Obtenir le mode actuel
   */
  getMode(): 'sandbox' | 'production' {
    return this.config.mode;
  }
}

export default MonCashClient;
