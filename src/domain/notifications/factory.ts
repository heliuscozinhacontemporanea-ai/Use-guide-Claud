import { FcmPushTokenAdapter } from './adapters/fcmPushTokenAdapter';
import { FirestoreNotificationAdapter } from './adapters/firestoreNotificationAdapter';
import { NavigatorAppBadgeAdapter } from './adapters/navigatorAppBadgeAdapter';
import type { AppBadgePort } from './ports/appBadgePort';
import type { NotificationPort } from './ports/notificationPort';

export const notificationAdapter: NotificationPort = new FirestoreNotificationAdapter();
export const pushTokenAdapter = new FcmPushTokenAdapter();
export const appBadge: AppBadgePort = new NavigatorAppBadgeAdapter();
