"use client"

import * as React from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { SheetHandle } from "@/components/ui/sheet-handle"
import { XIcon } from "lucide-react"

// Lets the sheet's handle close the dialog it sits in
const DialogActions = React.createContext<React.RefObject<DialogPrimitive.Root.Actions | null> | null>(null)

function Dialog({ ...props }: DialogPrimitive.Root.Props) {
  const actions = React.useRef<DialogPrimitive.Root.Actions>(null)
  return (
    <DialogActions.Provider value={actions}>
      <DialogPrimitive.Root data-slot="dialog" actionsRef={actions} {...props} />
    </DialogActions.Provider>
  )
}

function DialogTrigger({ ...props }: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({ ...props }: DialogPrimitive.Portal.Props) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({ ...props }: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogOverlay({
  className,
  ...props
}: DialogPrimitive.Backdrop.Props) {
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 isolate z-50 bg-[#1c1719]/30 transition-opacity duration-300 ease-out data-ending-style:opacity-0 data-ending-style:duration-200 data-starting-style:opacity-0",
        className
      )}
      {...props}
    />
  )
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  ...props
}: DialogPrimitive.Popup.Props & {
  showCloseButton?: boolean
}) {
  const actions = React.useContext(DialogActions)
  const popup = React.useRef<HTMLDivElement>(null)
  // On a phone, a form with several fields opens at its top. Going straight to a field would bring up the keyboard and scroll the title away
  function firstFocus() {
    const fields = popup.current?.querySelectorAll("input, textarea, select").length ?? 0
    return fields > 1 && window.matchMedia("(pointer: coarse)").matches ? popup.current : true
  }
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Popup
        data-slot="dialog-content"
        ref={popup}
        initialFocus={firstFocus}
        data-sheet
        className={cn(
          "fixed inset-x-0 bottom-0 z-50 mx-auto grid max-h-[calc(100dvh-3rem)] w-full max-w-[430px] gap-6 overflow-y-auto overscroll-contain rounded-t-[38px] bg-popover shadow-[0_32px_0_var(--popover)] px-6 pt-12 pb-[max(env(safe-area-inset-bottom),24px)] text-base text-popover-foreground transition-[translate,opacity] duration-400 ease-drawer outline-none data-ending-style:translate-y-full data-ending-style:duration-250 data-starting-style:translate-y-full motion-reduce:data-ending-style:translate-y-0 motion-reduce:data-ending-style:opacity-0 motion-reduce:data-starting-style:translate-y-0 motion-reduce:data-starting-style:opacity-0 sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[32px] sm:p-7 sm:shadow-(--shadow-float) sm:duration-200 sm:ease-out sm:data-ending-style:-translate-y-1/2 sm:data-ending-style:scale-[0.97] sm:data-ending-style:opacity-0 sm:data-ending-style:duration-150 sm:data-starting-style:-translate-y-1/2 sm:data-starting-style:scale-[0.96] sm:data-starting-style:opacity-0 sm:transition-[translate,scale,opacity]",
          className
        )}
        {...props}
      >
        <SheetHandle className="top-2 sm:hidden" onClose={() => actions?.current?.close()} />
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close
            data-slot="dialog-close"
            render={
              <Button
                variant="ghost"
                className="absolute top-3 right-3 hover:bg-transparent [--ring-offset:-5px] [&_svg]:size-7! [&_svg]:rounded-full [&_svg]:bg-fill-strong [&_svg]:p-1.5 [&_svg]:text-muted-foreground"
                size="icon"
              />
            }
          >
            <XIcon
            />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Popup>
    </DialogPortal>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-2", className)}
      {...props}
    />
  )
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close render={<Button variant="outline" />}>
          Close
        </DialogPrimitive.Close>
      )}
    </div>
  )
}

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn(
        "display pr-12 text-[1.625rem]",
        className
      )}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        "text-[15px] text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
