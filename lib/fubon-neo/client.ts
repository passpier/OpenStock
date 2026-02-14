'use server';

import { FubonSDK } from 'fubon-neo';

let cachedSDK: FubonSDK | null = null;

/**
 * Get and cache Fubon Neo SDK instance
 * Initializes SDK with API key + certificate authentication on first call
 * Follows the singleton pattern from database/mongoose.ts
 */
export async function getFubonSDK(): Promise<FubonSDK> {
  if (cachedSDK) return cachedSDK;

  const id = process.env.FUBON_NEO_ID;
  const apiKey = process.env.FUBON_NEO_API_KEY;
  const certPath = process.env.FUBON_NEO_CERT_PATH;
  const certPassword = process.env.FUBON_NEO_CERT_PASSWORD;

  if (!id || !apiKey || !certPath || !certPassword) {
    throw new Error(
      'Fubon Neo SDK credentials not configured. Required env vars: ' +
      'FUBON_NEO_ID, FUBON_NEO_API_KEY, FUBON_NEO_CERT_PATH, FUBON_NEO_CERT_PASSWORD'
    );
  }

  const sdk = new FubonSDK();

  // Authenticate with API key + certificate
  const loginResult = sdk.apikeyLogin(id, apiKey, certPath, certPassword);

  if (!loginResult?.data?.length) {
    throw new Error(
      'Fubon Neo SDK login failed: No accounts returned from apikeyLogin'
    );
  }

  console.log(`Fubon Neo SDK initialized (API key) with ${loginResult.data.length} account(s)`);

  cachedSDK = sdk;
  return sdk;
}

/**
 * Get market data REST client for stock operations
 * Encapsulates SDK initialization and provides clean API for market data queries
 */
export async function getMarketDataClient() {
  const sdk = await getFubonSDK();
  return sdk.marketdata.restClient.stock;
}

/**
 * Utility to reset cached SDK (useful for testing or re-authentication)
 */
export async function resetFubonSDK() {
  cachedSDK = null;
}
