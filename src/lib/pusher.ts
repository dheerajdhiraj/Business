import Pusher from 'pusher';

export const pusher = new Pusher({
  appId: process.env.PUSHER_APP_ID!,
  key: process.env.PUSHER_KEY!,
  secret: process.env.PUSHER_SECRET!,
  cluster: process.env.PUSHER_CLUSTER!,
  useTLS: true,
});

/**
 * Utility to trigger a notification event on a user-specific private channel.
 */
export async function triggerNotification(userId: string, data: any) {
  try {
    await pusher.trigger(`user-${userId}`, 'notification', data);
  } catch (error) {
    console.error('Pusher trigger error:', error);
  }
}

export default pusher;
