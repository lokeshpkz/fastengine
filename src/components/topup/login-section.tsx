import { useState } from "react"
import {
  CheckCircle2Icon,
  HelpCircleIcon,
  LogOutIcon,
  ServerIcon,
} from "lucide-react"
import { toast } from "sonner"

import { StepHeading } from "@/components/topup/step-heading"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import type { PlayerSession } from "@/data/topup-data"
import { ApiRequestError, verifyPlayerApi } from "@/lib/api"

type LoginSectionProps = {
  player: PlayerSession | null
  inputRef: React.RefObject<HTMLInputElement | null>
  onLogin: (session: PlayerSession) => void
  onLogout: () => void
}

export function LoginSection({
  player,
  inputRef,
  onLogin,
  onLogout,
}: LoginSectionProps) {
  const [playerId, setPlayerId] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isVerifying, setIsVerifying] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = playerId.trim()

    if (!/^\d{6,12}$/.test(trimmed)) {
      setError("Enter a valid numeric Player ID (6–12 digits).")
      return
    }

    setError(null)
    setIsVerifying(true)

    try {
      const verifiedPlayer = await verifyPlayerApi(trimmed)
      onLogin(verifiedPlayer)
      toast.success(
        `Player verified (${verifiedPlayer.serverLabel ?? verifiedPlayer.server}): ${verifiedPlayer.nickname}`
      )
    } catch (err) {
      const message =
        err instanceof ApiRequestError
          ? err.message
          : "Unable to verify Player ID. Please try again."
      setError(message)
      toast.error(message)
    } finally {
      setIsVerifying(false)
    }
  }

  return (
    <section aria-labelledby="step-login-heading" className="flex flex-col gap-3">
      <div id="step-login-heading">
        <StepHeading step={1} title="Verify Player" />
      </div>

      <Card className="max-w-lg bg-surface">
        <CardContent>
          {player ? (
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <Avatar className="size-11">
                  <AvatarFallback className="bg-primary text-primary-foreground text-sm font-semibold">
                    {player.nickname.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>

                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground">
                      {player.nickname}
                    </span>
                    <Badge variant="secondary" className="gap-1">
                      <CheckCircle2Icon />
                      Verified
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className="tabular-nums">UID: {player.playerId}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <ServerIcon className="size-3" />
                      {player.serverLabel ?? player.server}
                    </span>
                  </div>
                </div>
              </div>

              <Button variant="outline" size="sm" onClick={onLogout}>
                <LogOutIcon data-icon="inline-start" />
                Change ID
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <FieldGroup>
                <Field data-invalid={error ? true : undefined}>
                  <div className="flex items-center gap-1.5">
                    <FieldLabel htmlFor="player-id-input">Player ID</FieldLabel>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          aria-label="Where to find Player ID"
                          className="inline-flex items-center text-muted-foreground transition-colors hover:text-foreground"
                        >
                          <HelpCircleIcon className="size-3.5" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="right" className="max-w-64">
                        Open Free Fire, tap your avatar in the top-left lobby corner,
                        and copy your numeric UID. Your server (LATAM or Brazil) is
                        detected automatically.
                      </TooltipContent>
                    </Tooltip>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <Input
                      ref={inputRef}
                      id="player-id-input"
                      inputMode="numeric"
                      placeholder="Please enter player ID here"
                      value={playerId}
                      aria-invalid={error ? true : undefined}
                      className="h-10 flex-1 bg-background px-3"
                      onChange={(e) => {
                        setPlayerId(e.target.value)
                        if (error) {
                          setError(null)
                        }
                      }}
                    />
                    <Button
                      type="submit"
                      disabled={isVerifying}
                      className="h-10 shrink-0 px-5"
                    >
                      {isVerifying && <Spinner data-icon="inline-start" />}
                      {isVerifying ? "Verifying" : "Verify"}
                    </Button>
                  </div>

                  {error ? (
                    <FieldError>{error}</FieldError>
                  ) : (
                    <FieldDescription className="text-xs">
                      Example: 284910384
                    </FieldDescription>
                  )}
                </Field>
              </FieldGroup>
            </form>
          )}
        </CardContent>
      </Card>
    </section>
  )
}
