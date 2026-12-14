export type CurrencyCode = "USD" | "ARS"
export type GameServer = "LATAM" | "BR"
export type ProductRegion = "LATAM" | "BR" | "GLOBAL"

const ARS_RATE = 1200

export function formatPrice(usdAmount: number, currency: CurrencyCode): string {
  if (currency === "ARS") {
    return `ARS ${Math.round(usdAmount * ARS_RATE).toLocaleString("en-US")}`
  }
  return `$${usdAmount.toFixed(2)}`
}

export type ServerOption = {
  id: GameServer
  label: string
  shortLabel: string
  targetField: "player_id" | "game_user_id"
}

export type TopUpPackage = {
  id: string
  kind: "diamonds"
  server: GameServer
  requiresTarget?: boolean
  amount: number
  price: number
  label: string
}

export type SpecialDeal = {
  id: string
  kind: "deal"
  server: GameServer
  requiresTarget?: boolean
  title: string
  subtitle: string
  image: string
  price: number
  instantDiamonds: number
  dailyDiamonds: number
  durationDays: number
  perks: string[]
}

export type VoucherPackage = {
  id: string
  kind: "voucher"
  server: ProductRegion
  requiresTarget: false
  badge?: string
  amount: number
  price: number
  label: string
  subtitle?: string
}

export type TopUpSelection = TopUpPackage | SpecialDeal | VoucherPackage

export type PaymentMethod = {
  id: "store_balance" | "binance_pay"
  name: string
  subtitle: string
  promoBadge?: string
}

export type PlayerSession = {
  playerId: string
  nickname: string
  server: GameServer
  serverLabel?: string
  matchedServers?: GameServer[]
}

export type StoreAccount = {
  id?: string
  name: string
  email: string
  balance: number
  avatar?: string
  provider?: "email" | "google"
}

export type WeeklyChartPoint = {
  day: string
  deposits: number
  purchases: number
}

export type WalletOverview = {
  currency: CurrencyCode
  balanceUsd: number
  balanceDisplay: number
  totalOrders: number
  totalSpentUsd: number
  totalDeposits: number
  totalDepositedUsd: number
  weeklyChart: WeeklyChartPoint[]
}

