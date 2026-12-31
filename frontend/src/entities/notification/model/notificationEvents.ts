export const NOTIFICATIONS_CHANGED_EVENT = "liberasen:notifications-changed";

export const notifyNotificationsChanged = (): void => {
  window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED_EVENT));
};
