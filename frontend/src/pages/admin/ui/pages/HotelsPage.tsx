import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { hotelApi } from "../../../../entities/hotel/api/hotelApi";
import { userApiClient } from "../../../../entities/user/api/userApi";
import type { Hotel, HotelPayload, HotelStatus, Room } from "../../../../entities/hotel/model/types";
import type { AdminUser } from "../../../../entities/user/model/types";
import type { Page } from "../../../../shared/api/types";
import { parseStringArray } from "../../../../shared/lib/json";
import { formatPrice } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { Button } from "../../../../shared/ui/Button";
import { Modal } from "../../../../shared/ui/Modal";
import { Badge } from "../../../../shared/ui/Badge";
import { Input, Select, Textarea } from "../../../../shared/ui/Input";
import { Spinner } from "../../../../shared/ui/Spinner";
import {
  ActiveBadge,
  AdminError,
  AdminPageHeader,
  AdminTable,
  AdminToolbar,
  type Column,
} from "../components/AdminUI";

const PAGE_SIZE = 10;
const STATUS_OPTIONS: HotelStatus[] = ["DRAFT", "PENDING", "PUBLISHED", "REJECTED"];

const statusTone = (status: HotelStatus | null) =>
  status === "PUBLISHED" ? "green" : status === "PENDING" ? "amber" : status === "REJECTED" ? "red" : "gray";

const emptyHotelForm: HotelPayload = {
  name: "",
  address: "",
  city: "",
  country: "",
  description: "",
  starRating: 3,
  amenities: "[]",
  photos: "[]",
  contactPhone: "",
  contactEmail: "",
  website: "",
  managerId: null,
  status: "DRAFT",
  isActive: false,
};

