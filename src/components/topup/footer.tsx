import { Fragment } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"
import { HELP_DOCS, type HelpDocKey } from "@/data/topup-data"

const FOOTER_LINKS: Array<{ key: HelpDocKey; label: string }> = [
  { key: "faq", label: "FAQ" },
  { key: "help", label: "Help Center" },
  { key: "terms", label: "Terms and Conditions" },
  { key: "privacy", label: "Privacy Policy" },
]

type FooterProps = {
  activeDoc: HelpDocKey | null
  onSelectDoc: (doc: HelpDocKey | null) => void
}

export function Footer({ activeDoc, onSelectDoc }: FooterProps) {
  const doc = activeDoc ? HELP_DOCS[activeDoc] : null

  return (
    <footer className="mt-auto pt-8 pb-8">
      <Separator className="mb-6" />

      <div className="flex flex-col items-center justify-between gap-4 text-xs text-muted-foreground sm:flex-row">
        <p>© 2026 FastEngine Store. All rights reserved.</p>

        <nav aria-label="Footer links" className="flex flex-wrap items-center justify-center gap-1">
          {FOOTER_LINKS.map((link, index) => (
            <Fragment key={link.key}>
              {index > 0 && (
                <Separator orientation="vertical" className="mx-1 h-3" />
              )}
              <Button
                type="button"
                variant="link"
                size="xs"
                className="h-auto px-1.5 py-0.5 text-xs text-muted-foreground hover:text-foreground"
                onClick={() => onSelectDoc(link.key)}
              >
                {link.label}
              </Button>
            </Fragment>
          ))}
        </nav>
      </div>

      <Dialog open={!!doc} onOpenChange={(open) => !open && onSelectDoc(null)}>
        <DialogContent className="sm:max-w-md">
          {doc && (
            <>
              <DialogHeader>
                <DialogTitle>{doc.title}</DialogTitle>
                <DialogDescription>{doc.description}</DialogDescription>
              </DialogHeader>

              <div className="flex flex-col gap-3.5 py-1">
                {doc.sections.map((section) => (
                  <div key={section.heading} className="flex flex-col gap-1">
                    <h4 className="text-sm font-medium text-foreground">
                      {section.heading}
                    </h4>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {section.body}
                    </p>
                  </div>
                ))}
              </div>

              <DialogFooter showCloseButton />
            </>
          )}
        </DialogContent>
      </Dialog>
    </footer>
  )
}
