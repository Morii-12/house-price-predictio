import type { PredictionRequest, PredictionResponse } from "../types/prediction";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000";

export class ApiError extends Error {}

export async function predictPrice(payload: PredictionRequest): Promise<PredictionResponse> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new ApiError("Could not reach the prediction server. Is the backend running?");
  }

  if (!response.ok) {
    let detail = "Prediction failed. Please check your inputs and try again.";
    try {
      const body = await response.json();
      if (body?.detail) detail = Array.isArray(body.detail) ? body.detail[0]?.msg ?? detail : body.detail;
    } catch {
      // keep default message
    }
    throw new ApiError(detail);
  }

  return response.json();
}
