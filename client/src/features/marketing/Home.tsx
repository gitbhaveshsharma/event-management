import { ArrowRight, CalendarDays, Check, MapPin, Ticket } from "lucide-react";
import { Link } from "react-router-dom";
import { MarketingHeader } from "../../components/layout/Shell";

export default function Home() {
  return (
    <div className="marketing-page">
      <MarketingHeader />
      <main className="hero-home">
        <div className="hero-copy">
          <div className="eyebrow">A calmer way to bring people together</div>
          <h1>
            Make room for <em>good things.</em>
          </h1>
          <p>
            One thoughtful place to shape your event, welcome your guests and see what’s
            happening — from the first invite to the final attendee.
          </p>
          <div className="heading-actions">
            <Link className="button button-primary" to="/signup">
              Create your first event <ArrowRight size={15} />
            </Link>
            <Link className="button button-secondary" to="/login">
              Sign in to your space
            </Link>
          </div>
          <div
            style={{
              display: "flex",
              gap: 18,
              marginTop: 25,
              fontSize: 10,
              color: "#737b72",
            }}
          >
            <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <Check size={13} /> Simple event pages
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <Check size={13} /> Guest list included
            </span>
          </div>
        </div>
        <div className="hero-art" aria-label="Illustration of an event page">
          <div className="art-sun" />
          <div className="art-card art-main">
            <div
              style={{
                fontSize: 9,
                color: "#788277",
                letterSpacing: 1,
                textTransform: "uppercase",
              }}
            >
              Gathering no. 04
            </div>
            <div className="art-image" />
            <h3>Field notes for a better future</h3>
            <p>
              <CalendarDays
                size={11}
                style={{ display: "inline", verticalAlign: "middle" }}
              />{" "}
              &nbsp;Friday, September 18 · 6:30 PM
            </p>
            <div style={{ display: "flex", gap: 6, marginTop: 13 }}>
              <span
                style={{
                  height: 5,
                  width: 55,
                  background: "#dfe7dc",
                  borderRadius: 4,
                }}
              />
              <span
                style={{
                  height: 5,
                  width: 34,
                  background: "#eef0eb",
                  borderRadius: 4,
                }}
              />
            </div>
          </div>
          <div className="art-card art-small">
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <div
                style={{
                  height: 25,
                  width: 25,
                  borderRadius: "50%",
                  background: "#d9e4d7",
                }}
              />
              <div style={{ fontSize: 9, fontWeight: 700 }}>
                The guest list
                <div style={{ fontWeight: 400, color: "#858c83", marginTop: 3 }}>
                  128 attending
                </div>
              </div>
            </div>
            <div className="art-line" />
            <div className="art-line" style={{ width: "75%" }} />
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 8,
                color: "#718073",
                marginTop: 15,
              }}
            >
              <span>
                <Ticket
                  size={10}
                  style={{ display: "inline", verticalAlign: "middle" }}
                />{" "}
                General
              </span>
              <span>
                <MapPin
                  size={10}
                  style={{ display: "inline", verticalAlign: "middle" }}
                />{" "}
                Portland
              </span>
            </div>
          </div>
          <div className="art-stamp">g</div>
        </div>
      </main>
      <div className="marketing-footer">Gather the people. Make the moment.</div>
    </div>
  );
}
