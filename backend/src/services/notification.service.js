import { EventEmitter } from "node:events";
import { Notification } from "../models/notification.model.js";

const notificationEvents = new EventEmitter();
notificationEvents.setMaxListeners(100);

export const createAdminNotification = async (payload) => {
  try {
    const notification = await Notification.create(payload);
    const safe = notification.toObject();
    notificationEvents.emit("notification", safe);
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
