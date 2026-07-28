export interface PredictionRequest {
  location: string;
  carpet_area_sqft: number;
  floor_num: number;
  bathroom: number;
  balcony: number;
  furnishing: "Furnished" | "Semi-Furnished" | "Unfurnished";
  transaction: "New Property" | "Resale" | "Other" | "Rent/Lease";
  ownership: "Freehold" | "Leasehold" | "Co-operative Society" | "Power Of Attorney";
  facing: string;
}

export interface PredictionResponse {
  predicted_price: number;
}
