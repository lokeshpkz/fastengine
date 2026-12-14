import { ShieldCheckIcon } from "lucide-react"

export function HeroBanner() {
  return (
    <section
      aria-label="Featured game banner"
      className="relative overflow-hidden rounded-xl border bg-[#24161A] px-4 py-4 text-white shadow-xs sm:px-6 sm:py-5"
    >
      <img
        src="/img/FF-4470ba9b.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full object-cover object-right select-none"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-black/10"
      />

      <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="size-14 shrink-0 overflow-hidden rounded-xl border border-white/25 bg-black/30 shadow-md sm:size-16">
            <img
              src="/img/icon.png"
              alt="Free Fire"
              className="size-full object-cover"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <h1 className="text-xl font-bold tracking-tight drop-shadow-xs sm:text-2xl">
              Free Fire
            </h1>
            <div className="inline-flex w-fit items-center gap-1.5 rounded-md border border-white/20 bg-black/50 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
              <ShieldCheckIcon className="size-3.5 text-emerald-400" />
              <span>100% Secure Payment</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
