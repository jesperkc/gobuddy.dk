import { ReadonlySignal, useSignal, useSignalEffect } from "@preact/signals-react";
import clsx from "clsx";
import { ChangeEventHandler, FocusEventHandler, forwardRef } from "react";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
// import { InputError } from "./InputError";
// import { InputLabel } from "./InputLabel";

type TextInputProps = {
  type: "text" | "email" | "tel" | "password" | "url" | "number" | "date";
  name: string;
  value: ReadonlySignal<string | number | undefined>;
  onChange: ChangeEventHandler<HTMLInputElement>;
  onBlur: FocusEventHandler<HTMLInputElement>;
  placeholder?: string;
  required?: boolean;
  className?: string;
  label?: string;
  id?: string;
  error?: ReadonlySignal<string>;
};

/**
 * Text input field that users can type into. Various decorations can be
 * displayed in or around the field to communicate the entry requirements.
 */
export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(({ className, label, value, error, ...props }, ref) => {
  const { name, id } = props;
  const inputId = id ?? `input-${name}`;
  const input = useSignal<string | number>("");
  useSignalEffect(() => {
    if (!Number.isNaN(value.value)) {
      input.value = value.value === undefined ? "" : value.value;
    }
  });
  return (
    <div className={clsx("space-y-2", className)}>
      {label && <Label htmlFor={inputId}>{label}</Label>}
      <Input id={inputId} {...props} value={input.value ?? ""} ref={ref} />
      {/* <input
          {...props}
          ref={ref}
          className={clsx(
            "h-14 w-full rounded-none border-2 bg-white px-5 outline-hidden placeholder:text-ink-muted dark:bg-ink md:h-16 md:text-lg lg:h-[70px] lg:px-6 lg:text-xl",
            error?.value
              ? "border-chestnut/50 dark:border-chestnut/50"
              : "border-rule hover:border-ink focus:border-ink/50 dark:border-ink dark:hover:border-ink dark:focus:border-ink/50"
          )}
          id={name}
          value={input.value ?? ""}
          aria-invalid={!!error}
          aria-errormessage={`${name}-error`}
          required
        /> */}
      {error && <p className=" text-chestnut">{error.value}</p>}
    </div>
  );
});
