import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { predictPrice, ApiError } from "../api/predictionClient";
import type { PredictionRequest } from "../types/prediction";
import locations from "../locations.json";

const FURNISHING_OPTIONS = ["Unfurnished", "Semi-Furnished", "Furnished"] as const;
const TRANSACTION_OPTIONS = ["Resale", "New Property", "Rent/Lease", "Other"] as const;
const OWNERSHIP_OPTIONS = ["Freehold", "Leasehold", "Co-operative Society", "Power Of Attorney"] as const;
const FACING_OPTIONS = ["East", "West", "North", "South", "North - East", "North - West", "South - East", "South -West"];

const sortedLocations = [...(locations as string[])].sort((a, b) => a.localeCompare(b));

type FormState = {
  location: string;
  carpetArea: string;
  floorNum: string;
  bathroom: string;
  balcony: string;
  furnishing: string;
  transaction: string;
  ownership: string;
  facing: string;
};

const initialState: FormState = {
  location: sortedLocations[0] ?? "other",
  carpetArea: "",
  floorNum: "",
  bathroom: "2",
  balcony: "1",
  furnishing: "Unfurnished",
  transaction: "Resale",
  ownership: "Freehold",
  facing: "East",
};

export default function PredictionForm() {
  const navigate = useNavigate();
  const [form, setForm] = useState<FormState>(initialState);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const update = (field: keyof FormState) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  function validate(): boolean {
    const next: Partial<Record<keyof FormState, string>> = {};

    if (!form.location) next.location = "Select a location.";
    if (!form.carpetArea || Number(form.carpetArea) <= 0) {
      next.carpetArea = "Enter a carpet area greater than 0.";
    }
    if (form.floorNum === "" || Number.isNaN(Number(form.floorNum))) {
      next.floorNum = "Enter the floor number (0 for ground).";
    }
    if (form.bathroom === "" || Number(form.bathroom) < 0) {
      next.bathroom = "Enter the number of bathrooms.";
    }
    if (form.balcony === "" || Number(form.balcony) < 0) {
      next.balcony = "Enter the number of balconies (0 if none).";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    if (!validate()) return;

    const payload: PredictionRequest = {
      location: form.location,
      carpet_area_sqft: Number(form.carpetArea),
      floor_num: Number(form.floorNum),
      bathroom: Number(form.bathroom),
      balcony: Number(form.balcony),
      furnishing: form.furnishing as PredictionRequest["furnishing"],
      transaction: form.transaction as PredictionRequest["transaction"],
      ownership: form.ownership as PredictionRequest["ownership"],
      facing: form.facing,
    };

    setLoading(true);
    try {
      const result = await predictPrice(payload);
      navigate("/result", { state: { request: payload, response: result } });
    } catch (err) {
      setSubmitError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="predict-form" onSubmit={handleSubmit} noValidate>
      <div className="field-grid">
        <label className="field">
          <span>Location</span>
          <select value={form.location} onChange={update("location")}>
            {sortedLocations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
          {errors.location && <em className="field-error">{errors.location}</em>}
        </label>

        <label className="field">
          <span>Carpet area (sqft)</span>
          <input
            type="number"
            min="1"
            step="any"
            placeholder="e.g. 1200"
            value={form.carpetArea}
            onChange={update("carpetArea")}
          />
          {errors.carpetArea && <em className="field-error">{errors.carpetArea}</em>}
        </label>

        <label className="field">
          <span>Floor</span>
          <input
            type="number"
            step="1"
            placeholder="0 = ground"
            value={form.floorNum}
            onChange={update("floorNum")}
          />
          {errors.floorNum && <em className="field-error">{errors.floorNum}</em>}
        </label>

        <label className="field">
          <span>Bathrooms</span>
          <input type="number" min="0" step="1" value={form.bathroom} onChange={update("bathroom")} />
          {errors.bathroom && <em className="field-error">{errors.bathroom}</em>}
        </label>

        <label className="field">
          <span>Balconies</span>
          <input type="number" min="0" step="1" value={form.balcony} onChange={update("balcony")} />
          {errors.balcony && <em className="field-error">{errors.balcony}</em>}
        </label>

        <label className="field">
          <span>Furnishing</span>
          <select value={form.furnishing} onChange={update("furnishing")}>
            {FURNISHING_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Transaction</span>
          <select value={form.transaction} onChange={update("transaction")}>
            {TRANSACTION_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Ownership</span>
          <select value={form.ownership} onChange={update("ownership")}>
            {OWNERSHIP_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Facing</span>
          <select value={form.facing} onChange={update("facing")}>
            {FACING_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </label>
      </div>

      {submitError && <p className="submit-error">{submitError}</p>}

      <button type="submit" className="submit-btn" disabled={loading}>
        {loading ? "Estimating…" : "Estimate price"}
      </button>
    </form>
  );
}
