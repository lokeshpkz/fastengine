import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import {
  DashboardMenuBody,
  DashboardView,
  type DashboardSection,
} from "@/components/dashboard/dashboard-view"
import { AmountSection } from "@/components/topup/amount-section"
import { AuthDialog } from "@/components/topup/auth-dialog"
import { CheckoutSummary } from "@/components/topup/checkout-summary"
import { Footer } from "@/components/topup/footer"
import { HeroBanner } from "@/components/topup/hero-banner"
import { LoginSection } from "@/components/topup/login-section"
import { Navbar } from "@/components/topup/navbar"
import { PaymentSection } from "@/components/topup/payment-section"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  DIAMOND_PACKAGES,
  PAYMENT_METHODS,
  SPECIAL_DEALS,
  VOUCHER_PACKAGES,
  formatPrice,
  type CurrencyCode,
  type GameServer,
  type HelpDocKey,
  type PaymentMethod,
  type PlayerSession,
  type SpecialDeal,
  type StoreAccount,
  type TopUpPackage,
  type TopUpSelection,
  type TransactionRecord,
  type VoucherPackage,
  type WeeklyChartPoint,
} from "@/data/topup-data"
import {
  clearAuthToken,
  consumeGooglePasswordNoticeApi,
  depositWalletApi,
  fetchCatalogApi,
  fetchMeApi,
  fetchOrderHistoryApi,
  fetchWalletOverviewApi,
  getAuthToken,
  refreshOrderApi,
  setAuthToken,
  setUnauthorizedHandler,
  updateProfileApi,
  verifyDepositApi,
  verifyOrderApi,
} from "@/lib/api"
import { openBinancePayCheckout } from "@/lib/binance-pay"

type AppView = "store" | "dashboard"

