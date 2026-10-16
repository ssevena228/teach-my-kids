import { EventEmitter } from "node:events";
import { redisClient } from "../config/redis.js";
import { cleanupExpiredNotifications, createNotification } from "../models/notification.model.js";
import { cleanupExpiredPortalNotifications, createPortalNotificationForProfile } from "../models/portal-notification.model.js";

const notificationEvents = new EventEmitter();
notificationEvents.setMaxListeners(0);
const notificationChannel = "grow-wing:admin-notifications";
const portalNotificationEvents = new EventEmitter();
portalNotificationEvents.setMaxListeners(0);
const portalNotificationChannel = "grow-wing:portal-notifications";
let subscriber = null;
let brokerReady = false;
let cleanupTimer = null;

const emitNotification = (notification) => {
  notificationEvents.emit("notification", notification);
};

export const startNotificationBroker = async () => {
  if (!redisClient?.isReady || brokerReady) return false;

  subscriber = redisClient.duplicate();
  subscriber.on("error", (error) => {
    console.error(`Notification subscriber error: ${error.message}`);
  });
  await subscriber.connect();
  await subscriber.subscribe(notificationChannel, (message) => {
    try {
      emitNotification(JSON.parse(message));
    } catch {
      console.error("Ignored malformed notification broker message.");
    }
  });
  await subscriber.subscribe(portalNotificationChannel, (message) => {
    try { portalNotificationEvents.emit("notification", JSON.parse(message)); }
    catch { console.error("Ignored malformed portal notification broker message."); }
  });
  brokerReady = true;
  return true;
};

export const startNotificationMaintenance = async () => {
  await Promise.all([cleanupExpiredNotifications(), cleanupExpiredPortalNotifications()]);
  cleanupTimer ||= setInterval(() => {
    cleanupExpiredNotifications().catch((error) => console.error(`Notification cleanup failed: ${error.message}`));
    cleanupExpiredPortalNotifications().catch((error) => console.error(`Portal notification cleanup failed: ${error.message}`));
  }, 24 * 60 * 60 * 1000);
  cleanupTimer.unref();
};

export const stopNotificationBroker = async () => {
  if (cleanupTimer) clearInterval(cleanupTimer);
  cleanupTimer = null;
  brokerReady = false;
  if (!subscriber?.isOpen) return;
  await subscriber.unsubscribe(notificationChannel);
  await subscriber.unsubscribe(portalNotificationChannel);
  await subscriber.quit();
  subscriber = null;
};

export const createAdminNotification = async (payload) => {
  try {
    const safe = await createNotification(payload);

    if (redisClient?.isReady && brokerReady) {
      try {
        await redisClient.publish(notificationChannel, JSON.stringify(safe));
      } catch (error) {
        console.error(`Unable to publish notification: ${error.message}`);
        emitNotification(safe);
      }
    } else {
      emitNotification(safe);
    }

    return safe;
  } catch (error) {
    console.error(`Unable to create admin notification: ${error.message}`);
    return null;
  }
};

export const subscribeToAdminNotifications = (listener) => {
  notificationEvents.on("notification", listener);
  return () => notificationEvents.off("notification", listener);
};

export const createPortalNotification = async (role, profileId, payload) => {
  try {
    const notification = await createPortalNotificationForProfile(role, profileId, payload);
    if (!notification) return null;
    if (redisClient?.isReady && brokerReady) {
      try { await redisClient.publish(portalNotificationChannel, JSON.stringify(notification)); }
      catch { portalNotificationEvents.emit("notification", notification); }
    } else portalNotificationEvents.emit("notification", notification);
    return notification;
  } catch (error) {
    console.error(`Unable to create portal notification: ${error.message}`);
    return null;
  }
};

export const subscribeToPortalNotifications = (accountId, listener) => {
  const filteredListener = (notification) => {
    if (notification.recipientAccountId === accountId) listener(notification);
  };
  portalNotificationEvents.on("notification", filteredListener);
  return () => portalNotificationEvents.off("notification", filteredListener);
};
