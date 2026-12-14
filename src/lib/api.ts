import type {
  CurrencyCode,
  GameServer,
  PaymentMethod,
  PlayerSession,
  ProductRegion,
  ServerOption,
  SpecialDeal,
  StoreAccount,
  TopUpPackage,
  TransactionRecord,
  VoucherPackage,
  WalletOverview,
} from "@/data/topup-data"

const TOKEN_STORAGE_KEY = "fastengine_auth_token"

function resolveApiBaseUrl(): string {
  const raw = import.meta.env.VITE_API_BASE_URL?.trim()
  if (!raw) return "/api/v1"

  const cleaned = raw.replace(/\/+$/, "")
  if (!cleaned || cleaned === "/api") return "/api/v1"
  if (cleaned.endsWith("/api/v1")) return cleaned
  if (cleaned.endsWith("/api")) return `${cleaned}/v1`
  if (/^https?:\/\/[^/]+$/i.test(cleaned)) return `${cleaned}/api/v1`
  return cleaned
}

const API_BASE_URL = resolveApiBaseUrl()

type ApiSuccess<T> = {
  success: true
  data: T
}

type ApiErrorBody = {
  success: false
  error?: {
    code?: string
    message?: string
  }
}

export class ApiRequestError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = "ApiRequestError"
    this.status = status
    this.code = code
  }
}

let onUnauthorizedCallback: (() => void) | null = null

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorizedCallback = handler
}

export function getAuthToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function setAuthToken(token: string): void {
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
  } catch {
    // Ignore storage failures in restricted browser environments.
  }
}

export function clearAuthToken(): void {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY)
  } catch {
    // Ignore storage failures in restricted browser environments.
  }
}

type ApiUserDto = {
  _id?: string
  id?: string
  name: string
  email: string
  balance: number
  avatar?: string
  provider?: "email" | "google"
}

type ApiTransactionDto = {
  _id?: string
  referenceId: string
  kind: "purchase" | "deposit"
  title: string
  details: string
  methodName: string
  amountUsd: number
  status: "Completed" | "Pending" | "Failed"
  gatewayOrderId?: string
  checkoutUrl?: string
  resellerReferenceCode?: string
  redeemCodes?: string[]
  codeStatus?: "ready" | "pending" | "unavailable"
  createdAt: string
}

type ApiCatalogResponse = {
  currency: CurrencyCode
  rate: number
  servers?: ServerOption[]
  packages: Array<{
    id: string
    kind: "diamonds"
    server?: GameServer
    requiresTarget?: boolean
    amount: number
    priceUsd: number
    label: string
  }>
  specialDeals: Array<{
    id: string
    kind: "deal"
    server?: GameServer
    requiresTarget?: boolean
    title: string
    subtitle: string
    image: string
    priceUsd: number
    instantDiamonds: number
    dailyDiamonds: number
    durationDays: number
    perks: string[]
  }>
  vouchers?: Array<{
    id: string
    kind: "voucher"
    server: ProductRegion
    requiresTarget: false
    badge?: string
    amount: number
    priceUsd: number
    label: string
    subtitle?: string
  }>
  paymentMethods: PaymentMethod[]
}

function mapUser(dto: ApiUserDto): StoreAccount {
  return {
    id: dto._id ?? dto.id,
    name: dto.name,
    email: dto.email,
    balance: Number((dto.balance ?? 0).toFixed(2)),
    avatar: dto.avatar,
    provider: dto.provider,
  }
}

function formatTransactionTimestamp(isoDate: string): string {
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) {
    return isoDate
  }

  const now = new Date()
  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()

  const time = date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  })

  if (isSameDay) {
    return `Today, ${time}`
  }

  const day = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  })
  return `${day}, ${time}`
}

function mapTransaction(dto: ApiTransactionDto): TransactionRecord {
  return {
    id: dto.referenceId,
    kind: dto.kind,
    title: dto.title,
    details: dto.details,
    methodName: dto.methodName,
    amountUsd: Number(dto.amountUsd.toFixed(2)),
    status: dto.status,
    gatewayOrderId: dto.gatewayOrderId,
    checkoutUrl: dto.checkoutUrl,
    resellerReferenceCode: dto.resellerReferenceCode,
    redeemCodes: dto.redeemCodes,
    codeStatus: dto.codeStatus,
    createdAt: formatTransactionTimestamp(dto.createdAt),
  }
}

