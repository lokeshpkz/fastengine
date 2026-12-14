import { useState } from "react"
import { CheckIcon, ChevronDownIcon, GlobeIcon, InfoIcon } from "lucide-react"

import { StepHeading } from "@/components/topup/step-heading"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"
import {
  DIAMOND_PACKAGES,
  SPECIAL_DEALS,
  VOUCHER_PACKAGES,
  formatPrice,
  type CurrencyCode,
  type GameServer,
  type SpecialDeal,
  type TopUpPackage,
  type TopUpSelection,
  type VoucherPackage,
} from "@/data/topup-data"
import { cn } from "@/lib/utils"

type AmountSectionProps = {
  selected: TopUpSelection | null
  selectedServer: GameServer
  onSelect: (item: TopUpSelection) => void
  currency: CurrencyCode
  packages?: TopUpPackage[]
  deals?: SpecialDeal[]
  vouchers?: VoucherPackage[]
}

export function AmountSection({
  selected,
  selectedServer,
  onSelect,
  currency,
  packages = DIAMOND_PACKAGES,
  deals = SPECIAL_DEALS,
  vouchers = VOUCHER_PACKAGES,
}: AmountSectionProps) {
  const [infoDeal, setInfoDeal] = useState<SpecialDeal | null>(null)
  const [voucherRegion, setVoucherRegion] = useState<"GLOBAL" | "BR">("GLOBAL")

  const activeTab: "purchase" | "redeem" =
    selected?.kind === "voucher" ? "redeem" : "purchase"

  const serverPackages = packages.filter((pkg) => pkg.server === selectedServer)
  const serverDeals = deals.filter((deal) => deal.server === selectedServer)
  const visibleVouchers = vouchers.filter((voucher) => voucher.server === voucherRegion)

  const handleTabChange = (nextTab: "purchase" | "redeem") => {
    if (nextTab === "purchase" && activeTab !== "purchase") {
      const fallbackPkg = serverPackages[0] ?? serverDeals[0]
      if (fallbackPkg) onSelect(fallbackPkg)
    } else if (nextTab === "redeem" && activeTab !== "redeem") {
      const fallbackVoucher = visibleVouchers[0] ?? vouchers[0]
      if (fallbackVoucher) onSelect(fallbackVoucher)
    }
  }

  const handleVoucherRegionChange = (nextRegion: "GLOBAL" | "BR") => {
    setVoucherRegion(nextRegion)
    const nextVoucher = vouchers.find((v) => v.server === nextRegion)
    if (nextVoucher) {
      onSelect(nextVoucher)
    }
  }

  return (
    <section aria-labelledby="step-amount-heading" className="flex flex-col gap-4">
      <div id="step-amount-heading">
        <StepHeading step={2} title="Top-up Amount" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2" role="tablist" aria-label="Top-up mode">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "purchase"}
            onClick={() => handleTabChange("purchase")}
            className={cn(
              "rounded-full border px-4 py-1.5 text-xs font-medium transition-all sm:text-sm",
              activeTab === "purchase"
                ? "border-primary bg-accent/60 text-primary"
                : "border-border bg-card text-muted-foreground hover:border-foreground/25 hover:text-foreground"
            )}
          >
            Purchase
          </button>

          {vouchers.length > 0 && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "redeem"}
              onClick={() => handleTabChange("redeem")}
              className={cn(
                "rounded-full border px-4 py-1.5 text-xs font-medium transition-all sm:text-sm",
                activeTab === "redeem"
                  ? "border-primary bg-accent/60 text-primary"
                  : "border-border bg-card text-muted-foreground hover:border-foreground/25 hover:text-foreground"
              )}
            >
              Redeem
            </button>
          )}
        </div>

        {activeTab === "redeem" && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 rounded-full px-3 text-xs font-medium"
                aria-label="Select voucher region"
              >
                <GlobeIcon data-icon="inline-start" />
                <span>{voucherRegion === "BR" ? "Brazil" : "Global"}</span>
                <ChevronDownIcon data-icon="inline-end" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Region</DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup
                value={voucherRegion}
                onValueChange={(value) => {
                  if (value === "GLOBAL" || value === "BR") {
                    handleVoucherRegionChange(value)
                  }
                }}
              >
                <DropdownMenuRadioItem value="GLOBAL">
                  <span className="font-medium">Global</span>
                  <span className="ml-auto text-xs text-muted-foreground">
                    USD PIN
                  </span>
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="BR">
                  <span className="font-medium">Brazil</span>
                  <span className="ml-auto text-xs text-muted-foreground">
                    BR PIN
                  </span>
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {activeTab === "purchase" ? (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 md:grid-cols-4 lg:grid-cols-6">
            {serverPackages.map((pkg) => {
              const isSelected = selected?.id === pkg.id

              return (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => onSelect(pkg)}
                  aria-pressed={isSelected}
                  className={cn(
                    "group relative flex flex-col items-center justify-center gap-1 rounded-xl border bg-card px-2 py-3 text-center transition-all hover:border-foreground/25 hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:gap-1.5 sm:px-3 sm:py-4",
                    isSelected &&
                      "border-primary bg-accent/60 ring-2 ring-primary/20 hover:border-primary"
                  )}
                >
                  {isSelected && (
                    <span className="absolute -top-1.5 -right-1.5 flex size-4.5 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-background">
                      <CheckIcon className="size-2.5" />
                    </span>
                  )}

                  <div className="flex items-center gap-1 sm:gap-1.5">
                    <img
                      src="/img/point.png"
                      alt=""
                      aria-hidden="true"
                      className="size-4 shrink-0 object-contain sm:size-5"
                    />
                    <span className="text-[13px] font-semibold tracking-tight text-foreground tabular-nums sm:text-base">
                      {pkg.amount.toLocaleString()}
                    </span>
                  </div>

                  <span className="text-xs font-medium text-muted-foreground tabular-nums">
                    {formatPrice(pkg.price, currency)}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <h3 className="shrink-0 text-sm font-medium text-muted-foreground">
                Special Deals
              </h3>
              <Separator className="flex-1" />
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
              {serverDeals.map((deal) => {
                const isSelected = selected?.id === deal.id

                return (
                  <div
                    key={deal.id}
                    className={cn(
                      "relative flex flex-col overflow-hidden rounded-xl border bg-card p-2 transition-all hover:border-foreground/25 sm:p-2.5",
                      isSelected &&
                        "border-primary bg-accent/50 ring-2 ring-primary/20 hover:border-primary"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => onSelect(deal)}
                      aria-pressed={isSelected}
                      className="group flex flex-col gap-2 text-left outline-none sm:gap-2.5"
                    >
                      <div className="flex h-20 w-full items-center justify-center overflow-hidden rounded-lg bg-muted/40 p-1.5 sm:h-28 sm:p-2">
                        <img
                          src={deal.image}
                          alt={deal.title}
                          className="max-h-full w-auto object-contain transition-transform duration-200 group-hover:scale-105"
                        />
                      </div>

                      <div className="flex flex-col gap-0.5 px-1 pt-0.5">
                        <span className="text-xs leading-snug font-semibold text-foreground sm:text-sm">
                          {deal.title}
                        </span>
                        <span className="pr-6 text-[11px] font-medium text-muted-foreground tabular-nums sm:text-xs">
                          {formatPrice(deal.price, currency)} · {deal.durationDays}d
                        </span>
                      </div>
                    </button>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`${deal.title} details`}
                      className="absolute right-2 bottom-2.5 text-muted-foreground hover:text-foreground sm:right-2.5 sm:bottom-3"
                      onClick={() => setInfoDeal(deal)}
                    >
                      <InfoIcon />
                    </Button>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 sm:gap-3">
          {visibleVouchers.map((voucher) => {
            const isSelected = selected?.id === voucher.id

            return (
              <button
                key={voucher.id}
                type="button"
                onClick={() => onSelect(voucher)}
                aria-pressed={isSelected}
                className={cn(
                  "group relative flex flex-col justify-between gap-2 rounded-xl border bg-card p-3 text-left transition-all hover:border-foreground/25 hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  isSelected &&
                    "border-primary bg-accent/60 ring-2 ring-primary/20 hover:border-primary"
                )}
              >
                {isSelected && (
                  <span className="absolute -top-1.5 -right-1.5 flex size-4.5 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-background">
                    <CheckIcon className="size-2.5" />
                  </span>
                )}

                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <img
                      src="/img/point.png"
                      alt=""
                      aria-hidden="true"
                      className="size-4 shrink-0 object-contain"
                    />
                    <span className="text-sm font-semibold text-foreground tabular-nums">
                      {voucher.amount.toLocaleString()}
                    </span>
                  </div>
                  <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                    {voucher.badge || voucher.server}
                  </Badge>
                </div>

                <div className="flex flex-col gap-0.5">
                  <span className="line-clamp-1 text-xs font-medium text-foreground">
                    {voucher.label}
                  </span>
                  <span className="text-xs font-semibold text-primary tabular-nums">
                    {formatPrice(voucher.price, currency)}
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      )}

      <Dialog open={!!infoDeal} onOpenChange={(open) => !open && setInfoDeal(null)}>
        <DialogContent className="sm:max-w-md">
          {infoDeal && (
            <>
              <DialogHeader>
                <DialogTitle>{infoDeal.title}</DialogTitle>
                <DialogDescription>
                  {infoDeal.subtitle} · {formatPrice(infoDeal.price, currency)} for{" "}
                  {infoDeal.durationDays} days
                </DialogDescription>
              </DialogHeader>

              <div className="flex flex-col gap-3">
                <div className="flex h-32 w-full items-center justify-center overflow-hidden rounded-lg bg-muted/40 p-3">
                  <img
                    src={infoDeal.image}
                    alt={infoDeal.title}
                    className="max-h-full w-auto object-contain"
                  />
                </div>
                <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
                  {infoDeal.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-2">
                      <CheckIcon className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  onClick={() => {
                    onSelect(infoDeal)
                    setInfoDeal(null)
                  }}
                >
                  Select {infoDeal.title}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}
