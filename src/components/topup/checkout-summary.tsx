import { useState } from "react"
import {
  ArrowRightIcon,
  CheckCircle2Icon,
  CheckIcon,
  CopyIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import {
  formatPrice,
  type CurrencyCode,
  type PaymentMethod,
  type PlayerSession,
  type StoreAccount,
  type TopUpSelection,
  type TransactionRecord,
} from "@/data/topup-data"
import {
  ApiRequestError,
  createOrderApi,
  refreshOrderApi,
  verifyOrderApi,
} from "@/lib/api"
import { openBinancePayCheckout } from "@/lib/binance-pay"

type CheckoutSummaryProps = {
  account: StoreAccount | null
  player: PlayerSession | null
  selectedItem: TopUpSelection | null
  selectedMethod: PaymentMethod | null
  currency: CurrencyCode
  resumedOrder?: TransactionRecord | null
  onClearResumedOrder?: () => void
  onRequireLogin: () => void
  onOpenAuth: () => void
  onGoToDashboard: () => void
  onOrderComplete: (payload: {
    order: TransactionRecord
    updatedBalance: number | null
  }) => void
  onOrderUpdated?: (order: TransactionRecord) => void
  onResetOrder: () => void
}

function getSelectionLabel(item: TopUpSelection) {
  return item.kind === "deal" ? item.title : item.label
}

export function CheckoutSummary({
  account,
  player,
  selectedItem,
  selectedMethod,
  currency,
  resumedOrder = null,
  onClearResumedOrder,
  onRequireLogin,
  onOpenAuth,
  onGoToDashboard,
  onOrderComplete,
  onOrderUpdated,
  onResetOrder,
}: CheckoutSummaryProps) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [isPaying, setIsPaying] = useState(false)
  const [isRefreshingCode, setIsRefreshingCode] = useState(false)
  const [copiedCode, setCopiedCode] = useState<string | null>(null)
  const [completedOrder, setCompletedOrder] = useState<TransactionRecord | null>(null)

  if (!selectedItem) {
    return null
  }

  const activeOrder = completedOrder ?? resumedOrder
  const dialogOpen = confirmOpen || Boolean(resumedOrder)
  const isVoucher = selectedItem.kind === "voucher"
  const orderIsVoucher = activeOrder
    ? activeOrder === completedOrder
      ? isVoucher
      : Boolean(
          activeOrder.redeemCodes?.length ||
            activeOrder.details?.toLowerCase().includes("pin") ||
            activeOrder.details?.toLowerCase().includes("redeem")
        )
    : isVoucher
  const formattedPrice = formatPrice(selectedItem.price, currency)

  const handleCheckoutClick = () => {
    if (!isVoucher) {
      if (!player) {
        toast.error("Please verify your Player ID in Step 1 first.")
        onRequireLogin()
        return
      }
      if (player.server !== selectedItem.server) {
        toast.error(
          `Verified player is on ${player.server}. Please verify a ${selectedItem.server} Player ID first.`
        )
        onRequireLogin()
        return
      }
    }

    if (!selectedMethod) {
      toast.error("Please choose a payment method in Step 3.")
      return
    }

    if (selectedMethod.id === "store_balance") {
      if (!account) {
        toast.error("Please login to pay with Store Balance.")
        onOpenAuth()
        return
      }
      if (Number((account.balance + 0.0001).toFixed(4)) < selectedItem.price) {
        toast.error(
          "Insufficient Store Balance. Please deposit funds in your Dashboard or pay directly with Binance Pay."
        )
        return
      }
    }

    setCompletedOrder(null)
    setCopiedCode(null)
    setConfirmOpen(true)
  }

  const verifyBinancePurchase = async (
    gatewayOrderId: string,
    options?: { silent?: boolean }
  ) => {
    const silent = options?.silent ?? false
    if (!silent) {
      setIsRefreshingCode(true)
    }
    try {
      const result = await verifyOrderApi(gatewayOrderId)
      if (result.status !== "Pending") {
        window.sessionStorage.removeItem("pending_binance_purchase_order_id")
      }
      setCompletedOrder(result.order)
      onOrderUpdated?.(result.order)

      if (silent) return

      const verifiedIsVoucher = Boolean(
        result.order.redeemCodes?.length ||
          result.order.details?.toLowerCase().includes("pin") ||
          result.order.details?.toLowerCase().includes("redeem") ||
          isVoucher
      )

      if (result.verified && result.status === "Completed") {
        toast.success(
          verifiedIsVoucher
            ? "Payment verified! Redeem code issued."
            : "Payment verified! Top-up delivered to your account."
        )
      } else if (result.status === "Failed") {
        toast.error("Binance Pay payment failed or expired.")
      } else if (result.verified) {
        toast.info("Payment verified! Delivery is in progress.")
      } else {
        toast.info(
          "Waiting for Binance Pay confirmation. Complete USDT payment and verify again."
        )
      }
    } catch (err) {
      if (!silent) {
        const message =
          err instanceof ApiRequestError
            ? err.message
            : "Unable to verify Binance Pay payment."
        toast.error(message)
      }
    } finally {
      if (!silent) {
        setIsRefreshingCode(false)
      }
    }
  }

  const handleConfirmPayment = async () => {
    if (!selectedMethod || !selectedItem) return
    if (!isVoucher && !player) return

    setIsPaying(true)
    try {
      const created = await createOrderApi({
        productCode: selectedItem.id,
        paymentMethod: selectedMethod.id,
        ...(isVoucher || !player
          ? {}
          : {
              playerId: player.playerId,
              playerNickname: player.nickname,
            }),
        currency,
      })

      onOrderComplete({
        order: created.order,
        updatedBalance: created.updatedBalance,
      })
      setCompletedOrder(created.order)

      if (created.gateway === "BINANCE_PAY" && created.orderId) {
        const gatewayOrderId = created.orderId
        window.sessionStorage.setItem(
          "pending_binance_purchase_order_id",
          gatewayOrderId
        )

        const opened = await openBinancePayCheckout({
          orderId: gatewayOrderId,
          checkoutUrl: created.checkoutUrl,
          onPaid: async () => {
            await verifyBinancePurchase(gatewayOrderId)
          },
          onClose: () => {
            window.sessionStorage.removeItem("pending_binance_purchase_order_id")
            window.setTimeout(() => {
              void verifyBinancePurchase(gatewayOrderId, { silent: true })
            }, 350)
          },
        })

        if (opened === "popup") {
          toast.info(
            "Complete your USDT payment in Binance Pay to deliver your order."
          )
        } else if (opened === "unavailable") {
          throw new Error("Binance Pay gateway is initializing. Please try again.")
        }
        return
      }

      if (isVoucher) {
        toast.success(
          created.order.redeemCodes && created.order.redeemCodes.length > 0
            ? "Redeem code delivered! Copy your PIN below."
            : "Voucher order placed! Delivery is in progress."
        )
      } else {
        toast.success(
          created.order.status === "Completed"
            ? "Top-up completed! Diamonds credited to your account."
            : "Order submitted! Delivery is in progress."
        )
      }
    } catch (err) {
      const message =
        err instanceof ApiRequestError || err instanceof Error
          ? err.message
          : "Order failed. Please try again."
      toast.error(message)
      if (err instanceof ApiRequestError && err.status === 401) {
        setConfirmOpen(false)
        onOpenAuth()
      }
    } finally {
      setIsPaying(false)
    }
  }

  const handleRefreshCode = async () => {
    if (!activeOrder) return
    setIsRefreshingCode(true)
    try {
      const updated = await refreshOrderApi(activeOrder.id)
      setCompletedOrder(updated)
      onOrderUpdated?.(updated)
      if (updated.redeemCodes && updated.redeemCodes.length > 0) {
        toast.success("Redeem code is ready!")
      } else if (updated.status === "Failed") {
        toast.error("Order could not be completed. Your Store Balance has been refunded.")
      } else {
        toast.info("Code is still being generated. Try refreshing in a few seconds.")
      }
    } catch {
      toast.error("Could not refresh order status right now.")
    } finally {
      setIsRefreshingCode(false)
    }
  }

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code)
      setCopiedCode(code)
      toast.success("Redeem code copied to clipboard")
      window.setTimeout(() => setCopiedCode(null), 2000)
    } catch {
      toast.error("Could not copy automatically")
    }
  }

  const handleCloseDialog = (open: boolean) => {
    if (!open && activeOrder) {
      if (completedOrder) {
        onResetOrder()
      }
      setCompletedOrder(null)
      onClearResumedOrder?.()
    }
    setConfirmOpen(open)
  }

  return (
    <>
      <Card className="bg-surface">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="text-sm font-semibold">Order Summary</CardTitle>
            <Badge variant="outline" className="gap-1 text-xs">
              <ShieldCheckIcon />
              Instant Delivery
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-2.5 text-sm sm:grid-cols-3">
            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-muted-foreground">
                {isVoucher ? "Delivery" : "Account"}
              </span>
              <span className="truncate font-medium text-foreground">
                {isVoucher
                  ? `Redeem Code (${selectedItem.badge || selectedItem.server})`
                  : player
                    ? `${player.nickname} (${player.playerId})`
                    : "Not verified"}
              </span>
            </div>

            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-muted-foreground">Item</span>
              <span className="truncate font-medium text-foreground">
                {getSelectionLabel(selectedItem)}
              </span>
            </div>

            <div className="flex flex-col gap-0.5">
              <span className="text-xs text-muted-foreground">Payment</span>
              <span className="truncate font-medium text-foreground">
                {selectedMethod ? selectedMethod.name : "Select method above"}
              </span>
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-baseline gap-2">
            <span className="text-xs text-muted-foreground">Total</span>
            <span className="text-xl font-bold tracking-tight text-foreground tabular-nums">
              {formattedPrice}
            </span>
          </div>

          <Button size="lg" onClick={handleCheckoutClick} className="px-6">
            Proceed to Payment
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
        </CardFooter>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={handleCloseDialog}>
        <DialogContent className="sm:max-w-md">
          {activeOrder ? (
            <>
              <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <CheckCircle2Icon className="size-5 text-primary" />
                    {activeOrder.status === "Completed"
                      ? "Payment Successful"
                      : activeOrder.status === "Failed"
                        ? "Payment Failed"
                        : activeOrder.gatewayOrderId
                          ? "Complete Binance Pay Payment"
                          : "Order Submitted"}
                  </DialogTitle>
                <DialogDescription>
                  Order reference{" "}
                  <span className="font-mono">{activeOrder.id}</span>
                  {activeOrder.title ? ` · ${activeOrder.title}` : ""}
                </DialogDescription>
              </DialogHeader>

              {activeOrder.status === "Pending" && activeOrder.gatewayOrderId ? (
                <div className="flex flex-col gap-3">
                  <Alert>
                    <ShieldCheckIcon />
                    <AlertTitle>Awaiting Binance Pay USDT Payment</AlertTitle>
                    <AlertDescription>
                      Complete the USDT payment in Binance Pay, then click Verify
                      Payment to deliver{" "}
                      {orderIsVoucher
                        ? "your redeem code"
                        : activeOrder === completedOrder && player?.nickname
                          ? `your top-up to ${player.nickname}`
                          : activeOrder.details || "your order"}
                      .
                    </AlertDescription>
                  </Alert>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={isRefreshingCode}
                      onClick={() =>
                        void verifyBinancePurchase(
                          activeOrder.gatewayOrderId || activeOrder.id
                        )
                      }
                    >
                      {isRefreshingCode ? (
                        <Spinner data-icon="inline-start" />
                      ) : (
                        <RefreshCwIcon data-icon="inline-start" />
                      )}
                      Verify Payment
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const gwId = activeOrder.gatewayOrderId || activeOrder.id
                        window.sessionStorage.setItem(
                          "pending_binance_purchase_order_id",
                          gwId
                        )
                        void openBinancePayCheckout({
                          orderId: gwId,
                          checkoutUrl: activeOrder.checkoutUrl,
                          onPaid: async () => {
                            await verifyBinancePurchase(gwId)
                          },
                          onClose: () => {
                            window.sessionStorage.removeItem(
                              "pending_binance_purchase_order_id"
                            )
                            window.setTimeout(() => {
                              void verifyBinancePurchase(gwId, { silent: true })
                            }, 350)
                          },
                        })
                      }}
                    >
                      Open Binance Pay
                    </Button>
                  </div>
                </div>
              ) : orderIsVoucher ? (
                <div className="flex flex-col gap-3">
                  <Alert>
                    <CheckCircle2Icon />
                    <AlertTitle>
                      {activeOrder.redeemCodes && activeOrder.redeemCodes.length > 0
                        ? "Your Redeem Code is Ready"
                        : activeOrder.status === "Failed"
                          ? "Order Failed & Refunded"
                          : "Generating Redeem Code"}
                    </AlertTitle>
                    <AlertDescription>
                      {activeOrder.redeemCodes && activeOrder.redeemCodes.length > 0
                        ? "Copy your PIN below and keep it safe. It is also saved in your Dashboard history."
                        : activeOrder.codeStatus === "unavailable"
                          ? "Your order is confirmed and your PIN is being delivered. Click Refresh Code or check your Dashboard shortly."
                          : "Voucher PINs can take 10–60 seconds to issue. Click Refresh Code or check your Dashboard."}
                    </AlertDescription>
                  </Alert>

                  {activeOrder.redeemCodes && activeOrder.redeemCodes.length > 0 && (
                    <div className="flex flex-col gap-2">
                      {activeOrder.redeemCodes.map((code) => (
                        <div
                          key={code}
                          className="flex items-center justify-between gap-2 rounded-lg border bg-muted/50 px-3 py-2"
                        >
                          <code className="truncate font-mono text-sm font-semibold text-foreground">
                            {code}
                          </code>
                          <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() => handleCopyCode(code)}
                          >
                            {copiedCode === code ? (
                              <CheckIcon className="size-3.5" />
                            ) : (
                              <CopyIcon className="size-3.5" />
                            )}
                            {copiedCode === code ? "Copied" : "Copy"}
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}

                  {(!activeOrder.redeemCodes || activeOrder.redeemCodes.length === 0) &&
                    activeOrder.status !== "Failed" && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleRefreshCode}
                        disabled={isRefreshingCode}
                        className="w-fit"
                      >
                        {isRefreshingCode ? (
                          <Spinner data-icon="inline-start" />
                        ) : (
                          <RefreshCwIcon data-icon="inline-start" />
                        )}
                        Refresh Code
                      </Button>
                    )}
                </div>
              ) : (
                <Alert>
                  <CheckCircle2Icon />
                  <AlertTitle>
                    {activeOrder.status === "Completed"
                      ? activeOrder === completedOrder && player?.nickname
                        ? `Delivered to ${player.nickname}`
                        : `Delivered · ${activeOrder.title}`
                      : activeOrder === completedOrder && player?.nickname
                        ? `Processing for ${player.nickname}`
                        : `Processing · ${activeOrder.title}`}
                  </AlertTitle>
                  <AlertDescription>
                    {activeOrder.status === "Completed"
                      ? activeOrder === completedOrder && player?.playerId
                        ? `${getSelectionLabel(selectedItem)} has been credited to UID ${player.playerId} (${selectedItem.server}) via ${selectedMethod?.name}.`
                        : `${activeOrder.title} (${activeOrder.details}) via ${activeOrder.methodName}.`
                      : activeOrder === completedOrder && player?.playerId
                        ? `${getSelectionLabel(selectedItem)} is being delivered to UID ${player.playerId}. Track status in your Dashboard.`
                        : `${activeOrder.title} (${activeOrder.details}) is being delivered. Track status in your Dashboard.`}
                  </AlertDescription>
                </Alert>
              )}

              <DialogFooter showCloseButton={!account}>
                {account && (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleCloseDialog(false)}
                    >
                      Close
                    </Button>
                    <Button
                      type="button"
                      onClick={() => {
                        handleCloseDialog(false)
                        onGoToDashboard()
                      }}
                    >
                      View in Dashboard
                    </Button>
                  </>
                )}
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>
                  {isVoucher ? "Confirm Redeem Code Order" : "Confirm Top-Up Order"}
                </DialogTitle>
                <DialogDescription>
                  {isVoucher
                    ? "Verify the voucher region and package details before paying."
                    : "Verify your Player ID, server, and package details before paying."}
                </DialogDescription>
              </DialogHeader>

              <div className="flex flex-col gap-2.5 rounded-lg border bg-muted/40 p-3.5 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">
                    {isVoucher ? "Region" : "Player"}
                  </span>
                  <span className="font-medium">
                    {isVoucher
                      ? selectedItem.badge || selectedItem.server
                      : `${player?.nickname} (${player?.playerId}) · ${selectedItem.server}`}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Package</span>
                  <span className="font-medium">
                    {getSelectionLabel(selectedItem)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Payment Method</span>
                  <span className="font-medium">{selectedMethod?.name}</span>
                </div>
                <Separator className="my-1" />
                <div className="flex items-center justify-between gap-2 text-base font-semibold">
                  <span>Total Due</span>
                  <span className="tabular-nums">{formattedPrice}</span>
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmOpen(false)}
                  disabled={isPaying}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleConfirmPayment}
                  disabled={isPaying}
                >
                  {isPaying && <Spinner data-icon="inline-start" />}
                  {isPaying ? "Processing..." : `Pay ${formattedPrice}`}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
