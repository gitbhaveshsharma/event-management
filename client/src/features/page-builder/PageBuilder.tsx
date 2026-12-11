import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  Image,
  Pencil,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Link, useBlocker } from "react-router-dom";
import { eventsApi } from "../../api/events";
import { pageApi } from "../../api/page";
import { uploadApi } from "../../api/uploads";
import type { Page, Section, SectionType } from "../../api/types";
import {
  Button,
  Card,
  ErrorState,
  Field,
  Input,
  Modal,
  Select,
  Spinner,
  Textarea,
} from "../../components/ui";
import { notify } from "../../lib/notify";
import { createId, errorMessage } from "../../lib/utils";
import { EventLandingView } from "../public-event/EventLandingView";

const sectionNames: Record<SectionType, string> = {
  about: "About",
  schedule: "Schedule",
  speakers: "Speakers",
  sponsors: "Sponsors",
  venue: "Venue",
  faqs: "FAQs",
  contact: "Contact",
};
function newSection(type: SectionType, index: number): Section {
  const base = {
    id: createId(),
    type,
    title: sectionNames[type],
    enabled: true,
    order: index,
  };
  const content: Record<string, unknown> = {
    about: { body: "", highlights: [] },
    schedule: { items: [] },
    speakers: { items: [] },
    sponsors: { items: [] },
    venue: { address: "", mapUrl: "", notes: "" },
    faqs: { items: [] },
    contact: { email: "", phone: "", website: "" },
  }[type];
  return { ...base, content };
}
const stringValue = (value: unknown) => (typeof value === "string" ? value : "");
const templates: { id: Page["template"]; name: string; description: string }[] = [
  { id: "classic", name: "Classic", description: "Warm and balanced" },
  { id: "modern", name: "Modern", description: "Centered and spacious" },
  { id: "editorial", name: "Editorial", description: "Refined and text-led" },
  { id: "immersive", name: "Immersive", description: "Full-bleed and bold" },
];
const templateAlignment = (template: Page["template"]) =>
  template === "modern" || template === "immersive" ? "center" : "left";
const templatePadding = (template: Page["template"]) =>
  template === "immersive" || template === "editorial" ? "spacious" : "comfortable";
