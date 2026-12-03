import type {
  CuratedBox,
  CustomerOrder,
  DeliverySlot,
  DeliveryZone,
  IndividualProduceItem,
} from "./catalogData";
import type { CheckoutFormValues, PlanType } from "./validators";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  code?: string;
  meta?: Record<string, unknown>;
}

export class ApiClientError extends Error {
  public readonly code: string;
  public readonly status: number;

  constructor(message: string, status: number, code: string = "API_ERROR") {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
  }
}

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: "include",
  });

  const payload = (await response.json().catch(() => ({}))) as ApiResponse<T>;

  if (!response.ok || payload.success === false) {
    throw new ApiClientError(
      payload.message || `Request failed with status ${response.status}`,
      response.status,
      payload.code || "HTTP_ERROR"
    );
  }

  return payload;
}

export interface CataloguePayload {
  boxes: CuratedBox[];
  items: IndividualProduceItem[];
}

export interface LogisticsPayload {
  zones: DeliveryZone[];
  slots: DeliverySlot[];
  nextCutoffIso: string;
}

export interface InitializeOrderPayload {
  checkout: CheckoutFormValues;
  planType: PlanType;
  items: {
    productId: string;
    type: "box" | "item";
    quantity: number;
    addonFrequency: "ONCE" | "ALL_FOUR_WEEKS";
    addonIds?: string[];
  }[];
}

export interface InitializePaymentResponse {
  orderRef: string;
  gatewayRef: string;
  authorizationUrl?: string;
  totalKobo: number;
}

export const farmRichApi = {
  getCatalogue: () => apiRequest<CataloguePayload>("/catalogue"),

  getLogistics: () => apiRequest<LogisticsPayload>("/logistics/availability"),

  initializeOrder: (payload: InitializeOrderPayload) =>
    apiRequest<InitializePaymentResponse>("/orders", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getOrderByRef: (orderRef: string) =>
    apiRequest<CustomerOrder>(`/orders/${encodeURIComponent(orderRef)}`),

  getCustomerOrders: () => apiRequest<CustomerOrder[]>("/orders/me"),

  updateFulfilmentInstance: (
    instanceId: string,
    patch: { slotId?: string; streetAddress?: string; zoneId?: string }
  ) =>
    apiRequest<{ updated: boolean }>(
      `/subscriptions/fulfilments/${encodeURIComponent(instanceId)}`,
      {
        method: "PATCH",
        body: JSON.stringify(patch),
      }
    ),

  login: (credentials: { email: string; password: string }) =>
    apiRequest<{ user: { id: string; fullName: string; email: string; phone: string } }>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify(credentials),
      }
    ),

  register: (body: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
  }) =>
    apiRequest<{ user: { id: string; fullName: string; email: string; phone: string } }>(
      "/auth/register",
      {
        method: "POST",
        body: JSON.stringify(body),
      }
    ),
};