export const AdminHotelsPage = () => {
  const [page, setPage] = useState<Page<Hotel> | null>(null);
  const [pageNum, setPageNum] = useState(0);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const [managers, setManagers] = useState<AdminUser[]>([]);

  const [hotelModal, setHotelModal] = useState<{ open: boolean; hotel: Hotel | null }>({ open: false, hotel: null });
  const [hotelForm, setHotelForm] = useState<HotelPayload>(emptyHotelForm);
  const [amenitiesText, setAmenitiesText] = useState("");
  const [photosText, setPhotosText] = useState("");
  const [hotelBusy, setHotelBusy] = useState(false);
  const [hotelError, setHotelError] = useState<string | null>(null);

  const [roomsHotel, setRoomsHotel] = useState<Hotel | null>(null);
  const [rooms, setRooms] = useState<Room[] | null>(null);

  const load = useCallback(async () => {
    try {
      const q = searchParams.get("q") ?? "";
      if (q) {
        const all = await hotelApi.getAllHotelsAdmin({ page: 0, size: 100 });
        const needle = q.toLowerCase();
        const found = all.content.filter(
          (h) =>
            (h.name ?? "").toLowerCase().includes(needle) ||
            (h.city ?? "").toLowerCase().includes(needle) ||
            (h.country ?? "").toLowerCase().includes(needle),
        );
        setPage({
          content: found,
          totalElements: found.length,
          totalPages: 1,
          number: 0,
          size: found.length,
        });
      } else {
        setPage(await hotelApi.getAllHotelsAdmin({ page: pageNum, size: PAGE_SIZE }));
      }
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [pageNum, searchParams]);

  useEffect(() => {
    const q = searchParams.get("q");
    if (q) setSearch(q);
  }, [searchParams]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    userApiClient.getUsersByRole("MANAGER").then(setManagers).catch(() => setManagers([]));
  }, []);

  const managerName = useCallback(
    (id: number | null) => {
      if (id == null) return "—";
      const m = managers.find((u) => u.id === id);
      return m ? `${m.firstName} ${m.lastName}` : `#${id}`;
    },
    [managers],
  );

  const hotels = useMemo(() => page?.content ?? [], [page]);

  const openHotelModal = (hotel: Hotel | null) => {
    setHotelError(null);
    setHotelForm(
      hotel
        ? {
            name: hotel.name,
            address: hotel.address ?? "",
            city: hotel.city ?? "",
            country: hotel.country ?? "",
            description: hotel.description ?? "",
            starRating: hotel.starRating ?? 3,
            amenities: hotel.amenities ?? "[]",
            photos: hotel.photos ?? "[]",
            contactPhone: hotel.contactPhone ?? "",
            contactEmail: hotel.contactEmail ?? "",
            website: hotel.website ?? "",
            managerId: hotel.managerId,
            status: hotel.status ?? "DRAFT",
            isActive: hotel.isActive ?? false,
          }
        : emptyHotelForm,
    );
    setAmenitiesText(parseStringArray(hotel?.amenities).join(", "));
    setPhotosText(parseStringArray(hotel?.photos).join("\n"));
    setHotelModal({ open: true, hotel });
  };

  const saveHotel = async () => {
    setHotelBusy(true);
    setHotelError(null);
    try {
      const amenities = JSON.stringify(amenitiesText.split(",").map((s) => s.trim()).filter(Boolean));
      const photos = JSON.stringify(photosText.split("\n").map((s) => s.trim()).filter(Boolean));
      const payload: HotelPayload = { ...hotelForm, amenities, photos };
      if (hotelModal.hotel) {
        const { status: _status, ...updatePayload } = payload;
        await hotelApi.updateHotel(hotelModal.hotel.id, updatePayload);
      } else {
        const { isActive: _isActive, ...createPayload } = payload;
        await hotelApi.createHotel(createPayload);
      }
      setHotelModal({ open: false, hotel: null });
      await load();
    } catch (err) {
      setHotelError(errorMessage(err));
    } finally {
      setHotelBusy(false);
    }
  };

  const approveHotel = async (hotel: Hotel) => {
    try {
      await hotelApi.approveHotel(hotel.id);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const rejectHotel = async (hotel: Hotel) => {
    const reviewNotes = window.prompt("Reason for rejection (optional):");
    if (reviewNotes === null) return;
    try {
      await hotelApi.rejectHotel(hotel.id, reviewNotes || undefined);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const loadRooms = useCallback(async (hotel: Hotel) => {
    setRoomsHotel(hotel);
    setRooms(null);
    try {
      setRooms(await hotelApi.getAllHotelRoomsAdmin(hotel.id));
    } catch {
      setRooms([]);
    }
  }, []);

  const columns: Column<Hotel>[] = [
    {
      key: "name",
      header: "Hotel",
      render: (h) => (
        <div>
          <strong>{h.name}</strong>
          <div className="admin-muted">{[h.city, h.country].filter(Boolean).join(", ")}</div>
        </div>
      ),
    },
    { key: "stars", header: "Stars", render: (h) => (h.starRating ? "★".repeat(h.starRating) : "—") },
    { key: "rating", header: "Rating", render: (h) => (h.rating != null ? h.rating.toFixed(1) : "—") },
    { key: "address", header: "Address", render: (h) => h.address ?? "—" },
    { key: "manager", header: "Manager", render: (h) => managerName(h.managerId) },
    {
      key: "status",
      header: "Status",
      render: (h) => <Badge tone={statusTone(h.status)}>{h.status ?? "DRAFT"}</Badge>,
    },
    {
      key: "active",
      header: "Public",
      render: (h) => <ActiveBadge active={h.isActive ?? false} />,
    },
    {
      key: "actions",
      header: "",
      className: "admin-table__actions",
      render: (h) => (
        <div className="admin-table__actions">
          <Button size="sm" variant="secondary" onClick={() => openHotelModal(h)}>Edit</Button>
          <Button size="sm" variant="secondary" onClick={() => void loadRooms(h)}>Rooms</Button>
          {h.status === "PENDING" && (
            <>
              <Button size="sm" onClick={() => void approveHotel(h)}>Approve</Button>
              <Button size="sm" variant="danger" onClick={() => void rejectHotel(h)}>Reject</Button>
            </>
          )}
        </div>
      ),
    },
  ];

  const roomColumns: Column<Room>[] = [
    { key: "number", header: "Room", render: (r) => <strong>{r.roomNumber}</strong> },
    { key: "type", header: "Type", render: (r) => r.roomType ?? "—" },
    { key: "price", header: "Price / night", render: (r) => formatPrice(r.pricePerNight, r.currency ?? "USD") },
    { key: "occ", header: "Max occupancy", render: (r) => r.maxOccupancy ?? "—" },
    {
      key: "avail",
      header: "Availability",
      render: (r) => <Badge tone={r.isAvailable ? "green" : "red"}>{r.isAvailable ? "Available" : "Unavailable"}</Badge>,
    },
    {
      key: "hold",
      header: "Hold",
      render: (r) => (r.onHold ? <Badge tone="amber">On hold</Badge> : <span className="admin-muted">—</span>),
    },
  ];

  const totalPages = page?.totalPages ?? 0;

  return (
    <>
      <AdminPageHeader
        title="Hotel Management"
        description="Create draft hotels, assign managers, review submissions and inspect rooms."
        actions={<Button onClick={() => openHotelModal(null)}>+ Add hotel</Button>}
      />

      {error && <AdminError message={error} onRetry={() => void load()} />}
      {!error && page === null && <Spinner label="Loading hotels…" />}

      {page !== null && (
        <>
          <AdminToolbar search={search} onSearch={(v) => { setSearch(v); setPageNum(0); }} searchPlaceholder="Filter hotels by name on this page…" />
          <AdminTable
            columns={columns}
            rows={hotels.filter(
              (h) =>
                !search ||
                (h.name ?? "").toLowerCase().includes(search.toLowerCase()) ||
                (h.city ?? "").toLowerCase().includes(search.toLowerCase()) ||
                managerName(h.managerId).toLowerCase().includes(search.toLowerCase()),
            )}
            rowKey={(h) => h.id}
            emptyTitle="No hotels found"
          />
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 16 }}>
            <Button variant="secondary" size="sm" disabled={pageNum === 0} onClick={() => setPageNum((p) => Math.max(0, p - 1))}>
              ← Prev
            </Button>
            <span className="admin-muted">
              Page {pageNum + 1} of {Math.max(totalPages, 1)} · {page.totalElements} hotels
            </span>
            <Button variant="secondary" size="sm" disabled={pageNum + 1 >= totalPages} onClick={() => setPageNum((p) => p + 1)}>
              Next →
            </Button>
          </div>
        </>
      )}

      <Modal
        open={hotelModal.open}
        onClose={() => setHotelModal({ open: false, hotel: null })}
        title={hotelModal.hotel ? `Edit ${hotelModal.hotel.name}` : "Add hotel"}
        wide
      >
        <div className="admin-form-grid">
          <Input label="Hotel name *" value={hotelForm.name} onChange={(e) => setHotelForm({ ...hotelForm, name: e.target.value })} />
          <Input label="Address *" value={hotelForm.address} onChange={(e) => setHotelForm({ ...hotelForm, address: e.target.value })} />
          <Input label="City *" value={hotelForm.city} onChange={(e) => setHotelForm({ ...hotelForm, city: e.target.value })} />
          <Input label="Country *" value={hotelForm.country} onChange={(e) => setHotelForm({ ...hotelForm, country: e.target.value })} />
          <Input label="Star rating" type="number" min={1} max={5} value={hotelForm.starRating ?? ""} onChange={(e) => setHotelForm({ ...hotelForm, starRating: Number(e.target.value) })} />
          <Input label="Contact phone" value={hotelForm.contactPhone ?? ""} onChange={(e) => setHotelForm({ ...hotelForm, contactPhone: e.target.value })} />
          <Input label="Contact email" type="email" value={hotelForm.contactEmail ?? ""} onChange={(e) => setHotelForm({ ...hotelForm, contactEmail: e.target.value })} />
          <Input label="Website" value={hotelForm.website ?? ""} onChange={(e) => setHotelForm({ ...hotelForm, website: e.target.value })} />
          <Select
            label="Assigned manager"
            value={hotelForm.managerId == null ? "" : String(hotelForm.managerId)}
            onChange={(e) => setHotelForm({ ...hotelForm, managerId: e.target.value ? Number(e.target.value) : null })}
            options={[{ value: "", label: "Unassigned" }, ...managers.map((m) => ({ value: String(m.id), label: `${m.firstName} ${m.lastName} (${m.email})` }))]}
          />
          {!hotelModal.hotel && (
            <Select
              label="Initial status"
              value={hotelForm.status ?? "DRAFT"}
              onChange={(e) => setHotelForm({ ...hotelForm, status: e.target.value as HotelStatus })}
              options={STATUS_OPTIONS.map((s) => ({ value: s, label: s }))}
            />
          )}
          {hotelModal.hotel && (
            <Select
              label="Public visibility"
              value={hotelForm.isActive ? "true" : "false"}
              onChange={(e) => setHotelForm({ ...hotelForm, isActive: e.target.value === "true" })}
              options={[{ value: "false", label: "Hidden" }, { value: "true", label: "Published / visible" }]}
            />
          )}
          <Textarea label="Description" rows={4} value={hotelForm.description ?? ""} onChange={(e) => setHotelForm({ ...hotelForm, description: e.target.value })} />
          <Textarea label="Amenities (comma separated)" rows={2} value={amenitiesText} onChange={(e) => setAmenitiesText(e.target.value)} />
          <Textarea label="Photo URLs (one per line)" rows={3} value={photosText} onChange={(e) => setPhotosText(e.target.value)} />
        </div>
        {hotelModal.hotel?.reviewNotes && <p className="admin-muted">Review notes: {hotelModal.hotel.reviewNotes}</p>}
        {hotelError && <p className="admin-error-text">{hotelError}</p>}
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
          <Button variant="ghost" onClick={() => setHotelModal({ open: false, hotel: null })}>Cancel</Button>
          <Button
            loading={hotelBusy}
            disabled={!hotelForm.name.trim() || !hotelForm.address.trim() || !hotelForm.city.trim() || !hotelForm.country.trim()}
            onClick={() => void saveHotel()}
          >
            {hotelModal.hotel ? "Save changes" : "Create hotel"}
          </Button>
        </div>
      </Modal>

      <Modal
        open={roomsHotel !== null}
        onClose={() => setRoomsHotel(null)}
        title={roomsHotel ? `Rooms — ${roomsHotel.name}` : "Rooms"}
        wide
      >
        {rooms === null ? (
          <Spinner label="Loading rooms…" />
        ) : (
          <AdminTable columns={roomColumns} rows={rooms} rowKey={(r) => r.id} emptyTitle="No rooms" emptyDescription="This hotel has no rooms yet." />
        )}
      </Modal>
    </>
  );
};
