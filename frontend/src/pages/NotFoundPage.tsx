import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <section className="not-found">
      <p className="eyebrow">404</p>
      <h1>This blueprint doesn't exist.</h1>
      <p className="lede">The page you're looking for isn't part of this plan.</p>
      <Link to="/" className="back-link">
        ← Back to the estimator
      </Link>
    </section>
  );
}
