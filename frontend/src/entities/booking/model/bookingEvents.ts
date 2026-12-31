export const BOOKINGS_CHANGED_EVENT = "liberasen:bookings-changed";

export const notifyBookingsChanged = () => {
  window.dispatchEvent(new Event(BOOKINGS_CHANGED_EVENT));
};
