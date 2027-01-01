import { FcmPushSenderAdapter } from './adapters/fcmPushSenderAdapter';
import { FirebaseAdminNotificationAdapter } from './adapters/firebaseAdminNotificationAdapter';
import { FirestoreEmailOutboxAdapter } from './adapters/firestoreEmailOutboxAdapter';
import { FirestoreNotificationCampaignAdapter } from './adapters/firestoreNotificationCampaignAdapter';
import { FirestoreNotificationOutboxAdapter } from './adapters/firestoreNotificationOutboxAdapter';
import { FirestorePushDeviceAdapter } from './adapters/firestorePushDeviceAdapter';
import { LocalFileEmailSenderAdapter } from './adapters/localFileEmailSenderAdapter';
import { ResendEmailSenderAdapter } from './adapters/resendEmailSenderAdapter';
import type { EmailSenderPort } from './ports/emailPorts';
import { EmailDispatchService } from './services/emailDispatchService';
import { NotificationService } from './services/notificationService';
import { PushDispatchService } from './services/pushDispatchService';

const notificationRepository = new FirebaseAdminNotificationAdapter();
export const notificationOutbox = new FirestoreNotificationOutboxAdapter();
export const pushDevices = new FirestorePushDeviceAdapter();

export const notificationService = new NotificationService(notificationRepository);
export const pushDispatchService = new PushDispatchService(
  notificationOutbox,
  pushDevices,
  new FcmPushSenderAdapter(),
  notificationRepository
);
export const notificationCampaigns = new FirestoreNotificationCampaignAdapter();

const localEmails = new LocalFileEmailSenderAdapter();
const resendEmails = new ResendEmailSenderAdapter();
const currentEmailSender = (): EmailSenderPort =>
  localEmails.isConfigured() ? localEmails : resendEmails;

export const emailOutbox = new FirestoreEmailOutboxAdapter();
export const emailSender: EmailSenderPort = {
  isConfigured: () => currentEmailSender().isConfigured(),
  send: (message) => currentEmailSender().send(message),
};
export const emailDispatchService = new EmailDispatchService(emailOutbox, emailSender);
