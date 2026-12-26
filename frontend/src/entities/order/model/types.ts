export type PaymentStatus =
  | "PENDING"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED"
  | "REFUNDED"
  | "CANCELLED";

export interface Order {
  id: number;
  bookingId: number | null;
  userId: number;
  travelAgentId?: number | null;
  amount: number | string | null;
  currency: string | null;
  paymentStatus: PaymentStatus;
  paymentMethod: string | null;
  transactionId: string | null;
  paymentReference: string | null;
  paymentDate: string | null;
  failureReason: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface OrderAdminStats {
  pending: number;
  processing: number;
  completed: number;
  failed: number;
  refunded: number;
  total: number;
}

export interface PayBookingPayload {
  bookingId: number;
  paymentMethod?: string;
}

export interface PaymentResponse {
  orderId: number;
  transactionId: string | null;
  paymentStatus: PaymentStatus;
  paymentReference: string | null;
  paymentDate: string | null;
  failureReason: string | null;
  message: string | null;
  success: boolean;
}