export type TransactionRecord = {
  id: string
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

export type BinancePayWindow = Window & {
  BinancePay?: new (options: {
    orderId: string
    handler: (result: unknown) => void | Promise<void>
  }) => {
    open: () => void
  }
}

export type HelpDocKey = "faq" | "help" | "terms" | "privacy"

export const DIAMOND_PACKAGES: TopUpPackage[] = [
  { id: "d-100", kind: "diamonds", server: "LATAM", amount: 110, price: 0.78, label: "100 + 10 Diamonds" },
  { id: "d-310", kind: "diamonds", server: "LATAM", amount: 341, price: 2.34, label: "310 + 31 Diamonds" },
  { id: "d-520", kind: "diamonds", server: "LATAM", amount: 572, price: 3.84, label: "520 + 52 Diamonds" },
  { id: "d-1060", kind: "diamonds", server: "LATAM", amount: 1166, price: 7.34, label: "1,060 + 106 Diamonds" },
  { id: "d-2180", kind: "diamonds", server: "LATAM", amount: 2398, price: 14.52, label: "2,180 + 218 Diamonds" },
  { id: "d-5600", kind: "diamonds", server: "LATAM", amount: 6160, price: 36.96, label: "5,600 + 560 Diamonds" },
  { id: "br-d-100", kind: "diamonds", server: "BR", amount: 110, price: 0.82, label: "100 + 10 Diamonds (BR)" },
  { id: "br-d-310", kind: "diamonds", server: "BR", amount: 341, price: 2.51, label: "310 + 31 Diamonds (BR)" },
  { id: "br-d-520", kind: "diamonds", server: "BR", amount: 572, price: 3.73, label: "520 + 52 Diamonds (BR)" },
  { id: "br-d-1060", kind: "diamonds", server: "BR", amount: 1166, price: 8.07, label: "1,060 + 106 Diamonds (BR)" },
  { id: "br-d-2180", kind: "diamonds", server: "BR", amount: 2398, price: 14.97, label: "2,180 + 218 Diamonds (BR)" },
  { id: "br-d-5600", kind: "diamonds", server: "BR", amount: 6160, price: 35.73, label: "5,600 + 560 Diamonds (BR)" },
]

export const SPECIAL_DEALS: SpecialDeal[] = [
  {
    id: "deal-weekly-lite",
    kind: "deal",
    server: "LATAM",
    title: "Weekly Lite",
    subtitle: "90 Diamonds total value",
    image: "/img/weekly_lite.png",
    price: 0.43,
    instantDiamonds: 20,
    dailyDiamonds: 10,
    durationDays: 7,
    perks: [
      "20 Diamonds credited immediately upon purchase",
      "10 Diamonds claimable daily for 7 days (70 total)",
      "Ideal starter pass with zero auto-renewal lock-in",
    ],
  },
  {
    id: "deal-weekly",
    kind: "deal",
    server: "LATAM",
    title: "Weekly Membership",
    subtitle: "450 Diamonds total value",
    image: "/img/weekly.png",
    price: 1.67,
    instantDiamonds: 100,
    dailyDiamonds: 50,
    durationDays: 7,
    perks: [
      "100 Diamonds credited immediately upon purchase",
      "50 Diamonds claimable daily for 7 days (350 total)",
      "Exclusive Weekly Membership profile badge & Discount Store access",
    ],
  },
  {
    id: "deal-monthly",
    kind: "deal",
    server: "LATAM",
    title: "Monthly Membership",
    subtitle: "2,600 Diamonds total value",
    image: "/img/monthly.png",
    price: 7.78,
    instantDiamonds: 500,
    dailyDiamonds: 70,
    durationDays: 30,
    perks: [
      "500 Diamonds credited immediately upon purchase",
      "70 Diamonds claimable daily for 30 days (2,100 total)",
      "Universal EP Badge + 5x Second Chance daily tokens",
    ],
  },
  {
    id: "br-deal-weekly-lite",
    kind: "deal",
    server: "BR",
    title: "Weekly Lite",
    subtitle: "90 Diamonds total value",
    image: "/img/weekly_lite.png",
    price: 0.26,
    instantDiamonds: 20,
    dailyDiamonds: 10,
    durationDays: 7,
    perks: [
      "20 Diamonds credited immediately upon purchase",
      "10 Diamonds claimable daily for 7 days (70 total)",
      "Valid for Free Fire Brazil (BR) accounts",
    ],
  },
  {
    id: "br-deal-weekly",
    kind: "deal",
    server: "BR",
    title: "Weekly Membership",
    subtitle: "450 Diamonds total value",
    image: "/img/weekly.png",
    price: 1.7,
    instantDiamonds: 100,
    dailyDiamonds: 50,
    durationDays: 7,
    perks: [
      "100 Diamonds credited immediately upon purchase",
      "50 Diamonds claimable daily for 7 days (350 total)",
      "Valid for Free Fire Brazil (BR) accounts",
    ],
  },
  {
    id: "br-deal-monthly",
    kind: "deal",
    server: "BR",
    title: "Monthly Membership",
    subtitle: "2,600 Diamonds total value",
    image: "/img/monthly.png",
    price: 8.23,
    instantDiamonds: 500,
    dailyDiamonds: 70,
    durationDays: 30,
    perks: [
      "500 Diamonds credited immediately upon purchase",
      "70 Diamonds claimable daily for 30 days (2,100 total)",
      "Valid for Free Fire Brazil (BR) accounts",
    ],
  },
]

export const VOUCHER_PACKAGES: VoucherPackage[] = [
  {
    id: "voucher-global-1usd",
    kind: "voucher",
    server: "GLOBAL",
    requiresTarget: false,
    badge: "Global PIN",
    amount: 110,
    price: 1.03,
    label: "110 Diamonds Redeem Code",
    subtitle: "100 + 10 Diamonds · Global PIN",
  },
  {
    id: "voucher-global-2usd",
    kind: "voucher",
    server: "GLOBAL",
    requiresTarget: false,
    badge: "Global PIN",
    amount: 231,
    price: 2.06,
    label: "231 Diamonds Redeem Code",
    subtitle: "210 + 21 Diamonds · Global PIN",
  },
  {
    id: "voucher-global-5usd",
    kind: "voucher",
    server: "GLOBAL",
    requiresTarget: false,
    badge: "Global PIN",
    amount: 583,
    price: 5.15,
    label: "583 Diamonds Redeem Code",
    subtitle: "530 + 53 Diamonds · Global PIN",
  },
  {
    id: "voucher-global-10usd",
    kind: "voucher",
    server: "GLOBAL",
    requiresTarget: false,
    badge: "Global PIN",
    amount: 1188,
    price: 10.22,
    label: "1,188 Diamonds Redeem Code",
    subtitle: "1,080 + 108 Diamonds · Global PIN",
  },
  {
    id: "voucher-global-20usd",
    kind: "voucher",
    server: "GLOBAL",
    requiresTarget: false,
    badge: "Global PIN",
    amount: 2420,
    price: 20.83,
    label: "2,420 Diamonds Redeem Code",
    subtitle: "2,200 + 220 Diamonds · Global PIN",
  },
  {
    id: "voucher-br-100",
    kind: "voucher",
    server: "BR",
    requiresTarget: false,
    badge: "Brazil PIN",
    amount: 110,
    price: 0.98,
    label: "110 Diamonds PIN (BR)",
    subtitle: "Free Fire Brazil Gift Card",
  },
  {
    id: "voucher-br-310",
    kind: "voucher",
    server: "BR",
    requiresTarget: false,
    badge: "Brazil PIN",
    amount: 341,
    price: 3.06,
    label: "341 Diamonds PIN (BR)",
    subtitle: "Free Fire Brazil Gift Card",
  },
  {
    id: "voucher-br-520",
    kind: "voucher",
    server: "BR",
    requiresTarget: false,
    badge: "Brazil PIN",
    amount: 572,
    price: 4.59,
    label: "572 Diamonds PIN (BR)",
    subtitle: "Free Fire Brazil Gift Card",
  },
  {
    id: "voucher-br-1060",
    kind: "voucher",
    server: "BR",
    requiresTarget: false,
    badge: "Brazil PIN",
    amount: 1166,
    price: 9.83,
    label: "1,166 Diamonds PIN (BR)",
    subtitle: "Free Fire Brazil Gift Card",
  },
  {
    id: "voucher-br-2180",
    kind: "voucher",
    server: "BR",
    requiresTarget: false,
    badge: "Brazil PIN",
    amount: 2398,
    price: 19.21,
    label: "2,398 Diamonds PIN (BR)",
    subtitle: "Free Fire Brazil Gift Card",
  },
  {
    id: "voucher-br-5600",
    kind: "voucher",
    server: "BR",
    requiresTarget: false,
    badge: "Brazil PIN",
    amount: 6160,
    price: 45.82,
    label: "6,160 Diamonds PIN (BR)",
    subtitle: "Free Fire Brazil Gift Card",
  },
]

export const PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: "store_balance",
    name: "Store Balance",
    subtitle: "Account credits",
  },
  {
    id: "binance_pay",
    name: "Binance Pay",
    subtitle: "Instant crypto checkout",
  },
]

