import { useEffect } from "react";
import { CalendarDays, Clock3, Globe2, MapPin } from "lucide-react";
import type { Event, Page, PublicEvent, Section } from "../../api/types";
import { formatDate, safeUrl } from "../../lib/utils";

type LandingEvent = Partial<PublicEvent["event"]> & Pick<Event, "title" | "mode">;
export function EventLandingView({
  event,
  page,
  withSections = true,
}: {
  event: LandingEvent;
  page: Page;
  withSections?: boolean;
}) {
  const heroImage =
    page.heroImageSource === "none"
      ? undefined
      : page.heroImageSource === "event-banner"
        ? safeUrl(event.bannerUrl)
        : page.heroImageSource === "custom"
          ? safeUrl(page.heroImageUrl)
          : safeUrl(page.heroImageUrl) || safeUrl(event.bannerUrl);
  const defaultAlignment =
    page.template === "modern" || page.template === "immersive" ? "center" : "left";
  const defaultPadding =
    page.template === "immersive" || page.template === "editorial"
      ? "spacious"
      : page.template === "modern"
        ? "comfortable"
        : "comfortable";
  const alignment = page.textAlignment || defaultAlignment;
  const padding = page.heroPadding || defaultPadding;
  useEffect(() => {
    if (["Arial", "Georgia"].includes(page.theme.fontFamily)) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(page.theme.fontFamily)}:wght@400;500;600;700;800&display=swap`;
    link.dataset.gatherFont = page.theme.fontFamily;
    document.querySelector("link[data-gather-font]")?.remove();
    document.head.append(link);
  }, [page.theme.fontFamily]);
  return (
    <>
      <div
        className={`public-hero template-${page.template} hero-align-${alignment} hero-padding-${padding} ${heroImage ? "has-image" : ""}`}
        style={{
          backgroundColor: page.theme.backgroundColor,
          backgroundImage: heroImage ? `url(${heroImage})` : undefined,
          color: heroImage ? "#ffffff" : page.theme.textColor,
          fontFamily: page.theme.fontFamily,
          textAlign: alignment,
        }}
      >
        {heroImage && <div className="public-hero-shade" />}
        <div className="public-hero-content">
          <div
            className="eyebrow"
            style={{ color: heroImage ? "#f2d9a8" : page.theme.primaryColor }}
          >
            {event.category || "A gathering by invitation"}
          </div>
          <h1>{page.headline || event.title}</h1>
          <p>{page.subheadline || event.description}</p>
          <div className="public-meta">
            {event.date && (
              <span>
                <CalendarDays size={14} />
                {formatDate(event.date)}
              </span>
            )}
            {event.startTime && (
              <span>
                <Clock3 size={14} />
                {event.startTime}
                {event.endTime ? ` – ${event.endTime}` : ""}
              </span>
            )}
            <span>
              {event.mode === "online" ? <Globe2 size={14} /> : <MapPin size={14} />}{" "}
              {event.mode === "online" ? "Online" : event.venue || "Venue details soon"}
            </span>
          </div>
        </div>
      </div>
      {withSections && <EventSections page={page} template={page.template} />}
    </>
  );
}
export function EventSections({
  page,
  template = page.template,
}: {
  page: Page;
  template?: Page["template"];
}) {
  return (
    <div
      className={`public-sections template-sections-${template}`}
      style={{ fontFamily: page.theme.fontFamily, color: page.theme.textColor }}
    >
      {[...page.sections]
        .filter((section) => section.enabled)
        .sort((a, b) => a.order - b.order)
        .map((section) => (
          <SectionView key={section.id} section={section} />
        ))}
    </div>
  );
}
function text(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(text).join(" · ");
  return "";
}
function SectionView({ section }: { section: Section }) {
  const content = section.content;
  const items = Array.isArray(content.items)
    ? (content.items as Record<string, unknown>[])
    : [];
  return (
    <section className={`landing-section landing-section-${section.type}`}>
      <h2>{section.title}</h2>
      {section.type === "about" && (
        <>
          <p>{text(content.body)}</p>
          {Array.isArray(content.highlights) && (
            <ul>
              {content.highlights.map((x, i) => (
                <li key={i}>{text(x)}</li>
              ))}
            </ul>
          )}
        </>
      )}
      {section.type === "venue" && (
        <>
          <p>{text(content.address)}</p>
          <p>{text(content.notes)}</p>
          {safeUrl(text(content.mapUrl)) && (
            <a
              href={safeUrl(text(content.mapUrl))}
              target="_blank"
              rel="noopener noreferrer"
              className="subtle-link"
            >
              View map
            </a>
          )}
        </>
      )}
      {section.type === "contact" && (
        <p>
          {[content.email, content.phone, content.website]
            .filter(Boolean)
            .map(text)
            .join(" · ")}
        </p>
      )}
      {["schedule", "speakers", "sponsors", "faqs"].includes(section.type) && (
        <div className="section-grid">
          {items.map((item, i) => (
            <div key={i} className="card" style={{ padding: 14 }}>
              {section.type === "speakers" && safeUrl(text(item.photoUrl)) && (
                <img
                  src={safeUrl(text(item.photoUrl))}
                  alt={text(item.name)}
                  width="64"
                  height="64"
                  loading="lazy"
                  style={{
                    width: 64,
                    height: 64,
                    objectFit: "cover",
                    borderRadius: "50%",
                    marginBottom: 10,
                  }}
                />
              )}
              {section.type === "sponsors" && safeUrl(text(item.logoUrl)) && (
                <img
                  src={safeUrl(text(item.logoUrl))}
                  alt={text(item.name)}
                  width="140"
                  height="60"
                  loading="lazy"
                  style={{
                    maxWidth: 140,
                    maxHeight: 60,
                    objectFit: "contain",
                    marginBottom: 10,
                  }}
                />
              )}
              {Object.entries(item)
                .filter(([key]) => !key.toLowerCase().includes("url"))
                .map(([key, value]) => (
                  <div key={key}>
                    <strong style={{ fontSize: 11 }}>{text(value)}</strong>
                  </div>
                ))}
              {section.type === "sponsors" && safeUrl(text(item.websiteUrl)) && (
                <a
                  href={safeUrl(text(item.websiteUrl))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="subtle-link"
                  style={{ display: "inline-flex", marginTop: 8 }}
                >
                  Visit sponsor
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
