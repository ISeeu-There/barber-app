import { createRequire } from 'module';
import type webpushTypes from 'web-push';
import { env } from '../../core/config/env.ts';
import { NotificationChannel } from '../../modules/notifications/notification.model.ts';
import { PushSubscriptionRecord } from '../../modules/users/user.model.ts';

const require = createRequire(import.meta.url);
const webpush = require('web-push') as typeof webpushTypes;

export interface NotificationDeliveryPayload {
  recipientId: string;
  appointmentId: string;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  pushSubscriptions?: PushSubscriptionRecord[];
}

export interface NotificationDeliveryResult {
  delivered: boolean;
  channel: NotificationChannel;
  error?: string;
}

export interface NotificationProvider {
  readonly channel: NotificationChannel;
  send(payload: NotificationDeliveryPayload): Promise<NotificationDeliveryResult>;
}

export class InAppNotificationAdapter implements NotificationProvider {
  readonly channel: NotificationChannel = 'in_app';

  async send(_payload: NotificationDeliveryPayload): Promise<NotificationDeliveryResult> {
    // In-app record is stored in MongoDB Notifications collection and pushed via SSE Outbox
    return { delivered: true, channel: this.channel };
  }
}

export class WebPushNotificationAdapter implements NotificationProvider {
  readonly channel: NotificationChannel = 'web_push';
  private vapidConfigured = false;

  constructor() {
    if (env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY) {
      try {
        webpush.setVapidDetails(
          env.VAPID_SUBJECT,
          env.VAPID_PUBLIC_KEY,
          env.VAPID_PRIVATE_KEY
        );
        this.vapidConfigured = true;
      } catch {
        this.vapidConfigured = false;
      }
    }
  }

  async send(payload: NotificationDeliveryPayload): Promise<NotificationDeliveryResult> {
    if (!this.vapidConfigured) {
      return {
        delivered: false,
        channel: this.channel,
        error: 'VAPID keys not configured',
      };
    }

    const subs = payload.pushSubscriptions || [];
    if (subs.length === 0) {
      return {
        delivered: false,
        channel: this.channel,
        error: 'No Web Push subscriptions registered for user',
      };
    }

    let anySent = false;
    let lastError: string | undefined;

    for (const sub of subs) {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: sub.keys,
          },
          JSON.stringify({
            title: payload.title,
            body: payload.message,
            data: payload.data || {},
          })
        );
        anySent = true;
      } catch (err) {
        lastError = err instanceof Error ? err.message : 'WebPush send failed';
      }
    }

    return {
      delivered: anySent,
      channel: this.channel,
      ...(anySent ? {} : { error: lastError }),
    };
  }
}

export class FcmNotificationAdapter implements NotificationProvider {
  readonly channel: NotificationChannel = 'fcm';

  async send(_payload: NotificationDeliveryPayload): Promise<NotificationDeliveryResult> {
    // TODO: Wire Firebase Admin SDK / FCM HTTP v1 credentials when mobile/FCM push delivery is enabled
    return {
      delivered: false,
      channel: this.channel,
      error: 'FCM server credentials not configured in this environment',
    };
  }
}

export class NotificationProviderFactory {
  private static readonly inApp = new InAppNotificationAdapter();
  private static readonly webPush = new WebPushNotificationAdapter();
  private static readonly fcm = new FcmNotificationAdapter();

  static getProvider(channel: NotificationChannel): NotificationProvider {
    switch (channel) {
      case 'web_push':
        return this.webPush;
      case 'fcm':
        return this.fcm;
      case 'in_app':
      default:
        return this.inApp;
    }
  }
}
