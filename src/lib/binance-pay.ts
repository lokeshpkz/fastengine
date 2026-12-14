import type { BinancePayWindow } from "@/data/topup-data"

type BinancePayConstructor = NonNullable<BinancePayWindow["BinancePay"]>

export type OpenBinancePayOptions = {
  orderId: string
  checkoutUrl?: string
  onPaid: (payload?: unknown) => void | Promise<void>
  onClose?: () => void | Promise<void>
  timeoutMs?: number
}

export async function waitForBinancePay(
  timeoutMs = 4000
): Promise<BinancePayConstructor | null> {
  if (typeof window === "undefined") return null

  const existing = (window as BinancePayWindow).BinancePay
  if (typeof existing === "function") return existing

  const deadline = Date.now() + timeoutMs
  return new Promise((resolve) => {
    const timer = window.setInterval(() => {
      const ctor = (window as BinancePayWindow).BinancePay
      if (typeof ctor === "function") {
        window.clearInterval(timer)
        resolve(ctor)
        return
      }
      if (Date.now() >= deadline) {
        window.clearInterval(timer)
        resolve(null)
      }
    }, 100)
  })
}

export async function openBinancePayCheckout({
  orderId,
  checkoutUrl,
  onPaid,
  onClose,
  timeoutMs = 4000,
}: OpenBinancePayOptions): Promise<"popup" | "redirect" | "unavailable"> {
  const BinancePayClass = await waitForBinancePay(timeoutMs)
  if (typeof BinancePayClass !== "function") {
    if (checkoutUrl) {
      window.location.assign(checkoutUrl)
      return "redirect"
    }
    return "unavailable"
  }

  let settled = false
  const handleWindowMessage = (event: MessageEvent) => {
    const type =
      event.data && typeof event.data === "object"
        ? (event.data as { type?: unknown }).type
        : null

    if (type === "BINANCE_PAY_CLOSE") {
      if (settled) return
      settled = true
      window.removeEventListener("message", handleWindowMessage)
      void onClose?.()
    } else if (type === "BINANCE_PAY_SUCCESS") {
      settled = true
      window.removeEventListener("message", handleWindowMessage)
    }
  }

  window.addEventListener("message", handleWindowMessage)

  const checkout = new BinancePayClass({
    orderId,
    handler: async (payload) => {
      settled = true
      window.removeEventListener("message", handleWindowMessage)
      await onPaid(payload)
    },
  })
  checkout.open()
  return "popup"
}
