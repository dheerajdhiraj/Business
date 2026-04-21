/**
 * Utility to trigger Google Cloud Functions for event-driven processing.
 */
export async function triggerCloudFunction(functionUrl: string, payload: any) {
  if (!functionUrl) {
    console.warn('Cloud Function URL not provided, skipping trigger.');
    return;
  }

  try {
    const response = await fetch(functionUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // Optional: Add authorization if functions are protected
        // 'Authorization': `Bearer ${process.env.GCF_IDENTITY_TOKEN}`
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      console.error(`GCF trigger failed: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error triggering Cloud Function:', error);
    throw error;
  }
}

/**
 * Standard Events for My Business-Nepal
 */
export const CloudEvents = {
  ORDER_CREATED: 'order_created',
  ORDER_COMPLETED: 'order_completed',
  INVENTORY_LOW: 'inventory_low',
  WALLET_TOPUP: 'wallet_topup',
};