export default function PageBuilder({ id }: { id: string }) {
  const query = useQuery({
    queryKey: ["page", id],
    queryFn: () => pageApi.get(id),
  });
  const eventQuery = useQuery({
    queryKey: ["event", id],
    queryFn: () => eventsApi.get(id),
  });
  const [page, setPage] = useState<Page>();
  const [view, setView] = useState<"edit" | "preview">("edit");
  const [previewWidth, setPreviewWidth] = useState<"desktop" | "tablet" | "mobile">(
    "desktop",
  );
  const [savedPage, setSavedPage] = useState<Page>();
  const qc = useQueryClient();
  useEffect(() => {
    if (query.data) {
      setPage(structuredClone(query.data));
      setSavedPage(structuredClone(query.data));
    }
  }, [query.data]);
  const dirty =
    !!page && !!savedPage && JSON.stringify(page) !== JSON.stringify(savedPage);
  const blocker = useBlocker(dirty);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  const save = useMutation({
    mutationFn: () => pageApi.save(id, page!),
    onSuccess: async (data) => {
      setPage(data);
      setSavedPage(structuredClone(data));
      notify.success("Landing page saved.");
      await qc.invalidateQueries({ queryKey: ["page", id] });
    },
    onError: (e) => notify.error(errorMessage(e)),
  });
  const update = (fn: (old: Page) => Page) => setPage((old) => (old ? fn(old) : old));
  const upload = async (file: File, apply: (url: string) => void) => {
    if (
      file.size > 5 * 1024 * 1024 ||
      !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)
    ) {
      notify.error("Choose a JPEG, PNG, WebP or GIF under 5 MB.");
      return;
    }
    const promise = uploadApi.image(file);
    notify.promise(
      promise,
      {
        loading: "Uploading image…",
        success: "Image uploaded.",
        error: "Could not upload this image.",
      },
      "page-upload",
    );
    try {
      apply(await promise);
    } catch {
      /* Toast reports upload failure. */
    }
  };
  if (query.isError || eventQuery.isError)
    return (
      <ErrorState
        retry={() => {
          void query.refetch();
          void eventQuery.refetch();
        }}
      />
    );
  if (query.isPending || eventQuery.isPending || !page || !eventQuery.data)
    return <Spinner />;
  const event = eventQuery.data;
  const add = (type: SectionType) =>
    update((p) => ({
      ...p,
      sections: [...p.sections, newSection(type, p.sections.length)],
    }));
  const move = (index: number, delta: number) =>
    update((p) => {
      const sections = [...p.sections];
      const target = index + delta;
      if (target < 0 || target >= sections.length) return p;
      [sections[index], sections[target]] = [sections[target], sections[index]];
      return { ...p, sections: sections.map((s, i) => ({ ...s, order: i })) };
    });
  const patchSection = (index: number, patch: Partial<Section>) =>
    update((p) => ({
      ...p,
      sections: p.sections.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    }));
  const fillFromEvent = () => {
    update((current) => {
      const sections = [...current.sections];
      const fillIfEmpty = (type: SectionType, values: Record<string, unknown>) => {
        const index = sections.findIndex((section) => section.type === type);
        const section = index >= 0 ? sections[index] : newSection(type, sections.length);
        const content = { ...section.content };
        for (const [key, value] of Object.entries(values)) {
          const oldValue = content[key];
          const empty =
            oldValue == null ||
            oldValue === "" ||
            (Array.isArray(oldValue) && oldValue.length === 0);
          if (empty && value != null && value !== "") content[key] = value;
        }
        const filled = { ...section, content };
        if (index >= 0) sections[index] = filled;
        else sections.push(filled);
      };
      fillIfEmpty("about", { body: event.description || "" });
      fillIfEmpty("venue", {
        address:
          event.mode === "online"
            ? event.onlineLink || "Online event"
            : event.venue || "",
        notes: event.date
          ? `${new Intl.DateTimeFormat(undefined, { dateStyle: "full" }).format(new Date(event.date))}${event.startTime ? ` · ${event.startTime}` : ""}${event.endTime ? `–${event.endTime}` : ""}`
          : "",
      });
      fillIfEmpty("contact", {
        email: event.contactEmail || "",
        phone: event.contactPhone || "",
      });
      const time = [event.startTime, event.endTime].filter(Boolean).join(" – ");
      fillIfEmpty("schedule", {
        items:
          time && event.title
            ? [{ time, title: event.title, description: "Event program" }]
            : [],
      });
      return {
        ...current,
        sections: sections.map((section, order) => ({ ...section, order })),
      };
    });
    notify.success("Available event details were added to empty page sections.");
  };
  return (
    <>
      <Modal
        open={blocker.state === "blocked"}
        close={() => blocker.reset?.()}
        title="Leave with unsaved changes?"
      >
        <p className="modal-copy">Your landing page edits haven’t been saved yet.</p>
        <div className="modal-actions">
          <Button variant="secondary" onClick={() => blocker.reset?.()}>
            Stay here
          </Button>
          <Button variant="danger" onClick={() => blocker.proceed?.()}>
            Leave page
          </Button>
        </div>
      </Modal>
      <div className="page-heading">
        <div>
          <div className="eyebrow">Event design</div>
          <h1 className="page-title">Landing page</h1>
          <p className="page-subtitle">Shape a clear, welcoming page for your guests.</p>
        </div>
        <div className="heading-actions">
          <Link className="button button-secondary" to={`/app/events/${id}/preview`}>
            <Eye size={14} /> Full preview
          </Link>
          <Button
            onClick={() => save.mutate()}
            loading={save.isPending}
            disabled={!dirty}
          >
            <Save size={14} /> Save page
          </Button>
        </div>
      </div>
      <div className="builder-mode-tabs" role="tablist" aria-label="Page builder view">
        <button
          type="button"
          role="tab"
          aria-selected={view === "edit"}
          className={view === "edit" ? "active" : ""}
          onClick={() => setView("edit")}
        >
          <Pencil size={14} /> Edit
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={view === "preview"}
          className={view === "preview" ? "active" : ""}
          onClick={() => setView("preview")}
        >
          <Eye size={14} /> Preview
        </button>
      </div>
      {view === "edit" ? (
        <div className="page-editor">
          <Card className="form-card">
            <div className="section-head">
              <div>
                <h2>First impression</h2>
                <p className="field-hint">
                  Choose a visual style, then refine the guest-facing introduction.
                </p>
              </div>
            </div>
            <div className="form-grid">
              <div className="span-2">
                <span className="field-label">Choose a page style</span>
                <div
                  className="template-choice-grid"
                  role="group"
                  aria-label="Page style"
                >
                  {templates.map((template) => (
                    <button
                      key={template.id}
                      type="button"
                      aria-pressed={page.template === template.id}
                      className={`template-choice ${page.template === template.id ? "active" : ""}`}
                      onClick={() => update((p) => ({ ...p, template: template.id }))}
                    >
                      <span className={`template-swatch template-swatch-${template.id}`}>
                        <span />
                        <i />
                        <i />
                      </span>
                      <strong>{template.name}</strong>
                      <span>{template.description}</span>
                    </button>
                  ))}
                </div>
              </div>
              <Field label="Font" htmlFor="font">
                <Select
                  id="font"
                  value={page.theme.fontFamily}
                  onChange={(e) =>
                    update((p) => ({
                      ...p,
                      theme: {
                        ...p.theme,
                        fontFamily: e.target.value as Page["theme"]["fontFamily"],
                      },
                    }))
                  }
                >
                  {["Inter", "Arial", "Roboto", "Lato", "Georgia", "Merriweather"].map(
                    (font) => (
                      <option key={font}>{font}</option>
                    ),
                  )}
                </Select>
              </Field>
              <Field label="Text alignment" htmlFor="hero-alignment">
                <Select
                  id="hero-alignment"
                  value={page.textAlignment || templateAlignment(page.template)}
                  onChange={(e) =>
                    update((p) => ({
                      ...p,
                      textAlignment: e.target.value as Page["textAlignment"],
                    }))
                  }
                >
                  <option value="left">Left</option>
                  <option value="center">Center</option>
                  <option value="right">Right</option>
                </Select>
              </Field>
              <Field label="Hero padding" htmlFor="hero-padding">
                <Select
                  id="hero-padding"
                  value={page.heroPadding || templatePadding(page.template)}
                  onChange={(e) =>
                    update((p) => ({
                      ...p,
                      heroPadding: e.target.value as Page["heroPadding"],
                    }))
                  }
                >
                  <option value="compact">Compact</option>
                  <option value="comfortable">Comfortable</option>
                  <option value="spacious">Spacious</option>
                </Select>
              </Field>
              <div className="span-2">
                <Field label="Headline" htmlFor="headline">
                  <Input
                    id="headline"
                    value={page.headline}
                    onChange={(e) => update((p) => ({ ...p, headline: e.target.value }))}
                  />
                </Field>
              </div>
              <div className="span-2">
                <Field label="Subheadline" htmlFor="subheadline">
                  <Textarea
                    id="subheadline"
                    value={page.subheadline || ""}
                    onChange={(e) =>
                      update((p) => ({ ...p, subheadline: e.target.value }))
                    }
                  />
                </Field>
              </div>
              <div className="span-2">
                <Field label="Hero background" htmlFor="hero-source">
                  <Select
                    id="hero-source"
                    value={
                      page.heroImageSource ||
                      (page.heroImageUrl ? "custom" : "event-banner")
                    }
                    onChange={(e) =>
                      update((p) => ({
                        ...p,
                        heroImageSource: e.target.value as Page["heroImageSource"],
                      }))
                    }
                  >
                    <option value="event-banner">Use event banner</option>
                    <option value="custom">Choose a different image</option>
                    <option value="none">Use a color background</option>
                  </Select>
                </Field>
                {(page.heroImageSource ||
                  (page.heroImageUrl ? "custom" : "event-banner")) === "event-banner" &&
                  (event.bannerUrl ? (
                    <div className="hero-source-preview">
                      <img src={event.bannerUrl} alt="Current event banner" />
                      <span>
                        <Image size={14} /> Using the event banner as the hero background
                      </span>
                    </div>
                  ) : (
                    <p className="field-hint">
                      No event banner yet. Add one in Event details, or choose a different
                      image above.
                    </p>
                  ))}
                {(page.heroImageSource ||
                  (page.heroImageUrl ? "custom" : "event-banner")) === "custom" && (
                  <div className="hero-custom-fields">
                    <Field label="Custom image URL" htmlFor="hero">
                      <Input
                        id="hero"
                        value={page.heroImageUrl || ""}
                        onChange={(e) =>
                          update((p) => ({ ...p, heroImageUrl: e.target.value }))
                        }
                        placeholder="Paste an image URL"
                      />
                    </Field>
                    <Field label="Upload a custom image" htmlFor="hero-file">
                      <Input
                        id="hero-file"
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file)
                            void upload(file, (url) =>
                              update((p) => ({ ...p, heroImageUrl: url })),
                            );
                        }}
                      />
                      <p className="field-hint">JPEG, PNG, WebP or GIF · max 5 MB</p>
                    </Field>
                  </div>
                )}
                {page.heroImageSource === "none" && (
                  <p className="field-hint">
                    The hero will use the background color selected below.
                  </p>
                )}
              </div>
            </div>
            <div className="form-grid" style={{ marginTop: 15 }}>
              {(["primaryColor", "backgroundColor", "textColor"] as const).map((key) => (
                <Field key={key} label={key.replace("Color", " color")} htmlFor={key}>
                  <div style={{ display: "flex", gap: 7 }}>
                    <Input
                      id={key}
                      type="color"
                      value={page.theme[key]}
                      style={{ width: 44, padding: 4 }}
                      onChange={(e) =>
                        update((p) => ({
                          ...p,
                          theme: { ...p.theme, [key]: e.target.value },
                        }))
                      }
                    />
                    <Input
                      aria-label={`${key} hex`}
                      value={page.theme[key]}
                      onChange={(e) =>
                        update((p) => ({
                          ...p,
                          theme: { ...p.theme, [key]: e.target.value },
                        }))
                      }
                    />
                  </div>
                </Field>
              ))}
            </div>
          </Card>
          <Card className="form-card" style={{ marginTop: 14 }}>
            <div className="section-head">
              <div>
                <h2>Page sections</h2>
                <p className="field-hint">
                  Add, reorder and edit what guests can explore. You can start with your
                  saved event details.
                </p>
              </div>
              <div className="heading-actions page-section-actions">
                <Button variant="secondary" onClick={fillFromEvent}>
                  <Sparkles size={14} /> Use event details
                </Button>
                <Select
                  aria-label="Add a section"
                  value=""
                  onChange={(e) => {
                    if (e.target.value) add(e.target.value as SectionType);
                  }}
                  style={{ width: 145 }}
                >
                  <option value="">Add section</option>
                  {(Object.keys(sectionNames) as SectionType[])
                    .filter((type) => !page.sections.some((s) => s.type === type))
                    .map((type) => (
                      <option key={type} value={type}>
                        {sectionNames[type]}
                      </option>
                    ))}
                </Select>
              </div>
            </div>
            {page.sections.map((section, index) => (
              <SectionEditor
                key={section.id}
                section={section}
                index={index}
                length={page.sections.length}
                onChange={(patch) => patchSection(index, patch)}
                onMove={(delta) => move(index, delta)}
                onUpload={(file, apply) => void upload(file, apply)}
                onDelete={() =>
                  update((p) => ({
                    ...p,
                    sections: p.sections
                      .filter((_, i) => i !== index)
                      .map((s, i) => ({ ...s, order: i })),
                  }))
                }
              />
            ))}
          </Card>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginTop: 12,
            }}
          >
            <span className="field-hint">
              {dirty ? "Unsaved changes" : "All changes saved"}
            </span>
            <div className="heading-actions">
              <Button
                variant="secondary"
                disabled={!dirty}
                onClick={() => setPage(structuredClone(savedPage!))}
              >
                Discard
              </Button>
              <Button
                onClick={() => save.mutate()}
                loading={save.isPending}
                disabled={!dirty}
              >
                <Save size={14} /> Save page
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <Card className="builder-preview builder-preview-only">
          <div className="preview-controls">
            <strong>Live preview</strong>
            <div
              className="preview-width-controls"
              role="group"
              aria-label="Preview width"
            >
              {(["desktop", "tablet", "mobile"] as const).map((width) => (
                <button
                  key={width}
                  className={previewWidth === width ? "active" : ""}
                  onClick={() => setPreviewWidth(width)}
                >
                  {width}
                </button>
              ))}
            </div>
          </div>
          <div
            className="preview-frame"
            style={{
              maxWidth:
                previewWidth === "desktop"
                  ? "none"
                  : previewWidth === "tablet"
                    ? "700px"
                    : "390px",
              margin: "0 auto",
            }}
          >
            <EventLandingView event={event} page={page} />
          </div>
        </Card>
      )}
    </>
  );
}

