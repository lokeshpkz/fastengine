import { Badge } from "@/components/ui/badge"

type StepHeadingProps = {
  step: number
  title: string
}

export function StepHeading({ step, title }: StepHeadingProps) {
  return (
    <div className="flex items-center gap-2.5">
      <Badge className="size-6 rounded-md p-0 text-xs font-bold tabular-nums">
        {step}
      </Badge>
      <h2 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
        {title}
      </h2>
    </div>
  )
}
