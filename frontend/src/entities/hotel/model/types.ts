export interface Hotel {
  id: number;
  name: string;
  address: string | null;
  city: string | null;
  country: string | null;
  description: string | null;
  rating: number | null;
  starRating: number | null;
  amenities: string | null;
  photos: string | null;
  isActive: boolean | null;
  createdAt: string | null;
  updatedAt: string | null;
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
