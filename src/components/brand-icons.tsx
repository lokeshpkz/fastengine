import type { PaymentMethod } from "@/data/topup-data"

export function BrandLogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <path
        d="M17.8 6.5C13.1 8.4 9.5 12.7 9.5 17.5C9.5 21.8 12.9 25 17.2 25C20.5 25 23.2 22.8 23.8 19.6C24 18.6 23.1 17.8 22.1 18.1C20.4 18.6 18.9 18 18.1 16.7C17.2 15.2 17.8 13.1 19.4 12.1C20.3 11.5 20.3 10.2 19.5 9.5C18.9 8.9 18.6 7.7 19 6.8C19.2 6.4 18.5 6.2 17.8 6.5Z"
        className="fill-primary-foreground"
      />
    </svg>
  )
}

export function PaymentBrandMark({ id }: { id: PaymentMethod["id"] }) {
  switch (id) {
    case "store_balance":
      return (
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" aria-hidden="true">
            <path
              d="M4 7.5C4 6.4 4.9 5.5 6 5.5H18C19.1 5.5 20 6.4 20 7.5V16.5C20 17.6 19.1 18.5 18 18.5H6C4.9 18.5 4 17.6 4 16.5V7.5Z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M15.5 12H20M4 9.5H20"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
            <circle cx="15.5" cy="14" r="1" fill="currentColor" />
          </svg>
        </div>
      )
    case "binance_pay":
      return (
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#F0B90B]/15 text-[#D99B00]">
          <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true">
            <path d="M12 4.2L15.6 7.8L13.9 9.5L12 7.6L10.1 9.5L8.4 7.8L12 4.2Z" />
            <path d="M6.4 9.8L8.1 11.5L6.4 13.2L4.7 11.5L6.4 9.8Z" />
            <path d="M17.6 9.8L19.3 11.5L17.6 13.2L15.9 11.5L17.6 9.8Z" />
            <path d="M12 9.8L14.2 12L12 14.2L9.8 12L12 9.8Z" />
            <path d="M12 19.8L8.4 16.2L10.1 14.5L12 16.4L13.9 14.5L15.6 16.2L12 19.8Z" />
          </svg>
        </div>
      )
  }
}