async function apiRequest<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {}
): Promise<T> {
  const { auth = false, headers: customHeaders, ...rest } = options
  const headers = new Headers(customHeaders)

  if (rest.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json")
  }

  const token = getAuthToken()
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`)
  } else if (auth && !token) {
    throw new ApiRequestError(
      401,
      "UNAUTHORIZED",
      "Authentication required. Please log in."
    )
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers,
    })
  } catch {
    throw new ApiRequestError(
      0,
      "NETWORK_ERROR",
      "Unable to reach FastEngine server. Please check your connection."
    )
  }

  const contentType = response.headers.get("content-type") ?? ""
  const payload = contentType.includes("application/json")
    ? ((await response.json()) as ApiSuccess<T> | ApiErrorBody)
    : null

  if (!response.ok || !payload || !payload.success) {
    if (response.status === 401 && token) {
      clearAuthToken()
      onUnauthorizedCallback?.()
    }

    const message =
      (payload && !payload.success && payload.error?.message) ||
      `Request failed with status ${response.status}.`
    const code =
      (payload && !payload.success && payload.error?.code) || "REQUEST_FAILED"

    throw new ApiRequestError(response.status, code, message)
  }

  return payload.data
}

export async function fetchCatalogApi(currency: CurrencyCode): Promise<{
  servers?: ServerOption[]
  packages: TopUpPackage[]
  specialDeals: SpecialDeal[]
  vouchers: VoucherPackage[]
  paymentMethods: PaymentMethod[]
}> {
  const data = await apiRequest<ApiCatalogResponse>(
    `/catalog?currency=${encodeURIComponent(currency)}`
  )

  return {
    servers: data.servers,
    packages: data.packages.map((item) => ({
      id: item.id,
      kind: "diamonds",
      server: item.server ?? "LATAM",
      requiresTarget: item.requiresTarget !== false,
      amount: item.amount,
      price: item.priceUsd,
      label: item.label,
    })),
    specialDeals: data.specialDeals.map((item) => ({
      id: item.id,
      kind: "deal",
      server: item.server ?? "LATAM",
      requiresTarget: item.requiresTarget !== false,
      title: item.title,
      subtitle: item.subtitle,
      image: item.image,
      price: item.priceUsd,
      instantDiamonds: item.instantDiamonds,
      dailyDiamonds: item.dailyDiamonds,
      durationDays: item.durationDays,
      perks: item.perks,
    })),
    vouchers: (data.vouchers ?? []).map((item) => ({
      id: item.id,
      kind: "voucher",
      server: item.server,
      requiresTarget: false,
      badge: item.badge,
      amount: item.amount,
      price: item.priceUsd,
      label: item.label,
      subtitle: item.subtitle,
    })),
    paymentMethods: data.paymentMethods,
  }
}

export async function verifyPlayerApi(playerId: string): Promise<PlayerSession> {
  const data = await apiRequest<{ player: PlayerSession }>("/players/verify", {
    method: "POST",
    body: JSON.stringify({ playerId }),
  })
  return data.player
}

export async function loginApi(input: {
  email: string
  password: string
}): Promise<{ token: string; user: StoreAccount }> {
  const data = await apiRequest<{ token: string; user: ApiUserDto }>(
    "/auth/login",
    {
      method: "POST",
      body: JSON.stringify(input),
    }
  )
  return {
    token: data.token,
    user: mapUser(data.user),
  }
}

export async function fetchGoogleAuthUrlApi(): Promise<string> {
  const data = await apiRequest<{ url: string }>("/auth/google?format=json")
  return data.url
}

export async function consumeGooglePasswordNoticeApi(
  code: string
): Promise<{ defaultPassword: string }> {
  return apiRequest<{ defaultPassword: string }>("/auth/google/notice", {
    method: "POST",
    auth: true,
    body: JSON.stringify({ code }),
  })
}

export async function fetchMeApi(): Promise<StoreAccount> {
  const data = await apiRequest<{ user: ApiUserDto }>("/auth/me", {
    auth: true,
  })
  return mapUser(data.user)
}

export async function fetchWalletOverviewApi(
  currency: CurrencyCode
): Promise<WalletOverview> {
  return apiRequest<WalletOverview>(
    `/wallet/overview?currency=${encodeURIComponent(currency)}`,
    { auth: true }
  )
}

export async function depositWalletApi(input: {
  amountUsd: number
  methodName: "Binance Pay"
  currency: CurrencyCode
}): Promise<{
  orderId: string
  checkoutUrl?: string
  amount: string
  gateway: "BINANCE_PAY"
  transaction: TransactionRecord
}> {
  const data = await apiRequest<{
    orderId: string
    checkoutUrl?: string
    amount: string
    gateway: "BINANCE_PAY"
    transaction: ApiTransactionDto
  }>("/wallet/deposit", {
    method: "POST",
    auth: true,
    body: JSON.stringify(input),
  })

  return {
    orderId: data.orderId,
    checkoutUrl: data.checkoutUrl,
    amount: data.amount,
    gateway: data.gateway,
    transaction: mapTransaction(data.transaction),
  }
}

export async function verifyDepositApi(orderId: string): Promise<{
  verified: boolean
  status: "Completed" | "Pending" | "Failed"
  balance: number
  transaction: TransactionRecord
}> {
  const data = await apiRequest<{
    verified: boolean
    status: "Completed" | "Pending" | "Failed"
    balance: number
    transaction: ApiTransactionDto
  }>("/wallet/deposit/verify", {
    method: "POST",
    auth: true,
    body: JSON.stringify({ orderId }),
  })

  return {
    verified: data.verified,
    status: data.status,
    balance: Number(data.balance.toFixed(2)),
    transaction: mapTransaction(data.transaction),
  }
}

export async function createOrderApi(input: {
  productCode: string
  paymentMethod: PaymentMethod["id"]
  playerId?: string
  playerNickname?: string
  currency: CurrencyCode
}): Promise<{
  order: TransactionRecord
  updatedBalance: number | null
  gateway?: "BINANCE_PAY"
  orderId?: string
  checkoutUrl?: string
}> {
  const data = await apiRequest<{
    order: ApiTransactionDto
    updatedBalance: number | null
    gateway?: "BINANCE_PAY"
    orderId?: string
    checkoutUrl?: string
  }>("/orders", {
    method: "POST",
    auth: input.paymentMethod === "store_balance",
    body: JSON.stringify(input),
  })

  return {
    order: mapTransaction(data.order),
    updatedBalance:
      typeof data.updatedBalance === "number"
        ? Number(data.updatedBalance.toFixed(2))
        : null,
    gateway: data.gateway,
    orderId: data.orderId,
    checkoutUrl: data.checkoutUrl,
  }
}

export async function verifyOrderApi(orderId: string): Promise<{
  verified: boolean
  status: "Completed" | "Pending" | "Failed"
  order: TransactionRecord
}> {
  const data = await apiRequest<{
    verified: boolean
    status: "Completed" | "Pending" | "Failed"
    order: ApiTransactionDto
  }>("/orders/verify", {
    method: "POST",
    body: JSON.stringify({ orderId }),
  })

  return {
    verified: data.verified,
    status: data.status,
    order: mapTransaction(data.order),
  }
}

export async function refreshOrderApi(referenceId: string): Promise<TransactionRecord> {
  const data = await apiRequest<{ order: ApiTransactionDto }>(
    `/orders/${encodeURIComponent(referenceId)}`,
    { auth: true }
  )
  return mapTransaction(data.order)
}

export async function fetchOrderHistoryApi(
  kind: "all" | "purchase" | "deposit" = "all"
): Promise<TransactionRecord[]> {
  const data = await apiRequest<{ transactions: ApiTransactionDto[] }>(
    `/orders/history?kind=${encodeURIComponent(kind)}`,
    { auth: true }
  )
  return data.transactions.map(mapTransaction)
}

export async function updateProfileApi(input: {
  name: string
}): Promise<StoreAccount> {
  const data = await apiRequest<{ user: ApiUserDto }>("/users/profile", {
    method: "PATCH",
    auth: true,
    body: JSON.stringify(input),
  })
  return mapUser(data.user)
}

export async function changePasswordApi(input: {
  currentPassword: string
  newPassword: string
}): Promise<{ message: string }> {
  return apiRequest<{ message: string }>("/users/password", {
    method: "PATCH",
    auth: true,
    body: JSON.stringify(input),
  })
}
