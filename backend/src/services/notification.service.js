import { EventEmitter } from "node:events";
import { redisClient } from "../config/redis.js";
import { Notification } from "../models/notification.model.js";

const notificationEvents = new EventEmitter();
notificationEvents.setMaxListeners(0);
const notificationChannel = "grow-wing:admin-notifications";
let subscriber = null;
let brokerReady = false;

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
  brokerReady = true;
  return true;
};

export const stopNotificationBroker = async () => {
  brokerReady = false;
  if (!subscriber?.isOpen) return;
  await subscriber.unsubscribe(notificationChannel);
  await subscriber.quit();
  subscriber = null;
};

export const createAdminNotification = async (payload) => {
  try {
    const notification = await Notification.create(payload);
    const safe = notification.toObject();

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
