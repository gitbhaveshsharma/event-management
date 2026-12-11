import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Eye, Plus, Save, Trash2 } from "lucide-react";
import { formApi } from "../../api/form";
import type { FormField, FormType } from "../../api/types";
import { Button, Card, Field, Input, Select, Spinner } from "../../components/ui";
import { notify } from "../../lib/notify";
import { createId, errorMessage } from "../../lib/utils";
import { DynamicForm } from "../public-event/DynamicForm";

type BuilderField = Omit<FormField, "key" | "order"> & {
  key?: string;
  clientId: string;
  order: number;
};
function apiField(field: BuilderField) {
  return {
    ...(field.key ? { key: field.key } : {}),
    label: field.label,
    type: field.type,
    required: field.required,
    ...(field.placeholder ? { placeholder: field.placeholder } : {}),
    ...(field.options ? { options: field.options } : {}),
    ...(field.validation ? { validation: field.validation } : {}),
  };
}
const presets = [
  { label: "College", type: "text" },
  { label: "Course / branch", type: "text" },
  {
    label: "Year of study",
    type: "dropdown",
    options: ["1st year", "2nd year", "3rd year", "4th year"],
  },
  { label: "Company", type: "text" },
  { label: "Designation", type: "text" },
  { label: "Age", type: "number", validation: { min: 1, max: 120 } },
  {
    label: "Gender",
    type: "dropdown",
    options: ["Woman", "Man", "Non-binary", "Prefer not to say"],
  },
  { label: "Address", type: "text" },
] as const;
const choiceTypes: FormType[] = ["dropdown", "radio", "checkbox"];
const fieldTypes: FormType[] = [
  "text",
  "textarea",
  "email",
  "phone",
  "number",
  "dropdown",
  "radio",
  "checkbox",
  "date",
];
const uid = createId;
export default function FormBuilder({ id }: { id: string }) {
  const query = useQuery({
    queryKey: ["form", id],
    queryFn: () => formApi.get(id),
  });
  const [fields, setFields] = useState<BuilderField[]>([]);
  const [saved, setSaved] = useState<BuilderField[]>([]);
  const [preview, setPreview] = useState(false);
  const qc = useQueryClient();
  useEffect(() => {
    if (query.data) {
      const loaded = query.data.map((f) => ({ ...f, clientId: uid() }));
      setFields(loaded);
      setSaved(structuredClone(loaded));
    }
  }, [query.data]);
  const dirty = JSON.stringify(fields) !== JSON.stringify(saved);
  const mutation = useMutation({
    mutationFn: () => formApi.save(id, fields.map(apiField)),
    onSuccess: async (data) => {
      const loaded = data.map((f) => ({ ...f, clientId: uid() }));
      setFields(loaded);
      setSaved(structuredClone(loaded));
      notify.success("Registration form saved.");
      await qc.invalidateQueries({ queryKey: ["form", id] });
    },
    onError: (e) => notify.error(errorMessage(e)),
  });
  const change = (index: number, patch: Partial<BuilderField>) =>
    setFields((old) => old.map((f, i) => (i === index ? { ...f, ...patch } : f)));
  const add = (
    type: FormType = "text",
    label = "New question",
    options?: string[],
    validation?: FormField["validation"],
  ) => {
    if (fields.length >= 30) {
      notify.error("A form can have at most 30 fields.");
      return;
    }
    setFields((old) => [
      ...old,
      {
        clientId: uid(),
        label,
        type,
        required: false,
        options,
        validation,
        order: old.length,
        isSystem: false,
      },
    ]);
  };
  const move = (i: number, delta: number) =>
    setFields((old) => {
      const items = [...old],
        j = i + delta;
      if (j < 0 || j >= items.length) return old;
      [items[i], items[j]] = [items[j], items[i]];
      return items.map((f, k) => ({ ...f, order: k }));
    });
  const previewFields = useMemo(
    () =>
      fields.map((f, index) => ({
        ...f,
        key: f.key || `preview_${index}`,
        order: index,
        isSystem: f.isSystem,
      })),
    [fields],
  );
  if (query.isPending) return <Spinner />;
  if (query.isError)
    return (
      <Card>
        <div className="error-state">
          <h3>Couldn’t load registration fields</h3>
          <Button variant="secondary" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </div>
      </Card>
    );
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">Guest experience</div>
          <h1 className="page-title">Registration form</h1>
          <p className="page-subtitle">
            Ask for the details you need, and keep it easy to complete.
          </p>
        </div>
        <div className="heading-actions">
          <Button variant="secondary" onClick={() => setPreview(!preview)}>
            <Eye size={14} />
            {preview ? "Hide preview" : "Preview form"}
          </Button>
          <Button
            onClick={() => mutation.mutate()}
            loading={mutation.isPending}
            disabled={!dirty}
          >
            <Save size={14} /> Save form
          </Button>
        </div>
      </div>
      {preview ? (
        <Card className="form-card" style={{ maxWidth: 580, margin: "0 auto" }}>
          <h2 style={{ fontFamily: "Manrope", fontSize: 17, margin: "0 0 6px" }}>
            Guest registration
          </h2>
          <p className="field-hint">Preview only — your answers won’t be submitted.</p>
          <DynamicForm
            fields={previewFields}
            onSubmit={() => notify.success("Preview validation is working.")}
            submitLabel="Preview validation"
          />
        </Card>
      ) : (
        <div className="builder-layout">
          <div>
            <Card className="form-card">
              <div className="section-head">
                <div>
                  <h2>Your questions</h2>
                  <p className="field-hint">
                    {fields.length} of 30 fields · new question keys are generated when
                    saved.
                  </p>
                </div>
                <Select
                  value=""
                  aria-label="Add a form field"
                  style={{ width: 150 }}
                  onChange={(e) => {
                    if (e.target.value) add(e.target.value as FormType);
                  }}
                >
                  <option value="">Add question</option>
                  {[
                    "text",
                    "textarea",
                    "email",
                    "phone",
                    "number",
                    "dropdown",
                    "radio",
                    "checkbox",
                    "date",
                  ].map((type) => (
                    <option key={type} value={type}>
                      {type[0].toUpperCase() + type.slice(1)}
                    </option>
                  ))}
                </Select>
              </div>
              {fields.map((field, index) => (
                <div className="builder-row" key={field.clientId}>
                  <div className="builder-row-head">
                    <strong>
                      {field.label}
                      {field.isSystem && (
                        <span style={{ color: "#818980", fontWeight: 400 }}>
                          {" "}
                          · Required system field
                        </span>
                      )}
                    </strong>
                    <div className="builder-actions">
                      <button
                        className="icon-surface"
                        aria-label="Move field up"
                        disabled={!index}
                        onClick={() => move(index, -1)}
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        className="icon-surface"
                        aria-label="Move field down"
                        disabled={index === fields.length - 1}
                        onClick={() => move(index, 1)}
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        className="icon-surface"
                        aria-label="Delete field"
                        disabled={field.isSystem}
                        onClick={() =>
                          setFields((old) =>
                            old
                              .filter((x) => x.clientId !== field.clientId)
                              .map((x, i) => ({ ...x, order: i })),
                          )
                        }
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                  <div className="form-grid">
                    <Field label="Label" htmlFor={`${field.clientId}-label`}>
                      <Input
                        id={`${field.clientId}-label`}
                        value={field.label}
                        onChange={(e) => change(index, { label: e.target.value })}
                      />
                    </Field>
                    <Field label="Field type" htmlFor={`${field.clientId}-type`}>
                      <Select
                        id={`${field.clientId}-type`}
                        value={field.type}
                        disabled={field.isSystem}
                        onChange={(e) => {
                          const type = e.target.value as FormType;
                          change(index, {
                            type,
                            options: choiceTypes.includes(type)
                              ? field.options?.length
                                ? field.options
                                : ["Option 1"]
                              : undefined,
                          });
                        }}
                      >
                        {fieldTypes.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Placeholder" htmlFor={`${field.clientId}-placeholder`}>
                      <Input
                        id={`${field.clientId}-placeholder`}
                        value={field.placeholder || ""}
                        onChange={(e) => change(index, { placeholder: e.target.value })}
                      />
                    </Field>
                    <div
                      className="field-wrap"
                      style={{
                        display: "flex",
                        alignItems: "end",
                        paddingBottom: 9,
                      }}
                    >
                      <label className="inline-control">
                        <input
                          type="checkbox"
                          checked={field.required}
                          disabled={field.key === "fullName" || field.key === "email"}
                          onChange={(e) => change(index, { required: e.target.checked })}
                        />{" "}
                        Required
                      </label>
                    </div>
                    {choiceTypes.includes(field.type) && (
                      <div className="span-2">
                        <div className="form-options-editor">
                          <div className="form-options-head">
                            <div>
                              <strong>Choices</strong>
                              <span>Guests can choose from these options.</span>
                            </div>
                            <Button
                              variant="secondary"
                              onClick={() =>
                                change(index, {
                                  options: [
                                    ...(field.options || []),
                                    `Option ${(field.options || []).length + 1}`,
                                  ],
                                })
                              }
                            >
                              <Plus size={12} /> Add option
                            </Button>
                          </div>
                          <div className="form-option-rows">
                            {(field.options || []).map((option, optionIndex) => (
                              <div
                                className="form-option-row"
                                key={`${field.clientId}-option-${optionIndex}`}
                              >
                                <Input
                                  aria-label={`Choice ${optionIndex + 1}`}
                                  value={option}
                                  placeholder={`Option ${optionIndex + 1}`}
                                  onChange={(e) =>
                                    change(index, {
                                      options: (field.options || []).map((item, i) =>
                                        i === optionIndex ? e.target.value : item,
                                      ),
                                    })
                                  }
                                />
                                <button
                                  className="icon-surface"
                                  type="button"
                                  aria-label={`Remove choice ${optionIndex + 1}`}
                                  disabled={(field.options || []).length <= 1}
                                  onClick={() =>
                                    change(index, {
                                      options: (field.options || []).filter(
                                        (_, i) => i !== optionIndex,
                                      ),
                                    })
                                  }
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                    {["text", "textarea"].includes(field.type) && (
                      <>
                        <Field
                          label="Minimum characters"
                          htmlFor={`${field.clientId}-minlength`}
                        >
                          <Input
                            id={`${field.clientId}-minlength`}
                            type="number"
                            min="0"
                            value={field.validation?.minLength ?? ""}
                            onChange={(e) =>
                              change(index, {
                                validation: {
                                  ...field.validation,
                                  minLength: e.target.value
                                    ? Number(e.target.value)
                                    : undefined,
                                },
                              })
                            }
                          />
                        </Field>
                        <Field
                          label="Maximum characters"
                          htmlFor={`${field.clientId}-maxlength`}
                        >
                          <Input
                            id={`${field.clientId}-maxlength`}
                            type="number"
                            min="1"
                            value={field.validation?.maxLength ?? ""}
                            onChange={(e) =>
                              change(index, {
                                validation: {
                                  ...field.validation,
                                  maxLength: e.target.value
                                    ? Number(e.target.value)
                                    : undefined,
                                },
                              })
                            }
                          />
                        </Field>
                      </>
                    )}
                    {field.type === "number" && (
                      <>
                        <Field label="Minimum value" htmlFor={`${field.clientId}-min`}>
                          <Input
                            id={`${field.clientId}-min`}
                            type="number"
                            value={field.validation?.min ?? ""}
                            onChange={(e) =>
                              change(index, {
                                validation: {
                                  ...field.validation,
                                  min: e.target.value
                                    ? Number(e.target.value)
                                    : undefined,
                                },
                              })
                            }
                          />
                        </Field>
                        <Field label="Maximum value" htmlFor={`${field.clientId}-max`}>
                          <Input
                            id={`${field.clientId}-max`}
                            type="number"
                            value={field.validation?.max ?? ""}
                            onChange={(e) =>
                              change(index, {
                                validation: {
                                  ...field.validation,
                                  max: e.target.value
                                    ? Number(e.target.value)
                                    : undefined,
                                },
                              })
                            }
                          />
                        </Field>
                      </>
                    )}
                  </div>
                </div>
              ))}
              <div style={{ marginTop: 17 }}>
                <h3 style={{ font: "700 11px Manrope", marginBottom: 10 }}>Quick add</h3>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {presets.map((p) => (
                    <Button
                      key={p.label}
                      variant="secondary"
                      disabled={
                        fields.some(
                          (f) => f.label.toLowerCase() === p.label.toLowerCase(),
                        ) || fields.length >= 30
                      }
                      onClick={() =>
                        add(
                          p.type,
                          p.label,
                          "options" in p ? [...p.options] : undefined,
                          "validation" in p ? { ...p.validation } : undefined,
                        )
                      }
                    >
                      <Plus size={12} />
                      {p.label}
                    </Button>
                  ))}
                </div>
              </div>
            </Card>
            <div className="form-footer">
              <span className="field-hint">
                {dirty ? "Unsaved changes" : "All changes saved"}
              </span>
              <div className="heading-actions">
                <Button
                  variant="secondary"
                  disabled={!dirty}
                  onClick={() => setFields(structuredClone(saved))}
                >
                  Discard
                </Button>
                <Button
                  onClick={() => mutation.mutate()}
                  loading={mutation.isPending}
                  disabled={!dirty}
                >
                  <Save size={14} /> Save form
                </Button>
              </div>
            </div>
          </div>
          <Card className="builder-preview">
            <div className="preview-controls">
              <strong>Form preview</strong>
              <span>Guest view</span>
            </div>
            <div className="preview-frame" style={{ padding: 17 }}>
              <DynamicForm
                fields={previewFields}
                onSubmit={() => notify.success("Preview validation is working.")}
                submitLabel="Register"
              />
            </div>
          </Card>
        </div>
      )}
    </>
  );
}
