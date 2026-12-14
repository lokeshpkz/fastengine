import { CheckIcon } from "lucide-react"

import { PaymentBrandMark } from "@/components/brand-icons"
import { StepHeading } from "@/components/topup/step-heading"
import { Badge } from "@/components/ui/badge"
import {
  PAYMENT_METHODS,
  formatPrice,
  type CurrencyCode,
  type PaymentMethod,
  type TopUpSelection,
} from "@/data/topup-data"
import { cn } from "@/lib/utils"

type PaymentSectionProps = {
  selectedMethod: PaymentMethod | null
  onSelectMethod: (method: PaymentMethod) => void
  selectedItem: TopUpSelection | null
  currency: CurrencyCode
  methods?: PaymentMethod[]
}

export function PaymentSection({
  selectedMethod,
  onSelectMethod,
  selectedItem,
  currency,
  methods = PAYMENT_METHODS,
}: PaymentSectionProps) {
  return (
    <section aria-labelledby="step-payment-heading" className="flex flex-col gap-4">
      <div id="step-payment-heading">
        <StepHeading step={3} title="Payment Method" />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
        {methods.map((method) => {
          const isSelected = selectedMethod?.id === method.id

          return (
            <button
              key={method.id}
              type="button"
              onClick={() => onSelectMethod(method)}
              aria-pressed={isSelected}
              className={cn(
                "relative flex items-center justify-between gap-2.5 rounded-xl border bg-card px-3.5 py-3.5 text-left transition-all hover:border-foreground/25 hover:bg-muted/40 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                isSelected &&
                  "border-primary bg-accent/60 ring-2 ring-primary/20 hover:border-primary"
              )}
            >
              {method.promoBadge && (
                <Badge className="absolute -top-2 right-3 h-4 px-1.5 text-[9px] font-bold tracking-wide uppercase">
                  {method.promoBadge}
                </Badge>
              )}

              <div className="flex min-w-0 items-center gap-3">
                <PaymentBrandMark id={method.id} />
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-sm font-medium text-foreground">
                    {method.name}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {method.subtitle}
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {selectedItem && (
                  <span className="text-xs font-semibold text-foreground tabular-nums">
                    {formatPrice(selectedItem.price, currency)}
                  </span>
                )}
                {isSelected && (
                  <span className="flex size-4.5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <CheckIcon className="size-3" />
                  </span>
                )}
              </div>
            </button>
          )
        })}
      </div>
    </section>
  )
}
