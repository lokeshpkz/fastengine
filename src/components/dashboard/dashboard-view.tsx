import { useState } from "react"
import {
  ArrowDownLeftIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  CheckCircle2Icon,
  CheckIcon,
  CopyIcon,
  EyeIcon,
  EyeOffIcon,
  KeyRoundIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  PlusIcon,
  ReceiptTextIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  ShoppingBagIcon,
  UserCogIcon,
  WalletIcon,
} from "lucide-react"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  formatPrice,
  type CurrencyCode,
  type StoreAccount,
  type TransactionRecord,
  type WeeklyChartPoint,
} from "@/data/topup-data"
import { ApiRequestError, changePasswordApi } from "@/lib/api"
import { openBinancePayCheckout } from "@/lib/binance-pay"
import { cn } from "@/lib/utils"

export type DashboardSection = "overview" | "transactions" | "deposit" | "profile"

const DEPOSIT_PRESETS = ["10", "25", "50", "100"]

const OVERVIEW_CHART_CONFIG = {
  deposits: {
    label: "Deposits",
    color: "var(--chart-2)",
  },
  purchases: {
    label: "Top-Up Spend",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig

const EMPTY_WEEKLY_CHART: WeeklyChartPoint[] = [
  { day: "Mon", deposits: 0, purchases: 0 },
  { day: "Tue", deposits: 0, purchases: 0 },
  { day: "Wed", deposits: 0, purchases: 0 },
  { day: "Thu", deposits: 0, purchases: 0 },
  { day: "Fri", deposits: 0, purchases: 0 },
  { day: "Sat", deposits: 0, purchases: 0 },
  { day: "Today", deposits: 0, purchases: 0 },
]

export const MENU_ITEMS: Array<{
  id: DashboardSection
  label: string
  icon: React.ComponentType<{ className?: string }>
}> = [
  { id: "overview", label: "Overview", icon: LayoutDashboardIcon },
  { id: "transactions", label: "Transactions", icon: ReceiptTextIcon },
  { id: "deposit", label: "Deposit", icon: WalletIcon },
  { id: "profile", label: "Profile", icon: UserCogIcon },
]

export function DashboardMenuBody({
  activeSection,
  isDashboardActive,
  onSelectSection,
  onBackToStore,
  onSignOut,
}: {
  activeSection: DashboardSection
  isDashboardActive: boolean
  onSelectSection: (section: DashboardSection) => void
  onBackToStore: () => void
  onSignOut: () => void
}) {
  return (
    <div className="flex flex-col gap-3">
      <nav className="flex flex-col gap-1.5">
        {MENU_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive = isDashboardActive && activeSection === item.id

          return (
            <Button
              key={item.id}
              type="button"
              variant={isActive ? "secondary" : "ghost"}
              aria-current={isActive ? "page" : undefined}
              onClick={() => onSelectSection(item.id)}
              className={cn(
                "h-10 justify-start gap-2.5 px-3 text-sm",
                isActive && "font-semibold text-foreground"
              )}
            >
              <Icon data-icon="inline-start" />
              {item.label}
            </Button>
          )
        })}
      </nav>

      <Separator />

      <div className="flex flex-col gap-1.5">
        <Button
          variant={isDashboardActive ? "default" : "secondary"}
          onClick={onBackToStore}
          className="h-10 justify-start gap-2.5 px-3 text-sm"
        >
          <ShoppingBagIcon data-icon="inline-start" />
          Top-Up Store
        </Button>
        <Button
          variant="ghost"
          onClick={onSignOut}
          className="h-10 justify-start gap-2.5 px-3 text-sm text-muted-foreground hover:text-foreground"
        >
          <LogOutIcon data-icon="inline-start" />
          Sign Out
        </Button>
      </div>
    </div>
  )
}