export const HELP_DOCS: Record<
  HelpDocKey,
  { title: string; description: string; sections: Array<{ heading: string; body: string }> }
> = {
  faq: {
    title: "Frequently Asked Questions",
    description: "Quick answers about top-ups, Player ID verification, and redeem codes.",
    sections: [
      {
        heading: "How fast are Diamonds credited?",
        body: "All verified LATAM and Brazil direct top-ups are processed automatically and delivered within seconds.",
      },
      {
        heading: "How do Redeem Codes / Vouchers work?",
        body: "Voucher products deliver a digital PIN/redeem code directly in your order receipt and Dashboard history—no Player ID is needed at checkout.",
      },
      {
        heading: "What if I enter the wrong Player ID?",
        body: "Always select the right server (LATAM or Brazil) and verify the displayed nickname before paying. Completed top-ups cannot be reversed.",
      },
    ],
  },
  help: {
    title: "Help Center",
    description: "24/7 digital order support for FastEngine Store.",
    sections: [
      {
        heading: "Order Delay or Pending Payment",
        body: "If your payment was deducted but Diamonds or Redeem Codes have not appeared within 5 minutes, check your Dashboard history and keep your Order Reference ID ready.",
      },
      {
        heading: "Contact Support",
        body: "Reach our support desk via support@fastengine.store with your Order Reference ID and transaction receipt.",
      },
    ],
  },
  terms: {
    title: "Terms and Conditions",
    description: "Effective for all digital top-ups, memberships, and gift card vouchers on FastEngine Store.",
    sections: [
      {
        heading: "Digital Goods Policy",
        body: "Diamonds, Memberships, and Redeem Codes are digital consumables delivered immediately to the designated game account or user dashboard.",
      },
      {
        heading: "Pricing & Region Compatibility",
        body: "Ensure you choose the matching server or voucher region (LATAM, Brazil, or Global) before completing your purchase.",
      },
    ],
  },
  privacy: {
    title: "Privacy Policy",
    description: "How FastEngine Store handles your Player ID and checkout metadata.",
    sections: [
      {
        heading: "Minimal Data Collection",
        body: "We only request your public Player ID to verify your account nickname and deliver your direct top-up.",
      },
      {
        heading: "Payment Security",
        body: "Wallet authorizations are handled over encrypted TLS sessions.",
      },
    ],
  },
}
