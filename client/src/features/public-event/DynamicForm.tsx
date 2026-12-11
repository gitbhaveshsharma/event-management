import { useMemo, useState, type FormEvent } from "react";
import { z } from "zod";
import type { FormField } from "../../api/types";
import { Field, Input, Select, Textarea } from "../../components/ui";
import { notify } from "../../lib/notify";

export function buildFormSchema(fields: FormField[]) {
  return z.record(z.string(), z.unknown()).superRefine((values, ctx) => {
    for (const field of fields) {
      const value = values[field.key];
      const empty =
        value === undefined ||
        value === null ||
        value === "" ||
        (Array.isArray(value) && value.length === 0);
      if (field.required && empty) {
        ctx.addIssue({
          code: "custom",
          path: [field.key],
          message: `${field.label} is required`,
        });
        continue;
      }
      if (empty) continue;
      const text = typeof value === "string" ? value : "";
      if (field.type === "email" && !z.string().email().safeParse(text).success)
        ctx.addIssue({
          code: "custom",
          path: [field.key],
          message: "Enter a valid email address",
        });
      if (
        field.type === "phone" &&
        (!/^\+?[0-9()\s-]{7,20}$/.test(text) ||
          text.replace(/\D/g, "").length < 7 ||
          text.replace(/\D/g, "").length > 15)
      )
        ctx.addIssue({
          code: "custom",
          path: [field.key],
          message: "Enter a phone number with 7 to 15 digits",
        });
      if (["text", "textarea"].includes(field.type)) {
        if (
          field.validation?.minLength != null &&
          text.length < field.validation.minLength
        )
          ctx.addIssue({
            code: "custom",
            path: [field.key],
            message: `Use at least ${field.validation.minLength} characters`,
          });
        if (
          field.validation?.maxLength != null &&
          text.length > field.validation.maxLength
        )
          ctx.addIssue({
            code: "custom",
            path: [field.key],
            message: `Use ${field.validation.maxLength} characters or fewer`,
          });
      }
      if (field.type === "number") {
        const number = Number(value);
        if (!Number.isFinite(number))
          ctx.addIssue({
            code: "custom",
            path: [field.key],
            message: "Enter a valid number",
          });
        else if (
          (field.validation?.min != null && number < field.validation.min) ||
          (field.validation?.max != null && number > field.validation.max)
        ) {
          const min = field.validation?.min;
          const max = field.validation?.max;
          const rangeMessage =
            min != null && max != null
              ? `Enter a number from ${min} to ${max}`
              : min != null
                ? `Enter a number of at least ${min}`
                : `Enter a number no greater than ${max}`;
          ctx.addIssue({
            code: "custom",
            path: [field.key],
            message: rangeMessage,
          });
        }
      }
      if (["dropdown", "radio"].includes(field.type) && !field.options?.includes(text))
        ctx.addIssue({
          code: "custom",
          path: [field.key],
          message: "Choose one of the listed options",
        });
      if (
        field.type === "checkbox" &&
        (!Array.isArray(value) ||
          value.some(
            (option) => typeof option !== "string" || !field.options?.includes(option),
          ))
      )
        ctx.addIssue({
          code: "custom",
          path: [field.key],
          message: "Choose valid options",
        });
      if (
        field.type === "date" &&
        typeof value === "string" &&
        !/^\d{4}-\d{2}-\d{2}$/.test(value)
      )
        ctx.addIssue({
          code: "custom",
          path: [field.key],
          message: "Choose a valid date",
        });
    }
  });
}
export function DynamicForm({
  fields,
  onSubmit,
  submitLabel = "Complete registration",
  busy = false,
  externalError,
  externalErrors = {},
}: {
  fields: FormField[];
  onSubmit: (answers: Record<string, unknown>) => void;
  submitLabel?: string;
  busy?: boolean;
  externalError?: string;
  externalErrors?: Record<string, string>;
}) {
  const [values, setValues] = useState<Record<string, unknown>>(() =>
    Object.fromEntries(fields.map((f) => [f.key, f.type === "checkbox" ? [] : ""])),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const schema = useMemo(() => buildFormSchema(fields), [fields]);
  const change = (field: FormField, value: unknown) => {
    setValues((v) => ({ ...v, [field.key]: value }));
    setErrors((e) => ({ ...e, [field.key]: "" }));
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "");
        if (key && !next[key]) next[key] = issue.message;
      }
      setErrors(next);
      notify.error("Check the highlighted registration fields.");
      return;
    }
    setErrors({});
    onSubmit(parsed.data);
  };
  return (
    <form onSubmit={submit} noValidate className="dynamic-fields">
      {fields.map((field) => {
        const id = `answer-${field.key}`;
        const error = errors[field.key] || externalErrors[field.key];
        const value = values[field.key];
        const common = {
          id,
          "aria-invalid": !!error,
          "aria-describedby": error ? `${id}-error` : undefined,
          required: field.required,
        };
        return (
          <Field key={field.key} label={field.label} htmlFor={id} error={error}>
            {field.type === "textarea" ? (
              <Textarea
                {...common}
                placeholder={field.placeholder}
                value={String(value ?? "")}
                onChange={(e) => change(field, e.target.value)}
              />
            ) : field.type === "dropdown" ? (
              <Select
                {...common}
                value={String(value ?? "")}
                onChange={(e) => change(field, e.target.value)}
              >
                <option value="">Select an option</option>
                {field.options?.map((opt) => (
                  <option key={opt}>{opt}</option>
                ))}
              </Select>
            ) : field.type === "radio" ? (
              <div
                role="radiogroup"
                aria-label={field.label}
                style={{ display: "grid", gap: 7 }}
              >
                {field.options?.map((opt) => (
                  <label key={opt} className="inline-control">
                    <input
                      type="radio"
                      name={field.key}
                      value={opt}
                      checked={value === opt}
                      onChange={() => change(field, opt)}
                    />
                    {opt}
                  </label>
                ))}
              </div>
            ) : field.type === "checkbox" ? (
              <div style={{ display: "grid", gap: 7 }}>
                {field.options?.map((opt) => (
                  <label key={opt} className="inline-control">
                    <input
                      type="checkbox"
                      checked={Array.isArray(value) && value.includes(opt)}
                      onChange={(e) =>
                        change(
                          field,
                          e.target.checked
                            ? [...(Array.isArray(value) ? value : []), opt]
                            : (Array.isArray(value) ? value : []).filter(
                                (item) => item !== opt,
                              ),
                        )
                      }
                    />
                    {opt}
                  </label>
                ))}
              </div>
            ) : (
              <Input
                {...common}
                type={
                  field.type === "phone"
                    ? "tel"
                    : field.type === "email"
                      ? "email"
                      : field.type === "number"
                        ? "number"
                        : field.type
                }
                placeholder={field.placeholder}
                min={field.type === "number" ? field.validation?.min : undefined}
                max={field.type === "number" ? field.validation?.max : undefined}
                value={String(value ?? "")}
                onChange={(e) =>
                  change(
                    field,
                    field.type === "number" && e.target.value
                      ? Number(e.target.value)
                      : e.target.value,
                  )
                }
              />
            )}
          </Field>
        );
      })}
      {externalError && <p className="field-error">{externalError}</p>}
      <button
        className="button button-primary"
        type="submit"
        style={{ width: "100%", marginTop: 5 }}
        disabled={busy}
      >
        {busy ? "Submitting…" : submitLabel}
      </button>
    </form>
  );
}