type DashboardViewProps = {
  account: StoreAccount
  currency: CurrencyCode
  section: DashboardSection
  onSectionChange: (section: DashboardSection) => void
  transactions: TransactionRecord[]
  weeklyChart?: WeeklyChartPoint[]
  generatedPasswordNotice?: string | null
  onDismissPasswordNotice?: () => void
  onBackToStore: () => void
  onSignOut: () => void
  onDeposit: (
    amountUsd: number,
    methodName: "Binance Pay"
  ) => Promise<{
    orderId: string
    checkoutUrl?: string
    transaction: TransactionRecord
  }>
  onVerifyDeposit: (orderId: string) => Promise<{
    verified: boolean
    status: "Completed" | "Pending" | "Failed"
    balance: number
  }>
  onVerifyOrder: (orderId: string) => Promise<{
    verified: boolean
    status: "Completed" | "Pending" | "Failed"
    order: TransactionRecord
  }>
  onRefreshOrder: (referenceId: string) => Promise<TransactionRecord>
  onUpdateProfile: (updates: { name: string }) => Promise<void>
}

export function DashboardView({
  account,
  currency,
  section,
  onSectionChange,
  transactions,
  weeklyChart,
  generatedPasswordNotice,
  onDismissPasswordNotice,
  onBackToStore,
  onSignOut,
  onDeposit,
  onVerifyDeposit,
  onVerifyOrder,
  onRefreshOrder,
  onUpdateProfile,
}: DashboardViewProps) {
  const [filter, setFilter] = useState<"all" | "purchase" | "deposit">("all")
  const [showGeneratedPassword, setShowGeneratedPassword] = useState(true)
  const [copiedGeneratedPassword, setCopiedGeneratedPassword] = useState(false)

  const [depositAmount, setDepositAmount] = useState("25")
  const [depositMethod, setDepositMethod] = useState<"Binance Pay">("Binance Pay")
  const [depositError, setDepositError] = useState<string | null>(null)
  const [isDepositing, setIsDepositing] = useState(false)
  const [verifyingOrderId, setVerifyingOrderId] = useState<string | null>(null)
  const [refreshingPinId, setRefreshingPinId] = useState<string | null>(null)

  const [profileName, setProfileName] = useState(account.name)
  const [profileError, setProfileError] = useState<string | null>(null)
  const [isSavingProfile, setIsSavingProfile] = useState(false)

  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [isSavingPassword, setIsSavingPassword] = useState(false)

  const purchaseTransactions = transactions.filter((t) => t.kind === "purchase")
  const depositTransactions = transactions.filter((t) => t.kind === "deposit")
  const totalSpentUsd = purchaseTransactions.reduce(
    (sum, item) => sum + item.amountUsd,
    0
  )
  const totalDepositedUsd = depositTransactions.reduce(
    (sum, item) => sum + item.amountUsd,
    0
  )

  const chartData =
    weeklyChart && weeklyChart.length > 0 ? weeklyChart : EMPTY_WEEKLY_CHART

  const parsedDepositUsd = Number.isFinite(Number(depositAmount))
    ? Math.max(0, Number(depositAmount))
    : 0

  const visibleTransactions = transactions.filter((t) =>
    filter === "all" ? true : t.kind === filter
  )

  const handleVerifyPendingTransaction = async (tx: TransactionRecord) => {
    const orderId = tx.gatewayOrderId || tx.id
    setVerifyingOrderId(orderId)
    try {
      if (tx.kind === "purchase") {
        const result = await onVerifyOrder(orderId)
        if (result.status !== "Pending") {
          window.sessionStorage.removeItem("pending_binance_purchase_order_id")
        }
        if (result.verified) {
          toast.success(
            result.status === "Completed"
              ? "Payment verified! Order fulfilled."
              : "Payment verified! Delivery is processing."
          )
        } else if (result.status === "Failed") {
          toast.error("Binance Pay payment failed or expired.")
        } else {
          toast.info("Payment is still pending. Please complete USDT payment on Binance Pay.")
        }
        return
      }

      const result = await onVerifyDeposit(orderId)
      if (result.status !== "Pending") {
        window.sessionStorage.removeItem("pending_binance_deposit_order_id")
      }

      if (result.verified) {
        onSectionChange("transactions")
        toast.success(
          `Payment verified! Store Balance is now ${formatPrice(result.balance, currency)}.`
        )
      } else if (result.status === "Failed") {
        toast.error("Binance Pay payment failed or expired.")
      } else {
        toast.info(
          "Payment is still pending. Please complete USDT payment on Binance Pay and verify again."
        )
      }
    } catch (err) {
      const message =
        err instanceof ApiRequestError
          ? err.message
          : "Unable to verify Binance Pay payment."
      toast.error(message)
    } finally {
      setVerifyingOrderId(null)
    }
  }

  const handleRefreshPin = async (referenceId: string) => {
    setRefreshingPinId(referenceId)
    try {
      const updated = await onRefreshOrder(referenceId)
      if (updated.redeemCodes && updated.redeemCodes.length > 0) {
        toast.success("PIN loaded! You can copy it below.")
      } else if (updated.codeStatus === "unavailable") {
        toast.info(
          "Your PIN is still being prepared. Please try refreshing again shortly or contact support."
        )
      } else {
        toast.info("PIN is still processing. Please check again shortly.")
      }
    } catch (err) {
      const message =
        err instanceof ApiRequestError
          ? err.message
          : "Unable to refresh PIN."
      toast.error(message)
    } finally {
      setRefreshingPinId(null)
    }
  }

  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = Number(depositAmount)
    if (!Number.isFinite(parsed) || parsed < 1) {
      setDepositError("Enter a valid deposit amount of at least $1.00 USD.")
      return
    }

    setDepositError(null)
    setIsDepositing(true)

    try {
      const created = await onDeposit(parsed, depositMethod)
      window.sessionStorage.setItem(
        "pending_binance_deposit_order_id",
        created.orderId
      )

      const opened = await openBinancePayCheckout({
        orderId: created.orderId,
        checkoutUrl: created.checkoutUrl,
        onPaid: async () => {
          await handleVerifyPendingTransaction(created.transaction)
        },
        onClose: () => {
          window.sessionStorage.removeItem("pending_binance_deposit_order_id")
          window.setTimeout(() => {
            void onVerifyDeposit(created.orderId).catch(() => {})
          }, 350)
        },
      })

      if (opened === "popup") {
        onSectionChange("transactions")
        toast.info(
          "Complete your USDT payment in Binance Pay to credit your balance."
        )
      } else if (opened === "unavailable") {
        throw new Error("Binance Pay gateway is initializing. Please try again.")
      }
    } catch (err) {
      const message =
        err instanceof ApiRequestError || err instanceof Error
          ? err.message
          : "Failed to create Binance Pay deposit order."
      setDepositError(message)
      toast.error(message)
    } finally {
      setIsDepositing(false)
    }
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (profileName.trim().length < 2) {
      setProfileError("Name must be at least 2 characters.")
      return
    }

    setProfileError(null)
    setIsSavingProfile(true)

    try {
      await onUpdateProfile({
        name: profileName.trim(),
      })
      toast.success("Profile name updated successfully")
    } catch (err) {
      const message =
        err instanceof ApiRequestError
          ? err.message
          : "Failed to update profile."
      setProfileError(message)
      toast.error(message)
    } finally {
      setIsSavingProfile(false)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentPassword) {
      setPasswordError("Please enter your current password.")
      return
    }
    if (newPassword.length < 6) {
      setPasswordError("New password must be at least 6 characters.")
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.")
      return
    }

    setPasswordError(null)
    setIsSavingPassword(true)

    try {
      const result = await changePasswordApi({
        currentPassword,
        newPassword,
      })
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
      onDismissPasswordNotice?.()
      toast.success(result.message)
    } catch (err) {
      const message =
        err instanceof ApiRequestError
          ? err.message
          : "Failed to update password."
      setPasswordError(message)
      toast.error(message)
    } finally {
      setIsSavingPassword(false)
    }
  }

  const handleCopyGeneratedPassword = async () => {
    if (!generatedPasswordNotice) return
    try {
      await navigator.clipboard.writeText(generatedPasswordNotice)
      setCopiedGeneratedPassword(true)
      toast.success("Default password copied to clipboard")
      window.setTimeout(() => setCopiedGeneratedPassword(false), 2000)
    } catch {
      toast.error("Could not copy automatically. Please copy it manually.")
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {section === "profile" && (
        <Card className="hidden bg-surface md:block">
          <CardContent className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <Avatar className="size-12">
                {account.avatar && (
                  <AvatarImage src={account.avatar} alt={account.name} />
                )}
                <AvatarFallback className="bg-primary text-primary-foreground text-base font-semibold">
                  {account.name.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex items-center gap-2">
                  <h1 className="truncate text-lg font-semibold tracking-tight text-foreground">
                    {account.name}
                  </h1>
                  <Badge variant="secondary" className="gap-1">
                    <CheckCircle2Icon />
                    Verified
                  </Badge>
                </div>
                <p className="truncate text-sm text-muted-foreground">
                  {account.email}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button size="sm" onClick={onBackToStore}>
                <ShoppingBagIcon data-icon="inline-start" />
                Top-Up Store
              </Button>
              <Button variant="outline" size="sm" onClick={onSignOut}>
                <LogOutIcon data-icon="inline-start" />
                Sign Out
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {generatedPasswordNotice && (
        <Alert className="border-primary/40 bg-accent/40">
          <KeyRoundIcon className="text-primary" />
          <AlertTitle className="font-semibold text-foreground">
            Your Default Password Has Been Created
          </AlertTitle>
          <AlertDescription className="mt-1 flex flex-col gap-3">
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
              Since you signed up with Google, we generated a random 8-character
              default password so you can also sign in normally with your email{" "}
              <span className="font-medium text-foreground">{account.email}</span>.
              You can change this password whenever you want in Profile Settings.
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 rounded-lg border bg-background px-3 py-1.5 font-mono text-sm font-semibold tracking-wider text-foreground">
                <span>
                  {showGeneratedPassword ? generatedPasswordNotice : "••••••••"}
                </span>
                <button
                  type="button"
                  onClick={() => setShowGeneratedPassword((prev) => !prev)}
                  aria-label={
                    showGeneratedPassword
                      ? "Hide default password"
                      : "Show default password"
                  }
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  {showGeneratedPassword ? (
                    <EyeOffIcon className="size-3.5" />
                  ) : (
                    <EyeIcon className="size-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleCopyGeneratedPassword}
                  aria-label="Copy default password"
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  {copiedGeneratedPassword ? (
                    <CheckIcon className="size-3.5 text-primary" />
                  ) : (
                    <CopyIcon className="size-3.5" />
                  )}
                </button>
              </div>

              <Button
                type="button"
                size="sm"
                onClick={() => onSectionChange("profile")}
              >
                Change Password
              </Button>

              {onDismissPasswordNotice && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={onDismissPasswordNotice}
                >
                  Dismiss
                </Button>
              )}
            </div>
          </AlertDescription>
        </Alert>
      )}

      <div className="flex min-w-0 flex-col gap-6">
        {section === "overview" && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2.5">
                  <h1 className="text-lg font-semibold tracking-tight md:text-xl">
                    Account Overview
                  </h1>
                  <Badge variant="secondary" className="gap-1">
                    <CheckCircle2Icon />
                    Verified
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground sm:text-sm">
                  Track your Store Balance, top-up orders, and deposits.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Card className="justify-between">
                <CardHeader className="pb-1">
                  <CardDescription className="flex items-center justify-between gap-2">
                    <span>Store Balance</span>
                    <WalletIcon className="size-4 text-primary" />
                  </CardDescription>
                  <CardTitle className="text-2xl font-bold tabular-nums md:text-3xl">
                    {formatPrice(account.balance, currency)}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-2">
                  <Button
                    size="lg"
                    className="h-10 w-full"
                    onClick={() => {
                      setDepositError(null)
                      onSectionChange("deposit")
                    }}
                  >
                    <PlusIcon data-icon="inline-start" />
                    Deposit Balance
                  </Button>
                </CardContent>
              </Card>

              <Card className="justify-between">
                <CardHeader className="pb-1">
                  <CardDescription className="flex items-center justify-between gap-2">
                    <span>Total Orders</span>
                    <ArrowUpRightIcon className="size-4 text-muted-foreground" />
                  </CardDescription>
                  <CardTitle className="text-2xl font-bold tabular-nums md:text-3xl">
                    {purchaseTransactions.length}
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex items-center justify-between gap-2 pt-2">
                  <p className="text-xs text-muted-foreground tabular-nums">
                    Spent: {formatPrice(totalSpentUsd, currency)}
                  </p>
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => {
                      setFilter("purchase")
                      onSectionChange("transactions")
                    }}
                  >
                    Orders
                    <ArrowRightIcon data-icon="inline-end" />
                  </Button>
                </CardContent>
              </Card>

              <Card className="justify-between">
                <CardHeader className="pb-1">
                  <CardDescription className="flex items-center justify-between gap-2">
                    <span>Total Deposits</span>
                    <ArrowDownLeftIcon className="size-4 text-muted-foreground" />
                  </CardDescription>
                  <CardTitle className="text-2xl font-bold tabular-nums md:text-3xl">
                    {depositTransactions.length}
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex items-center justify-between gap-2 pt-2">
                  <p className="text-xs text-muted-foreground tabular-nums">
                    Added: {formatPrice(totalDepositedUsd, currency)}
                  </p>
                  <Button
                    variant="ghost"
                    size="xs"
                    onClick={() => {
                      setFilter("deposit")
                      onSectionChange("transactions")
                    }}
                  >
                    Deposits
                    <ArrowRightIcon data-icon="inline-end" />
                  </Button>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="flex flex-col gap-0.5">
                  <CardTitle>Activity Overview</CardTitle>
                  <CardDescription>
                    Weekly deposits vs. top-up spending ({currency})
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onSectionChange("transactions")}
                >
                  View History
                  <ArrowRightIcon data-icon="inline-end" />
                </Button>
              </CardHeader>
              <CardContent>
                <ChartContainer
                  config={OVERVIEW_CHART_CONFIG}
                  className="h-64 w-full md:h-72"
                >
                  <BarChart accessibilityLayer data={chartData} barGap={6}>
                    <CartesianGrid vertical={false} />
                    <XAxis
                      dataKey="day"
                      tickLine={false}
                      tickMargin={10}
                      axisLine={false}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      width={currency === "ARS" ? 56 : 36}
                    />
                    <ChartTooltip
                      cursor={false}
                      content={<ChartTooltipContent indicator="dashed" />}
                    />
                    <ChartLegend content={<ChartLegendContent />} />
                    <Bar
                      dataKey="deposits"
                      fill="var(--color-deposits)"
                      radius={4}
                      maxBarSize={26}
                    />
                    <Bar
                      dataKey="purchases"
                      fill="var(--color-purchases)"
                      radius={4}
                      maxBarSize={26}
                    />
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>
          </>
        )}

        {section === "transactions" && (
          <Card>
            <CardHeader className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex flex-col gap-1">
                <CardTitle>Transaction History</CardTitle>
                <CardDescription>
                  All Store Balance deposits and top-up orders across every payment
                  method.
                </CardDescription>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <ToggleGroup
                  type="single"
                  value={filter}
                  onValueChange={(value) => {
                    if (
                      value === "all" ||
                      value === "purchase" ||
                      value === "deposit"
                    ) {
                      setFilter(value)
                    }
                  }}
                  variant="outline"
                  size="sm"
                  spacing={0}
                >
                  <ToggleGroupItem value="all" className="px-3 text-xs">
                    All
                  </ToggleGroupItem>
                  <ToggleGroupItem value="purchase" className="px-3 text-xs">
                    Purchases
                  </ToggleGroupItem>
                  <ToggleGroupItem value="deposit" className="px-3 text-xs">
                    Deposits
                  </ToggleGroupItem>
                </ToggleGroup>

                <Button
                  size="sm"
                  onClick={() => {
                    setDepositError(null)
                    onSectionChange("deposit")
                  }}
                >
                  <PlusIcon data-icon="inline-start" />
                  Deposit
                </Button>
              </div>
            </CardHeader>

            <CardContent>
              {visibleTransactions.length === 0 ? (
                <Empty className="border py-10">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <ReceiptTextIcon />
                    </EmptyMedia>
                    <EmptyTitle>No transactions yet</EmptyTitle>
                    <EmptyDescription>
                      {filter === "purchase"
                        ? "Purchase Diamonds or a Membership in the store to see orders here."
                        : "Deposit funds into your Store Balance to see deposit records here."}
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Reference</TableHead>
                      <TableHead>Item</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead className="text-right">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visibleTransactions.map((tx) => (
                      <TableRow key={tx.id}>
                        <TableCell className="font-mono text-xs font-medium">
                          <div className="flex flex-col gap-0.5">
                            <span>{tx.id}</span>
                            <span className="font-sans text-[11px] font-normal text-muted-foreground">
                              {tx.createdAt}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            <span className="font-medium">{tx.title}</span>
                            <span className="text-xs text-muted-foreground">
                              {tx.details}
                            </span>
                            {tx.redeemCodes && tx.redeemCodes.length > 0 ? (
                              <div className="mt-0.5 flex flex-wrap gap-1.5">
                                {tx.redeemCodes.map((code) => (
                                  <button
                                    key={code}
                                    type="button"
                                    onClick={() => {
                                      void navigator.clipboard
                                        .writeText(code)
                                        .then(() => toast.success("Redeem code copied"))
                                        .catch(() => toast.error("Could not copy code"))
                                    }}
                                    className="inline-flex items-center gap-1 rounded border bg-muted/60 px-1.5 py-0.5 font-mono text-[11px] font-medium text-foreground transition-colors hover:bg-muted"
                                    title="Click to copy redeem code"
                                  >
                                    <span>{code}</span>
                                    <CopyIcon className="size-3 text-muted-foreground" />
                                  </button>
                                ))}
                              </div>
                            ) : (
                              tx.kind === "purchase" &&
                              (tx.codeStatus === "pending" ||
                                tx.codeStatus === "unavailable") && (
                                <div className="mt-0.5 flex flex-wrap items-center gap-2">
                                  <span className="text-[11px] text-amber-500">
                                    {tx.codeStatus === "unavailable"
                                      ? "PIN delivery pending"
                                      : "PIN generating..."}
                                  </span>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="xs"
                                    disabled={refreshingPinId === tx.id}
                                    onClick={() => void handleRefreshPin(tx.id)}
                                  >
                                    {refreshingPinId === tx.id ? (
                                      <Spinner data-icon="inline-start" />
                                    ) : (
                                      <RefreshCwIcon data-icon="inline-start" />
                                    )}
                                    Refresh PIN
                                  </Button>
                                </div>
                              )
                            )}
                          </div>
                        </TableCell>
                        <TableCell>{tx.methodName}</TableCell>
                        <TableCell className="font-semibold tabular-nums">
                          {tx.kind === "deposit" ? "+" : "-"}
                          {formatPrice(tx.amountUsd, currency)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex flex-col items-end gap-1.5">
                            <Badge
                              variant={
                                tx.status === "Failed"
                                  ? "destructive"
                                  : tx.status === "Pending"
                                    ? "outline"
                                    : "secondary"
                              }
                            >
                              {tx.status}
                            </Badge>
                            {tx.status === "Pending" &&
                              tx.gatewayOrderId && (
                                <div className="flex items-center gap-1.5">
                                  {tx.checkoutUrl && (
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="xs"
                                      asChild
                                    >
                                      <a
                                        href={tx.checkoutUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                      >
                                        Pay
                                      </a>
                                    </Button>
                                  )}
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="xs"
                                    disabled={verifyingOrderId === tx.gatewayOrderId}
                                    onClick={() =>
                                      void handleVerifyPendingTransaction(tx)
                                    }
                                  >
                                    {verifyingOrderId === tx.gatewayOrderId ? (
                                      <Spinner data-icon="inline-start" />
                                    ) : (
                                      <RefreshCwIcon data-icon="inline-start" />
                                    )}
                                    Verify Payment
                                  </Button>
                                </div>
                              )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        )}

        {section === "deposit" && (
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.25fr_0.75fr]">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <WalletIcon className="size-4 text-primary" />
                  Deposit Store Balance
                </CardTitle>
                <CardDescription>
                  Add funds to your FastEngine wallet for instant 1-tap checkouts.
                </CardDescription>
              </CardHeader>

              <form onSubmit={handleDepositSubmit}>
                <CardContent>
                  <FieldGroup className="gap-4">
                    <Field>
                      <FieldLabel>Quick Amount (USD)</FieldLabel>
                      <ToggleGroup
                        type="single"
                        value={
                          DEPOSIT_PRESETS.includes(depositAmount)
                            ? depositAmount
                            : ""
                        }
                        onValueChange={(value) => {
                          if (value) {
                            setDepositAmount(value)
                            setDepositError(null)
                          }
                        }}
                        variant="outline"
                        spacing={2}
                      >
                        {DEPOSIT_PRESETS.map((preset) => (
                          <ToggleGroupItem
                            key={preset}
                            value={preset}
                            className="h-9 flex-1 tabular-nums"
                          >
                            ${preset}
                          </ToggleGroupItem>
                        ))}
                      </ToggleGroup>
                    </Field>

                    <Field data-invalid={depositError ? true : undefined}>
                      <FieldLabel htmlFor="deposit-amount-input">
                        Custom Amount (USD)
                      </FieldLabel>
                      <Input
                        id="deposit-amount-input"
                        type="number"
                        min="1"
                        step="0.01"
                        value={depositAmount}
                        aria-invalid={depositError ? true : undefined}
                        className="h-10"
                        onChange={(e) => {
                          setDepositAmount(e.target.value)
                          if (depositError) setDepositError(null)
                        }}
                      />
                      <FieldDescription className="text-xs tabular-nums">
                        Equals {formatPrice(parsedDepositUsd, currency)}
                      </FieldDescription>
                      {depositError && <FieldError>{depositError}</FieldError>}
                    </Field>

                    <Field>
                      <FieldLabel>Deposit Method</FieldLabel>
                      <ToggleGroup
                        type="single"
                        value={depositMethod}
                        onValueChange={(value) => {
                          if (value === "Binance Pay") {
                            setDepositMethod(value)
                          }
                        }}
                        variant="outline"
                        spacing={2}
                      >
                        <ToggleGroupItem value="Binance Pay" className="h-9 flex-1">
                          Binance Pay
                        </ToggleGroupItem>
                      </ToggleGroup>
                    </Field>
                  </FieldGroup>
                </CardContent>

                <CardFooter className="mt-4">
                  <Button
                    type="submit"
                    size="lg"
                    disabled={isDepositing}
                    className="h-10 w-full"
                  >
                    {isDepositing && <Spinner data-icon="inline-start" />}
                    {isDepositing ? "Opening Binance Pay..." : "Pay with Binance Pay"}
                  </Button>
                </CardFooter>
              </form>
            </Card>

            <Card className="bg-surface">
              <CardHeader>
                <CardTitle className="text-sm font-semibold">
                  Deposit Summary
                </CardTitle>
                <CardDescription>
                  Instant credit with zero processing fees.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Current Balance</span>
                  <span className="font-medium tabular-nums">
                    {formatPrice(account.balance, currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Deposit Amount</span>
                  <span className="font-medium tabular-nums">
                    +{formatPrice(parsedDepositUsd, currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Method</span>
                  <span className="font-medium">{depositMethod}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Processing Fee</span>
                  <Badge variant="secondary">Free</Badge>
                </div>

                <Separator className="my-1" />

                <div className="flex items-center justify-between gap-2 text-base font-semibold">
                  <span>New Balance</span>
                  <span className="tabular-nums">
                    {formatPrice(account.balance + parsedDepositUsd, currency)}
                  </span>
                </div>
              </CardContent>
              <CardFooter className="text-xs text-muted-foreground">
                <ShieldCheckIcon className="mr-1.5 size-4 shrink-0 text-primary" />
                Balance is credited only after Binance Pay verifies your USDT payment.
              </CardFooter>
            </Card>
          </div>
        )}

        {section === "profile" && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Card className="flex flex-col">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UserCogIcon className="size-4 text-primary" />
                  Profile Details
                </CardTitle>
                <CardDescription>
                  Update your display name. Your email address cannot be changed.
                </CardDescription>
              </CardHeader>

              <form onSubmit={handleSaveProfile} className="flex flex-1 flex-col">
                <CardContent className="flex-1">
                  <FieldGroup className="gap-4">
                    <Field>
                      <FieldLabel htmlFor="profile-name">Full Name</FieldLabel>
                      <Input
                        id="profile-name"
                        className="h-10"
                        value={profileName}
                        onChange={(e) => {
                          setProfileName(e.target.value)
                          if (profileError) setProfileError(null)
                        }}
                      />
                    </Field>

                    <Field>
                      <FieldLabel htmlFor="profile-email">Email Address</FieldLabel>
                      <Input
                        id="profile-email"
                        type="email"
                        className="h-10 cursor-not-allowed opacity-75"
                        value={account.email}
                        disabled
                        readOnly
                      />
                      <FieldDescription className="text-xs">
                        Email is permanently linked to your account and cannot be updated.
                      </FieldDescription>
                    </Field>

                    {profileError && <FieldError>{profileError}</FieldError>}
                  </FieldGroup>
                </CardContent>

                <CardFooter className="mt-6">
                  <Button type="submit" disabled={isSavingProfile} className="h-9">
                    {isSavingProfile && <Spinner data-icon="inline-start" />}
                    {isSavingProfile ? "Saving..." : "Save Profile"}
                  </Button>
                </CardFooter>
              </form>
            </Card>

            <Card className="flex flex-col">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <KeyRoundIcon className="size-4 text-primary" />
                  Change Password
                </CardTitle>
                <CardDescription>
                  Choose a strong password with at least 6 characters.
                </CardDescription>
              </CardHeader>

              <form onSubmit={handleChangePassword} className="flex flex-1 flex-col">
                <CardContent className="flex-1">
                  <FieldGroup className="gap-4">
                    <Field>
                      <FieldLabel htmlFor="current-password">
                        Current Password
                      </FieldLabel>
                      <Input
                        id="current-password"
                        type="password"
                        placeholder="••••••••"
                        className="h-10"
                        value={currentPassword}
                        onChange={(e) => {
                          setCurrentPassword(e.target.value)
                          if (passwordError) setPasswordError(null)
                        }}
                      />
                    </Field>

                    <Field>
                      <FieldLabel htmlFor="new-password">New Password</FieldLabel>
                      <Input
                        id="new-password"
                        type="password"
                        placeholder="••••••••"
                        className="h-10"
                        value={newPassword}
                        onChange={(e) => {
                          setNewPassword(e.target.value)
                          if (passwordError) setPasswordError(null)
                        }}
                      />
                    </Field>

                    <Field>
                      <FieldLabel htmlFor="confirm-password">
                        Confirm New Password
                      </FieldLabel>
                      <Input
                        id="confirm-password"
                        type="password"
                        placeholder="••••••••"
                        className="h-10"
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value)
                          if (passwordError) setPasswordError(null)
                        }}
                      />
                    </Field>

                    {passwordError && <FieldError>{passwordError}</FieldError>}
                  </FieldGroup>
                </CardContent>

                <CardFooter className="mt-6">
                  <Button type="submit" disabled={isSavingPassword} className="h-9">
                    {isSavingPassword && <Spinner data-icon="inline-start" />}
                    {isSavingPassword ? "Updating..." : "Update Password"}
                  </Button>
                </CardFooter>
              </form>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
