import { Link } from "react-router-dom";
import { MarketingHeader } from "../../components/layout/Shell";
export default function Missing() {
  return (
    <div className="marketing-page">
      <MarketingHeader />
      <div className="empty-state" style={{ paddingTop: 100 }}>
        <div className="eyebrow">404 · Page not found</div>
        <h3>That page has wandered off.</h3>
        <p>It may have moved, or the address may be incorrect.</p>
        <Link className="button button-primary" to="/">
          Return home
        </Link>
      </div>
    </div>
  );
}
