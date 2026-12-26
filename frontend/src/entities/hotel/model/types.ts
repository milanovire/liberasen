export type HotelStatus = "DRAFT" | "PENDING" | "PUBLISHED" | "REJECTED";

export interface Hotel {
  id: number;
  name: string;
  address?: string | null;
  city?: string | null;
  country?: string | null;
  description?: string | null;
  rating?: number | null;
  starRating?: number | null;
  amenities?: string | null;
  photos?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  website?: string | null;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  policies?: string | null;
  status?: HotelStatus | null;
  managerId?: number | null;
  reviewNotes?: string | null;
  isActive?: boolean | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface HotelSearchResult {
  id: string;
  score: number;
  fields: Record<string, string>;
}

export interface Room {
  id: number;
  hotelId: number;
  roomType: string | null;
  roomNumber: string | null;
  pricePerNight: number | string | null;
  currency: string | null;
  maxOccupancy: number | null;
  description: string | null;
  amenities: string | null;
  photos: string | null;
  isAvailable: boolean | null;
  onHold?: boolean | null;
  holdExpiresAt?: string | null;
  heldByUserIds?: number[] | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface Country {
  country: string;
  city: string | null;
  averageRating: number | null;
  hotelCount: number | null;
  image: string | null;
  description: string | null;
}

export interface HotelPayload {
  name: string;
  address?: string;
  city?: string;
  country?: string;
  description?: string;
  rating?: number;
  starRating?: number;
  amenities?: string;
  photos?: string;
  contactPhone?: string;
  contactEmail?: string;
  website?: string;
  checkInTime?: string;
  checkOutTime?: string;
  policies?: string;
  managerId?: number | null;
  status?: HotelStatus;
  isActive?: boolean;
}

export interface HotelPhoto {
  key: string;
  url: string;
}

export interface RoomPayload {
  hotelId?: number;
  roomType: string;
  roomNumber: string;
  pricePerNight: number;
  currency?: string;
  maxOccupancy: number;
  description?: string;
  amenities?: string;
  photos?: string;
  isAvailable?: boolean;
}