export function App() {
  const [account, setAccount] = useState<StoreAccount | null>(null)
  const [view, setView] = useState<AppView>("store")
  const [dashboardSection, setDashboardSection] =
    useState<DashboardSection>("overview")
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [currency, setCurrency] = useState<CurrencyCode>("USD")
  const [authOpen, setAuthOpen] = useState(false)
  const [activeDoc, setActiveDoc] = useState<HelpDocKey | null>(null)
  const [player, setPlayer] = useState<PlayerSession | null>(null)
  const [selectedServer, setSelectedServer] = useState<GameServer>("LATAM")

  const [packages, setPackages] = useState<TopUpPackage[]>(DIAMOND_PACKAGES)
  const [specialDeals, setSpecialDeals] = useState<SpecialDeal[]>(SPECIAL_DEALS)
  const [vouchers, setVouchers] = useState<VoucherPackage[]>(VOUCHER_PACKAGES)
  const [paymentMethods, setPaymentMethods] =
    useState<PaymentMethod[]>(PAYMENT_METHODS)

  const [transactions, setTransactions] = useState<TransactionRecord[]>([])
  const [weeklyChart, setWeeklyChart] = useState<WeeklyChartPoint[]>([])
  const [generatedPasswordNotice, setGeneratedPasswordNotice] = useState<
    string | null
  >(null)
  const [selectedItem, setSelectedItem] = useState<TopUpSelection | null>(
    DIAMOND_PACKAGES[0]
  )
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(
    PAYMENT_METHODS[0]
  )
  const [resumedOrder, setResumedOrder] = useState<TransactionRecord | null>(null)

  const playerInputRef = useRef<HTMLInputElement | null>(null)
  const selectedServerRef = useRef<GameServer>(selectedServer)
  const accountIdRef = useRef<string | null>(account?.id ?? null)
  const currencyRef = useRef<CurrencyCode>(currency)
  const autoResumedPurchaseRef = useRef<string | null>(null)
  const autoResumedDepositRef = useRef<string | null>(null)

  useEffect(() => {
    selectedServerRef.current = selectedServer
    accountIdRef.current = account?.id ?? null
    currencyRef.current = currency
  }, [selectedServer, account?.id, currency])

  const refreshDashboardData = useCallback(
    async (activeCurrency: CurrencyCode) => {
      const [overview, history] = await Promise.all([
        fetchWalletOverviewApi(activeCurrency),
        fetchOrderHistoryApi("all"),
      ])
      setWeeklyChart(overview.weeklyChart)
      setTransactions(history)
      setAccount((prev) =>
        prev ? { ...prev, balance: overview.balanceUsd } : prev
      )
    },
    []
  )

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setAccount(null)
      setTransactions([])
      setWeeklyChart([])
      setGeneratedPasswordNotice(null)
      setMobileMenuOpen(false)
      setView("store")
      window.location.hash = "#/"
      toast.error("Session expired. Please sign in again.")
    })

    return () => setUnauthorizedHandler(null)
  }, [])

  // Hydrate catalog from backend when currency changes.
  useEffect(() => {
    let cancelled = false

    fetchCatalogApi(currency)
      .then((catalog) => {
        if (cancelled) return
        setPackages(catalog.packages)
        setSpecialDeals(catalog.specialDeals)
        setVouchers(catalog.vouchers)
        setPaymentMethods(catalog.paymentMethods)

        setSelectedItem((prev) => {
          const activeServer = selectedServerRef.current
          if (!prev) {
            return (
              catalog.packages.find((p) => p.server === activeServer) ??
              catalog.packages[0] ??
              null
            )
          }
          return (
            catalog.packages.find((p) => p.id === prev.id) ??
            catalog.specialDeals.find((d) => d.id === prev.id) ??
            catalog.vouchers.find((v) => v.id === prev.id) ??
            catalog.packages.find((p) => p.server === activeServer) ??
            catalog.packages[0] ??
            null
          )
        })

        setSelectedMethod((prev) => {
          if (!prev) return catalog.paymentMethods[0] ?? null
          return (
            catalog.paymentMethods.find((m) => m.id === prev.id) ??
            catalog.paymentMethods[0] ??
            null
          )
        })
      })
      .catch(() => {
        // Keep bundled catalog fallback silently if API is temporarily unreachable.
      })

    return () => {
      cancelled = true
    }
  }, [currency])

  // Handle Google OAuth callback hash or restore persisted JWT session on mount.
  useEffect(() => {
    let cancelled = false

    const bootstrapSession = async () => {
      const rawHash = window.location.hash

      if (rawHash.startsWith("#/auth/callback")) {
        const queryPart = rawHash.split("?")[1] ?? ""
        const params = new URLSearchParams(queryPart)
        const token = params.get("token")
        const isNewUser = params.get("isNewUser") === "true"
        const noticeCode = params.get("notice")

        // Strip sensitive token and one-time notice code from address bar immediately.
        window.history.replaceState(
          null,
          "",
          token ? "#/dashboard" : "#/"
        )

        if (!token) {
          toast.error("Google authentication did not return a session token.")
          return
        }

        setAuthToken(token)
        try {
          const user = await fetchMeApi()
          if (cancelled) return
          setAccount(user)
          setDashboardSection("overview")
          setView("dashboard")

          if (noticeCode) {
            try {
              const notice = await consumeGooglePasswordNoticeApi(noticeCode)
              if (!cancelled) {
                setGeneratedPasswordNotice(notice.defaultPassword)
              }
            } catch {
              // Ignore expired or already-consumed notice silently.
            }
          }

          toast.success(
            isNewUser
              ? `Account created! Welcome, ${user.name}`
              : `Signed in with Google as ${user.name}`
          )
        } catch {
          clearAuthToken()
          if (!cancelled) {
            setView("store")
            window.history.replaceState(null, "", "#/")
            toast.error("Unable to verify Google login session.")
          }
        }
        return
      }

      const hashQueryIndex = rawHash.indexOf("?")
      if (hashQueryIndex !== -1) {
        const params = new URLSearchParams(rawHash.slice(hashQueryIndex + 1))
        const authError = params.get("authError")
        if (authError) {
          window.history.replaceState(null, "", "#/")
          toast.error(authError)
        }
      }

      const existingToken = getAuthToken()
      if (!existingToken) return

      try {
        const user = await fetchMeApi()
        if (cancelled) return
        setAccount(user)
        if (window.location.hash === "#/dashboard") {
          setView("dashboard")
        }
      } catch {
        clearAuthToken()
      }
    }

    void bootstrapSession()

    return () => {
      cancelled = true
    }
  }, [])

  const accountId = account?.id

  // Keep dashboard overview, chart, and transaction history synced with MongoDB.
  useEffect(() => {
    if (!accountId) {
      return
    }

    let cancelled = false
    Promise.all([
      fetchWalletOverviewApi(currency),
      fetchOrderHistoryApi("all"),
    ])
      .then(([overview, history]) => {
        if (cancelled) return
        setWeeklyChart(overview.weeklyChart)
        setTransactions(history)
        setAccount((prev) =>
          prev ? { ...prev, balance: overview.balanceUsd } : prev
        )
      })
      .catch(() => {
        // Error handler already cleans up on 401; ignore transient failures.
      })

    try {
      const searchParams = new URLSearchParams(window.location.search)
      const returnedDepositOrderId =
        searchParams.get("order_id") ||
        window.sessionStorage.getItem("pending_binance_deposit_order_id")

      if (returnedDepositOrderId) {
        verifyDepositApi(returnedDepositOrderId)
          .then((result) => {
            if (cancelled) return
            if (result.status !== "Pending") {
              window.sessionStorage.removeItem("pending_binance_deposit_order_id")
            }
            if (result.verified) {
              setAccount((prev) =>
                prev ? { ...prev, balance: result.balance } : prev
              )
              toast.success(
                `Binance Pay confirmed! Balance updated to ${formatPrice(result.balance, currency)}`
              )
              return refreshDashboardData(currency)
            }

            if (
              result.status === "Pending" &&
              autoResumedDepositRef.current !== returnedDepositOrderId
            ) {
              autoResumedDepositRef.current = returnedDepositOrderId
              setView("dashboard")
              setDashboardSection("transactions")
              if (window.location.hash !== "#/dashboard") {
                window.location.hash = "#/dashboard"
              }

              void openBinancePayCheckout({
                orderId: returnedDepositOrderId,
                checkoutUrl: result.transaction.checkoutUrl,
                onPaid: async () => {
                  try {
                    const paid = await verifyDepositApi(returnedDepositOrderId)
                    if (paid.status !== "Pending") {
                      window.sessionStorage.removeItem(
                        "pending_binance_deposit_order_id"
                      )
                    }
                    if (paid.verified) {
                      setAccount((prev) =>
                        prev ? { ...prev, balance: paid.balance } : prev
                      )
                      toast.success(
                        `Binance Pay confirmed! Balance updated to ${formatPrice(paid.balance, currencyRef.current)}`
                      )
                      await refreshDashboardData(currencyRef.current)
                    }
                  } catch {
                    toast.error("Unable to verify Binance Pay deposit right now.")
                  }
                },
                onClose: () => {
                  window.sessionStorage.removeItem(
                    "pending_binance_deposit_order_id"
                  )
                  window.setTimeout(() => {
                    void verifyDepositApi(returnedDepositOrderId)
                      .then(() => refreshDashboardData(currencyRef.current))
                      .catch(() => {})
                  }, 350)
                },
              })
            }
            return undefined
          })
          .catch(() => {
            // Keep pending transaction in history so user can retry verification manually.
          })
      }
    } catch {
      // Ignore storage access errors.
    }

    return () => {
      cancelled = true
    }
  }, [accountId, currency, refreshDashboardData])

  // Auto-resume pending Binance Pay storefront purchase after page refresh (guest or logged-in).
  useEffect(() => {
    let cancelled = false

    try {
      const pendingOrderId = window.sessionStorage.getItem(
        "pending_binance_purchase_order_id"
      )
      if (!pendingOrderId) return

      verifyOrderApi(pendingOrderId)
        .then((result) => {
          if (cancelled) return

          if (result.status !== "Pending") {
            window.sessionStorage.removeItem("pending_binance_purchase_order_id")
            setResumedOrder(result.order)
            setTransactions((prev) =>
              prev.map((tx) => (tx.id === result.order.id ? result.order : tx))
            )
            if (result.verified) {
              toast.success("Binance Pay order confirmed!")
              if (accountIdRef.current) {
                void refreshDashboardData(currencyRef.current)
              }
            }
            return
          }

          const gatewayOrderId = result.order.gatewayOrderId || pendingOrderId
          if (autoResumedPurchaseRef.current === gatewayOrderId) return
          autoResumedPurchaseRef.current = gatewayOrderId

          setView("store")
          if (window.location.hash === "#/dashboard") {
            window.location.hash = "#/"
          }
          setResumedOrder(result.order)

          void openBinancePayCheckout({
            orderId: gatewayOrderId,
            checkoutUrl: result.order.checkoutUrl,
            onPaid: async () => {
              try {
                const paid = await verifyOrderApi(gatewayOrderId)
                if (paid.status !== "Pending") {
                  window.sessionStorage.removeItem(
                    "pending_binance_purchase_order_id"
                  )
                }
                setResumedOrder(paid.order)
                setTransactions((prev) =>
                  prev.map((tx) => (tx.id === paid.order.id ? paid.order : tx))
                )
                if (paid.verified) {
                  toast.success("Binance Pay order confirmed!")
                  if (accountIdRef.current) {
                    await refreshDashboardData(currencyRef.current)
                  }
                }
              } catch {
                toast.error("Unable to verify Binance Pay payment right now.")
              }
            },
            onClose: () => {
              window.sessionStorage.removeItem("pending_binance_purchase_order_id")
              window.setTimeout(() => {
                void verifyOrderApi(gatewayOrderId)
                  .then((synced) => {
                    if (synced.status !== "Pending") {
                      window.sessionStorage.removeItem(
                        "pending_binance_purchase_order_id"
                      )
                    }
                    setResumedOrder(synced.order)
                    setTransactions((prev) =>
                      prev.map((tx) =>
                        tx.id === synced.order.id ? synced.order : tx
                      )
                    )
                  })
                  .catch(() => {})
              }, 350)
            },
          })
        })
        .catch(() => {
          // Keep order verifiable in Dashboard Transactions.
        })
    } catch {
      // Ignore storage access errors.
    }

    return () => {
      cancelled = true
    }
  }, [refreshDashboardData])

  const navigateTo = (nextView: AppView) => {
    if (nextView === "dashboard" && !account) {
      setAuthOpen(true)
      return
    }
    setView(nextView)
    window.location.hash = nextView === "dashboard" ? "#/dashboard" : "#/"
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  useEffect(() => {
    const handleHashChange = () => {
      const wantsDashboard = window.location.hash === "#/dashboard"
      if (wantsDashboard && (account || getAuthToken())) {
        setView("dashboard")
      } else if (!window.location.hash.startsWith("#/auth/callback")) {
        setView("store")
      }
    }
    window.addEventListener("hashchange", handleHashChange)
    return () => window.removeEventListener("hashchange", handleHashChange)
  }, [account])

  const focusPlayerLogin = () => {
    playerInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
    window.setTimeout(() => {
      playerInputRef.current?.focus()
    }, 200)
  }

  const handleAuthenticated = (nextAccount: StoreAccount) => {
    setAccount(nextAccount)
    setDashboardSection("overview")
    setView("dashboard")
    window.location.hash = "#/dashboard"
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const handleSignOut = () => {
    clearAuthToken()
    setAccount(null)
    setTransactions([])
    setWeeklyChart([])
    setGeneratedPasswordNotice(null)
    setMobileMenuOpen(false)
    setView("store")
    window.location.hash = "#/"
    toast.success("Signed out")
  }

  const handleDeposit = async (
    amountUsd: number,
    methodName: "Binance Pay"
  ) => {
    const result = await depositWalletApi({
      amountUsd,
      methodName,
      currency,
    })

    setTransactions((prev) => [result.transaction, ...prev])
    return {
      orderId: result.orderId,
      checkoutUrl: result.checkoutUrl,
      transaction: result.transaction,
    }
  }

  const handleVerifyDeposit = async (orderId: string) => {
    const result = await verifyDepositApi(orderId)
    setTransactions((prev) =>
      prev.map((tx) =>
        tx.id === result.transaction.id || tx.gatewayOrderId === orderId
          ? result.transaction
          : tx
      )
    )

    if (result.verified) {
      setAccount((prev) =>
        prev ? { ...prev, balance: result.balance } : prev
      )
      void refreshDashboardData(currency)
    }

    return {
      verified: result.verified,
      status: result.status,
      balance: result.balance,
    }
  }

  const handleUpdateProfile = async (updates: { name: string }) => {
    const updatedUser = await updateProfileApi(updates)
    setAccount(updatedUser)
  }

  const handlePlayerVerified = (verifiedPlayer: PlayerSession) => {
    setPlayer(verifiedPlayer)
    const detectedServer = verifiedPlayer.server
    setSelectedServer(detectedServer)
    if (selectedItem && selectedItem.kind !== "voucher" && selectedItem.server !== detectedServer) {
      const nextDefault =
        packages.find((p) => p.server === detectedServer) ??
        specialDeals.find((d) => d.server === detectedServer) ??
        null
      if (nextDefault) {
        setSelectedItem(nextDefault)
      }
    }
  }

  const handleOrderComplete = ({
    order,
    updatedBalance,
  }: {
    order: TransactionRecord
    updatedBalance: number | null
  }) => {
    if (updatedBalance !== null) {
      setAccount((prev) =>
        prev ? { ...prev, balance: updatedBalance } : prev
      )
    }

    if (account) {
      setTransactions((prev) => [order, ...prev])
      void refreshDashboardData(currency)
    }
  }

  const handleOrderUpdated = (updatedOrder: TransactionRecord) => {
    setTransactions((prev) =>
      prev.map((tx) => (tx.id === updatedOrder.id ? updatedOrder : tx))
    )
    if (account) {
      void refreshDashboardData(currency)
    }
  }

  const handleVerifyOrder = async (orderId: string) => {
    const result = await verifyOrderApi(orderId)
    handleOrderUpdated(result.order)
    return result
  }

  const handleRefreshOrder = async (referenceId: string) => {
    const updated = await refreshOrderApi(referenceId)
    handleOrderUpdated(updated)
    return updated
  }

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <Navbar
        account={account}
        view={view}
        dashboardSection={dashboardSection}
        onDashboardSectionChange={setDashboardSection}
        currency={currency}
        onCurrencyChange={setCurrency}
        onNavigate={navigateTo}
        onOpenAuth={() => setAuthOpen(true)}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
      />

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-8 px-4 pt-6 sm:px-6 sm:pt-8">
        {view === "dashboard" && account ? (
          <DashboardView
            key={account.id ?? account.email}
            account={account}
            currency={currency}
            section={dashboardSection}
            onSectionChange={setDashboardSection}
            transactions={transactions}
            weeklyChart={weeklyChart}
            generatedPasswordNotice={generatedPasswordNotice}
            onDismissPasswordNotice={() => setGeneratedPasswordNotice(null)}
            onBackToStore={() => navigateTo("store")}
            onSignOut={handleSignOut}
            onDeposit={handleDeposit}
            onVerifyDeposit={handleVerifyDeposit}
            onVerifyOrder={handleVerifyOrder}
            onRefreshOrder={handleRefreshOrder}
            onUpdateProfile={handleUpdateProfile}
          />
        ) : (
          <>
            <HeroBanner />

            <LoginSection
              player={player}
              inputRef={playerInputRef}
              onLogin={handlePlayerVerified}
              onLogout={() => {
                setPlayer(null)
                setSelectedServer("LATAM")
                if (selectedItem && selectedItem.kind !== "voucher" && selectedItem.server !== "LATAM") {
                  const defaultLatam = packages.find((p) => p.server === "LATAM") ?? null
                  if (defaultLatam) setSelectedItem(defaultLatam)
                }
              }}
            />

            <AmountSection
              selected={selectedItem}
              selectedServer={selectedServer}
              onSelect={setSelectedItem}
              currency={currency}
              packages={packages}
              deals={specialDeals}
              vouchers={vouchers}
            />

            <PaymentSection
              selectedMethod={selectedMethod}
              onSelectMethod={setSelectedMethod}
              selectedItem={selectedItem}
              currency={currency}
              methods={paymentMethods}
            />

            <CheckoutSummary
              account={account}
              player={player}
              selectedItem={selectedItem}
              selectedMethod={selectedMethod}
              currency={currency}
              resumedOrder={resumedOrder}
              onClearResumedOrder={() => setResumedOrder(null)}
              onRequireLogin={focusPlayerLogin}
              onOpenAuth={() => setAuthOpen(true)}
              onGoToDashboard={() => {
                setDashboardSection("deposit")
                navigateTo("dashboard")
              }}
              onOrderComplete={handleOrderComplete}
              onOrderUpdated={handleOrderUpdated}
              onResetOrder={() =>
                setSelectedItem(
                  packages.find((p) => p.server === selectedServer) ??
                    packages[0] ??
                    null
                )
              }
            />
          </>
        )}

        <Footer activeDoc={activeDoc} onSelectDoc={setActiveDoc} />
      </main>

      {account && (
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetContent side="left" className="w-72 p-0">
            <SheetHeader className="border-b px-4 py-4">
              <div className="flex items-center gap-3 pr-6">
                <Avatar className="size-9 shrink-0">
                  {account.avatar && (
                    <AvatarImage src={account.avatar} alt={account.name} />
                  )}
                  <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
                    {account.name.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex min-w-0 flex-col gap-0.5 text-left">
                  <SheetTitle className="truncate text-sm">
                    {account.name}
                  </SheetTitle>
                  <SheetDescription className="truncate text-xs">
                    {account.email}
                  </SheetDescription>
                </div>
              </div>
            </SheetHeader>

            <div className="p-4">
              <DashboardMenuBody
                activeSection={dashboardSection}
                isDashboardActive={view === "dashboard"}
                onSelectSection={(nextSection) => {
                  setDashboardSection(nextSection)
                  setMobileMenuOpen(false)
                  navigateTo("dashboard")
                }}
                onBackToStore={() => {
                  setMobileMenuOpen(false)
                  navigateTo("store")
                }}
                onSignOut={handleSignOut}
              />
            </div>
          </SheetContent>
        </Sheet>
      )}

      <AuthDialog
        open={authOpen}
        onOpenChange={setAuthOpen}
        onAuthenticated={handleAuthenticated}
        onOpenHelp={() => setActiveDoc("help")}
      />
    </div>
  )
}

export default App
