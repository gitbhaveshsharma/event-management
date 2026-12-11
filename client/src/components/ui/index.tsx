import {
  Children,
  Fragment,
  isValidElement,
  type ReactElement,
  type ButtonHTMLAttributes,
  type ComponentProps,
  type CSSProperties,
  type ChangeEvent,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";
import { Dialog, Listbox, Transition } from "@headlessui/react";
import { Check, ChevronDown, LoaderCircle, X } from "lucide-react";
import { cn } from "../../lib/utils";

export function Button({
  variant = "primary",
  loading,
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "quiet" | "danger";
  loading?: boolean;
}) {
  return (
    <button
      className={cn("button", `button-${variant}`, className)}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && <LoaderCircle size={16} className="animate-spin" />}
      {children}
    </button>
  );
}
export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn("field", props.className)} />;
}
export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea {...props} className={cn("field min-h-28 resize-y", props.className)} />
  );
}
type SelectOption = { value: string; label: ReactNode; disabled: boolean };

export function Select({
  children,
  value,
  defaultValue,
  onChange,
  className,
  disabled,
  required,
  name,
  id,
  style,
  "aria-label": ariaLabel,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
}: {
  children: ReactNode;
  value?: string;
  defaultValue?: string;
  onChange?: (event: ChangeEvent<HTMLSelectElement>) => void;
  className?: string;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  id?: string;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}) {
  const filter = className?.split(" ").includes("filter-select");
  const options = Children.toArray(children)
    .filter(isValidElement)
    .map((child) => {
      const option = child as ReactElement<{
        value?: string;
        disabled?: boolean;
        children?: ReactNode;
      }>;
      return {
        value: String(option.props.value ?? option.props.children ?? ""),
        label: option.props.children,
        disabled: Boolean(option.props.disabled),
      } satisfies SelectOption;
    });
  const selectedValue = value ?? defaultValue ?? "";
  const selectedOption = options.find((option) => option.value === selectedValue);
  const handleChange = (nextValue: string) => {
    onChange?.({
      target: { value: nextValue },
      currentTarget: { value: nextValue },
    } as ChangeEvent<HTMLSelectElement>);
  };

  return (
    <span
      className={cn(
        "relative",
        filter ? "inline-flex flex-1 sm:flex-none" : "block w-full",
      )}
      style={style}
    >
      <Listbox
        value={selectedValue}
        onChange={handleChange}
        disabled={disabled}
        name={name}
      >
        {({ open }) => (
          <>
            <Listbox.Button
              id={id}
              aria-label={ariaLabel}
              aria-invalid={ariaInvalid}
              aria-describedby={ariaDescribedBy}
              aria-required={required}
              className={cn(
                "flex min-h-10 w-full items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-left text-sm text-gray-800 shadow-sm transition-colors hover:border-gray-300 focus:outline-none focus-visible:border-emerald-700 focus-visible:ring-4 focus-visible:ring-emerald-700/10 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-400",
                className,
              )}
            >
              <span className="truncate">
                {selectedOption?.label ?? (selectedValue || "Choose an option")}
              </span>
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  "shrink-0 text-gray-500 transition-transform",
                  open && "rotate-180",
                )}
                size={15}
              />
            </Listbox.Button>
            <Transition
              show={open}
              as={Fragment}
              enter="transition ease-out duration-100"
              enterFrom="opacity-0 -translate-y-1 scale-[0.98]"
              enterTo="opacity-100 translate-y-0 scale-100"
              leave="transition ease-in duration-75"
              leaveFrom="opacity-100 translate-y-0 scale-100"
              leaveTo="opacity-0 -translate-y-1 scale-[0.98]"
            >
              <Listbox.Options className="absolute left-0 top-full z-[80] mt-2 max-h-64 w-full min-w-full overflow-auto rounded-xl border border-gray-200 bg-white p-1.5 shadow-xl shadow-gray-900/10 outline-none ring-1 ring-black/5">
                {options.map((option, index) => (
                  <Listbox.Option
                    key={`${option.value}-${index}`}
                    value={option.value}
                    disabled={option.disabled}
                    className={({ active, selected }) =>
                      cn(
                        "flex cursor-pointer items-center justify-between gap-4 rounded-lg px-3 py-2 text-sm transition-colors",
                        active && "bg-emerald-50 text-emerald-950",
                        selected && "font-semibold text-emerald-800",
                        option.disabled && "cursor-not-allowed opacity-45",
                      )
                    }
                  >
                    {({ selected }) => (
                      <>
                        <span className="truncate">{option.label}</span>
                        {selected && (
                          <Check
                            aria-hidden="true"
                            className="shrink-0 text-emerald-700"
                            size={14}
                          />
                        )}
                      </>
                    )}
                  </Listbox.Option>
                ))}
              </Listbox.Options>
            </Transition>
          </>
        )}
      </Listbox>
    </span>
  );
}
export function Label({
  children,
  ...props
}: {
  children: ReactNode;
  htmlFor?: string;
  className?: string;
}) {
  return (
    <label {...props} className={cn("field-label", props.className)}>
      {children}
    </label>
  );
}
export function Card({ children, className = "", ...props }: ComponentProps<"section">) {
  return (
    <section {...props} className={cn("card", className)}>
      {children}
    </section>
  );
}
export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "green" | "amber" | "red" | "blue";
}) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}
export function Modal({
  open,
  close,
  title,
  children,
  size = "md",
}: {
  open: boolean;
  close: () => void;
  title: string;
  children: ReactNode;
  size?: "md" | "lg";
}) {
  return (
    <Transition appear show={open} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={close}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-200"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-150"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm" />
        </Transition.Child>
        <div className="fixed inset-0 overflow-y-auto p-4">
          <div className="flex min-h-full items-center justify-center">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-200"
              enterFrom="opacity-0 translate-y-3 scale-95"
              enterTo="opacity-100 translate-y-0 scale-100"
              leave="ease-in duration-150"
              leaveFrom="opacity-100 translate-y-0 scale-100"
              leaveTo="opacity-0 translate-y-3 scale-95"
            >
              <Dialog.Panel className={`modal modal-${size}`}>
                <div className="modal-head">
                  <Dialog.Title className="text-lg font-semibold">{title}</Dialog.Title>
                  <button
                    className="icon-button"
                    aria-label="Close dialog"
                    onClick={close}
                  >
                    <X size={18} />
                  </button>
                </div>
                {children}
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}

export function Sheet({
  open = true,
  close,
  title,
  description,
  children,
}: {
  open?: boolean;
  close: () => void;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <Transition appear show={open} as={Fragment}>
      <Dialog as="div" className="relative z-[100]" onClose={close}>
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-200"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-150"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-gray-950/35 backdrop-blur-[2px]" />
        </Transition.Child>
        <div className="fixed inset-0 overflow-hidden">
          <div className="absolute inset-0 overflow-hidden">
            <div className="pointer-events-none fixed inset-y-0 right-0 flex max-w-full pl-8 sm:pl-12">
              <Transition.Child
                as={Fragment}
                enter="transform transition ease-out duration-300"
                enterFrom="translate-x-full"
                enterTo="translate-x-0"
                leave="transform transition ease-in duration-200"
                leaveFrom="translate-x-0"
                leaveTo="translate-x-full"
              >
                <Dialog.Panel className="pointer-events-auto flex h-full w-screen max-w-[680px] flex-col bg-white shadow-2xl">
                  <div className="flex shrink-0 items-start justify-between border-b border-gray-200 px-5 py-5 sm:px-7">
                    <div>
                      <Dialog.Title className="font-[Manrope] text-lg font-bold tracking-tight text-gray-900">
                        {title}
                      </Dialog.Title>
                      {description && (
                        <p className="mt-1 max-w-xl text-sm leading-5 text-gray-500">
                          {description}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label="Close sheet"
                      onClick={close}
                      className="ml-4 inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-gray-200 text-gray-600 transition hover:bg-gray-50 hover:text-gray-900 focus:outline-none focus:ring-4 focus:ring-emerald-700/10"
                    >
                      <X size={17} />
                    </button>
                  </div>
                  <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
                    {children}
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}
export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <div className="empty-mark">
        <span />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
export function Spinner({ label = "Loading" }: { label?: string }) {
  return (
    <div className="spinner-wrap">
      <LoaderCircle className="animate-spin text-brand" size={24} />
      <span className="sr-only">{label}</span>
    </div>
  );
}
export function ErrorState({ retry }: { retry: () => void }) {
  return (
    <div className="error-state">
      <h3>We couldn’t load this view</h3>
      <p>Check your connection and try again.</p>
      <Button variant="secondary" onClick={retry}>
        Try again
      </Button>
    </div>
  );
}
export function StatCard({
  label,
  value,
  icon,
  note,
}: {
  label: string;
  value: string | number;
  icon: ReactNode;
  note?: string;
}) {
  return (
    <Card className="stat-card">
      <div className="stat-head">
        <span>{label}</span>
        <span className="stat-icon">{icon}</span>
      </div>
      <div className="stat-number">{value}</div>
      {note && <div className="stat-note">{note}</div>}
    </Card>
  );
}
export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="field-wrap">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error ? (
        <p id={htmlFor ? `${htmlFor}-error` : undefined} className="field-error">
          {error}
        </p>
      ) : (
        hint && (
          <p id={htmlFor ? `${htmlFor}-hint` : undefined} className="field-hint">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
