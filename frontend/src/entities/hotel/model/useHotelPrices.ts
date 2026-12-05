import { useCallback, useEffect, useState } from "react";
import { hotelApi } from "../api/hotelApi";
import type { Hotel, Room } from "./types";

export interface HotelPrice {
  minPrice: number | null;
  currency: string | null;
}

export const useHotelPrices = (hotels: Hotel[]): Record<number, HotelPrice> => {
  const [prices, setPrices] = useState<Record<number, HotelPrice>>({});
  const key = hotels.map((h) => h.id).join(",");

  const fetchPrices = useCallback(async () => {
    const entries = await Promise.all(
      hotels.map(async (hotel) => {
        try {
          const rooms = await hotelApi.getHotelRooms(hotel.id);
          const available = rooms.filter((r: Room) => r.isAvailable !== false);
          const cheapest = available.reduce<Room | null>((min, r) => {
            const p = r.pricePerNight != null ? Number(r.pricePerNight) : Infinity;
            const minP = min?.pricePerNight != null ? Number(min.pricePerNight) : Infinity;
            return p < minP ? r : min;
          }, null);
          return [
            hotel.id,
            {
              minPrice: cheapest?.pricePerNight != null ? Number(cheapest.pricePerNight) : null,
              currency: cheapest?.currency ?? null,
            },
          ] as const;
        } catch {
          return [hotel.id, { minPrice: null, currency: null }] as const;
        }
      }),
    );
    setPrices(Object.fromEntries(entries));
  }, [key]);

  useEffect(() => {
    if (hotels.length > 0) void fetchPrices();
  }, [fetchPrices, hotels.length]);

  return prices;
};