function SectionEditor({
  section,
  index,
  length,
  onChange,
  onMove,
  onUpload,
  onDelete,
}: {
  section: Section;
  index: number;
  length: number;
  onChange: (patch: Partial<Section>) => void;
  onMove: (delta: number) => void;
  onUpload: (file: File, apply: (url: string) => void) => void;
  onDelete: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const content = section.content;
  const put = (key: string, value: unknown) =>
    onChange({ content: { ...content, [key]: value } });
  const repeat = Array.isArray(content.items)
    ? (content.items as Record<string, unknown>[])
    : [];
  const schema: Record<string, string[]> = {
    schedule: ["time", "title", "description"],
    speakers: ["name", "role", "bio", "photoUrl"],
    sponsors: ["name", "logoUrl", "websiteUrl"],
    faqs: ["question", "answer"],
  };
  return (
    <div className="builder-row">
      <div className="builder-row-head">
        <strong>{sectionNames[section.type]}</strong>
        <label className="inline-control">
          <input
            type="checkbox"
            checked={section.enabled}
            onChange={(e) => onChange({ enabled: e.target.checked })}
          />{" "}
          Visible
        </label>
        <div className="builder-actions">
          <button
            className="icon-surface"
            aria-label="Move section up"
            disabled={index === 0}
            onClick={() => onMove(-1)}
          >
            <ArrowUp size={13} />
          </button>
          <button
            className="icon-surface"
            aria-label="Move section down"
            disabled={index === length - 1}
            onClick={() => onMove(1)}
          >
            <ArrowDown size={13} />
          </button>
          <button
            className="icon-surface"
            aria-label="Remove section"
            onClick={() => setConfirming(true)}
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
      <div className="form-grid">
        <Field label="Section heading" htmlFor={`${section.id}-title`}>
          <Input
            id={`${section.id}-title`}
            value={section.title}
            onChange={(e) => onChange({ title: e.target.value })}
          />
        </Field>
        {section.type === "about" && (
          <div className="span-2">
            <Field label="About text" htmlFor={`${section.id}-body`}>
              <Textarea
                id={`${section.id}-body`}
                value={stringValue(content.body)}
                onChange={(e) => put("body", e.target.value)}
              />
            </Field>
          </div>
        )}
        {section.type === "venue" && (
          <>
            <Field label="Address" htmlFor={`${section.id}-address`}>
              <Input
                id={`${section.id}-address`}
                value={stringValue(content.address)}
                onChange={(e) => put("address", e.target.value)}
              />
            </Field>
            <Field label="Notes" htmlFor={`${section.id}-notes`}>
              <Input
                id={`${section.id}-notes`}
                value={stringValue(content.notes)}
                onChange={(e) => put("notes", e.target.value)}
              />
            </Field>
          </>
        )}
        {section.type === "contact" &&
          ["email", "phone", "website"].map((key) => (
            <Field key={key} label={key} htmlFor={`${section.id}-${key}`}>
              <Input
                id={`${section.id}-${key}`}
                value={stringValue(content[key])}
                onChange={(e) => put(key, e.target.value)}
              />
            </Field>
          ))}
        {schema[section.type] && (
          <div className="span-2">
            <div className="section-head" style={{ marginBottom: 8 }}>
              <strong style={{ fontSize: 10 }}>Items</strong>
              <Button
                variant="secondary"
                onClick={() =>
                  put("items", [
                    ...repeat,
                    Object.fromEntries(schema[section.type].map((k) => [k, ""])),
                  ])
                }
              >
                <Plus size={13} /> Add item
              </Button>
            </div>
            {repeat.map((item, i) => (
              <div key={i} className="builder-row" style={{ padding: 9 }}>
                <div className="form-grid">
                  {schema[section.type].map((key) => (
                    <Field key={key} label={key} htmlFor={`${section.id}-${i}-${key}`}>
                      <Input
                        id={`${section.id}-${i}-${key}`}
                        type={key.toLowerCase().includes("url") ? "url" : "text"}
                        value={stringValue(item[key])}
                        onChange={(e) =>
                          put(
                            "items",
                            repeat.map((row, j) =>
                              j === i ? { ...row, [key]: e.target.value } : row,
                            ),
                          )
                        }
                      />
                      {["photoUrl", "logoUrl"].includes(key) && (
                        <Input
                          aria-label={`Upload ${key}`}
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file)
                              onUpload(file, (url) =>
                                put(
                                  "items",
                                  repeat.map((row, j) =>
                                    j === i ? { ...row, [key]: url } : row,
                                  ),
                                ),
                              );
                          }}
                        />
                      )}
                    </Field>
                  ))}
                </div>
                <button
                  className="icon-button"
                  aria-label="Remove item"
                  onClick={() =>
                    put(
                      "items",
                      repeat.filter((_, j) => j !== i),
                    )
                  }
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
      <Modal
        open={confirming}
        close={() => setConfirming(false)}
        title="Remove this section?"
      >
        <p className="modal-copy">
          “{section.title}” will be removed from the event page.
        </p>
        <div className="modal-actions">
          <Button variant="secondary" onClick={() => setConfirming(false)}>
            Keep section
          </Button>
          <Button variant="danger" onClick={onDelete}>
            Remove section
          </Button>
        </div>
      </Modal>
    </div>
  );
}
