import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "cn"

const inputClass =
  "h-13 w-full min-w-0 rounded-[26px] border border-transparent bg-muted px-5 py-1 text-base text-foreground transition-[background-color,border-color,box-shadow] duration-150 focus-visible:bg-card outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/12 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-fill-strong disabled:text-muted-foreground aria-invalid:border-bad-line aria-invalid:ring-bad-line/12 dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        inputClass,
        className
      )}
      {...props}
    />
  )
}

export { Input, inputClass }
