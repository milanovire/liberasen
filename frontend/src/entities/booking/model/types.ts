export type BookingType = "HOTEL" | "FLIGHT" | "TAXI";
export type BookingStatus = "RESERVED" | "PAID" | "CONFIRMED" | "CANCELLED" | "COMPLETED";

export interface Booking {
  id: number;
  userId: number;
  bookingType: BookingType;
  status: BookingStatus;
  bookingDate: string | null;
  holdExpiresAt: string | null;
  checkInDate: string | null;
  checkOutDate: string | null;
  departureDate: string | null;
  arrivalDate: string | null;
  originCity: string | null;
  destinationCity: string | null;
  hotelId?: number | null;
  hotelName: string | null;
  roomType: string | null;
  roomNumber: string | null;
  roomId?: number | null;
  travelerFirstName?: string | null;
  travelerLastName?: string | null;
  travelerEmail?: string | null;
  travelerPhone?: string | null;
  flightNumber: string | null;
  airline: string | null;
  taxiPickupAddress: string | null;
  taxiDestinationAddress: string | null;
  price: number | string | null;
  currency: string | null;
  passengerCount: number | null;
  specialRequests: string | null;
  travelAgentId: number | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface CreateBookingPayload {
  bookingType: BookingType;
  hotelId?: number;
  hotelName?: string;
  roomType?: string;
  roomNumber?: string;
  roomId?: number;
  travelerFirstName?: string;
  travelerLastName?: string;
  travelerEmail?: string;
  travelerPhone?: string;
  checkInDate?: string;
  checkOutDate?: string;
  flightNumber?: string;
  airline?: string;
  originCity?: string;
  destinationCity?: string;
  departureDate?: string;
  arrivalDate?: string;
  taxiPickupAddress?: string;
  taxiDestinationAddress?: string;
  price: number;
  currency?: string;
  passengerCount?: number;
  specialRequests?: string;
}

export interface CreateBookingForClientPayload {
  hotelId: number;
  roomId: number;
  checkInDate: string;
  checkOutDate: string;
  numberOfGuests?: number;
  specialRequests?: string;
  clientUserId: number;
  travelerFirstName: string;
  travelerLastName: string;
  travelerEmail: string;
  travelerPhone?: string;
}
