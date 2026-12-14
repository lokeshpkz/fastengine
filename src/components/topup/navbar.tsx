import { ChevronDownIcon, GlobeIcon, MenuIcon, UserIcon } from "lucide-react"

import {
  MENU_ITEMS,
  type DashboardSection,
} from "@/components/dashboard/dashboard-view"
import { BrandLogoMark } from "@/components/brand-icons"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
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
import type { CurrencyCode, StoreAccount } from "@/data/topup-data"
import { cn } from "@/lib/utils"

type NavbarProps = {
  account: StoreAccount | null
  view: "store" | "dashboard"
  dashboardSection: DashboardSection
  onDashboardSectionChange: (section: DashboardSection) => void
  currency: CurrencyCode
  onCurrencyChange: (currency: CurrencyCode) => void
  onNavigate: (view: "store" | "dashboard") => void
  onOpenAuth: () => void
  onOpenMobileMenu: () => void
}

export function Navbar({
  account,
  view,
  dashboardSection,
  onDashboardSectionChange,
  currency,
  onCurrencyChange,
  onNavigate,
  onOpenAuth,
  onOpenMobileMenu,
}: NavbarProps) {
  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b bg-background/90 backdrop-blur-md",
        view === "dashboard" && account && "md:border-b-0"
      )}
    >
      <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate("store")}
          className="flex items-center gap-2.5 text-foreground transition-opacity hover:opacity-85"
        >
          <BrandLogoMark className="size-7 shrink-0" />
          <span className="text-base font-semibold tracking-tight">
            FastEngine
          </span>
        </button>

        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 rounded-full px-3 text-xs font-medium"
                aria-label="Select currency"
              >
                <GlobeIcon data-icon="inline-start" />
                <span>{currency}</span>
                <ChevronDownIcon data-icon="inline-end" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Currency</DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup
                value={currency}
                onValueChange={(value) => {
                  if (value === "USD" || value === "ARS") {
                    onCurrencyChange(value)
                  }
                }}
              >
                <DropdownMenuRadioItem value="USD">
                  <span className="font-medium">USD</span>
                  <span className="ml-auto text-xs text-muted-foreground">
                    US Dollar
                  </span>
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="ARS">
                  <span className="font-medium">ARS</span>
                  <span className="ml-auto text-xs text-muted-foreground">
                    Peso
                  </span>
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          {account ? (
            <>
              <Button
                variant="outline"
                size="icon"
                className="md:hidden"
                onClick={onOpenMobileMenu}
                aria-label="Open menu"
              >
                <MenuIcon />
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => onNavigate("dashboard")}
                className="hidden gap-2 rounded-full pl-1.5 md:inline-flex"
                aria-label="Go to dashboard"
              >
                <Avatar className="size-6">
                  {account.avatar && (
                    <AvatarImage src={account.avatar} alt={account.name} />
                  )}
                  <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
                    {account.name.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <span className="max-w-28 truncate text-sm font-medium">
                  {account.name}
                </span>
              </Button>
            </>
          ) : (
            <Button
              variant="outline"
              size="icon"
              className="rounded-full"
              onClick={onOpenAuth}
              aria-label="Login"
            >
              <UserIcon />
            </Button>
          )}
        </div>
      </div>

      {view === "dashboard" && account && (
        <nav
          aria-label="Dashboard navigation"
          className="hidden border-t border-border/70 md:block"
        >
          <div className="mx-auto flex max-w-4xl items-center gap-6 px-4 sm:px-6">
            {MENU_ITEMS.map((item) => {
              const Icon = item.icon
              const isActive = dashboardSection === item.id

              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => onDashboardSectionChange(item.id)}
                  className={cn(
                    "relative inline-flex items-center gap-2 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                    isActive
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  <span>{item.label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary"
                    />
                  )}
                </button>
              )
            })}
          </div>
        </nav>
      )}
    </header>
  )
}
