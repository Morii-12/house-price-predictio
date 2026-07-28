import { useEffect, useRef, useState } from "react";
import { Link, useLocation, Navigate } from "react-router-dom";
import type { PredictionRequest, PredictionResponse } from "../types/prediction";

type LocationState = {
  request: PredictionRequest;
  response: PredictionResponse;
};

function formatINR(value: number): string {
  if (value >= 1e7) return `₹${(value / 1e7).toFixed(2)} Cr`;
  if (value >= 1e5) return `₹${(value / 1e5).toFixed(2)} Lac`;
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

function useCountUp(target: number, durationMs = 900) {
  const [value, setValue] = useState(0);
  const frame = useRef<number>();

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) {
      setValue(target);
      return;
    }
    const start = performance.now();
    function tick(now: number) {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(target * eased);
      if (progress < 1) frame.current = requestAnimationFrame(tick);
    }
    frame.current = requestAnimationFrame(tick);
    return () => {
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, [target, durationMs]);

  return value;
}

export default function ResultPage() {
  const location = useLocation();
  const state = location.state as LocationState | null;
  const animated = useCountUp(state?.response.predicted_price ?? 0);

  if (!state) {
    return <Navigate to="/" replace />;
  }

  const { request, response } = state;

  return (
    <section className="result-page">
      <p className="eyebrow">Estimated market price</p>
      <div className="price-card">
        <div className="blueprint-lines" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <p className="price-figure">{formatINR(animated)}</p>
        <p className="price-exact">≈ ₹{Math.round(response.predicted_price).toLocaleString("en-IN")}</p>
      </div>

      <dl className="summary-list">
        <div>
          <dt>Location</dt>
          <dd>{request.location}</dd>
        </div>
        <div>
          <dt>Carpet area</dt>
          <dd>{request.carpet_area_sqft} sqft</dd>
        </div>
        <div>
          <dt>Floor</dt>
          <dd>{request.floor_num}</dd>
        </div>
        <div>
          <dt>Bathrooms / Balconies</dt>
          <dd>
            {request.bathroom} / {request.balcony}
          </dd>
        </div>
        <div>
          <dt>Furnishing</dt>
          <dd>{request.furnishing}</dd>
        </div>
        <div>
          <dt>Transaction</dt>
          <dd>{request.transaction}</dd>
        </div>
      </dl>

      <Link to="/" className="back-link">
        ← Estimate another property
      </Link>
    </section>
  );
}
