# House Price Prediction — End-to-End ML Web App

Predicts the market price of a residential property in India from a handful of listing
details (location, carpet area, floor, bathrooms, furnishing, etc.), trained on ~187K real
listings scraped from property portals.

**Live flow:** fill in a form → FastAPI backend runs the request through a trained
scikit-learn pipeline → predicted price is shown on screen.

## Overview

| Layer     | What it does                                                                 |
|-----------|-------------------------------------------------------------------------------|
| Notebook  | Cleans the raw dataset, engineers features, trains/compares 2 models, exports `house_price.pkl` |
| Backend   | FastAPI service that loads the pickled pipeline once at startup and serves `/predict` |
| Frontend  | React + TypeScript form that collects property details and displays the estimate |

## Architecture

```
┌─────────────────┐      POST /predict       ┌──────────────────┐      joblib.load       ┌────────────────────┐
│  React frontend  │ ───────────────────────▶ │  FastAPI backend │ ─────────────────────▶ │  house_price.pkl    │
│  (Vite, :5173)   │ ◀─────────────────────── │  (:8000)         │                        │  (sklearn Pipeline) │
└─────────────────┘      { predicted_price }  └──────────────────┘                        └────────────────────┘
                                                                                             trained in
                                                                                             notebooks/house_price_model.ipynb
```

## Tech stack

- **Data / ML:** pandas, scikit-learn (`Pipeline` + `ColumnTransformer`), joblib, matplotlib/seaborn
- **Backend:** FastAPI, Pydantic v2, pydantic-settings, uvicorn, pytest
- **Frontend:** React 18, TypeScript, Vite, react-router-dom

## Project structure

```
house-price-project/
├── notebooks/
│   ├── house_price_model.ipynb   # cleaning, EDA, training, evaluation, export
│   └── data/house_prices.csv     # NOT committed — see "Dataset" below
├── backend/
│   ├── app/
│   │   ├── main.py                    # FastAPI app, CORS, model loaded at startup (lifespan)
│   │   ├── api/routes/prediction.py   # GET /health, POST /predict
│   │   ├── core/config.py             # settings from .env
│   │   ├── schemas/prediction.py      # PredictionRequest / PredictionResponse
│   │   ├── services/preprocessing.py  # request → one-row DataFrame
│   │   ├── services/inference.py      # load .pkl, run predict
│   │   └── utils/logging_config.py
│   ├── models/house_price.pkl
│   ├── models/locations.json
│   ├── tests/test_prediction.py
│   ├── requirements.txt
│   ├── .env.example
│   └── Dockerfile
└── frontend/
    ├── src/
    │   ├── api/predictionClient.ts
    │   ├── components/PredictionForm.tsx
    │   ├── pages/{HomePage,ResultPage,NotFoundPage}.tsx
    │   ├── types/prediction.ts
    │   └── App.tsx
    ├── .env.example
    └── package.json
```

## Dataset

[House Price by Juhi Bhojani](https://www.kaggle.com/datasets/juhibhojani/house-price) — ~187K
property listings from India. The raw CSV is **not committed** (it's large); download it yourself:

```bash
pip install kaggle
# Get an API token: Kaggle → Settings → API → "Create New Token"
# Place kaggle.json in ~/.kaggle/ (macOS/Linux) or C:\Users\<you>\.kaggle\ (Windows)
kaggle datasets download -d juhibhojani/house-price -p notebooks/data --unzip
```

Or download manually from the link above and place `house_prices.csv` in `notebooks/data/`.

## Running the notebook

```bash
cd notebooks
python -m venv .venv && source .venv/bin/activate   # .venv\Scripts\activate on Windows
pip install jupyter pandas numpy scikit-learn matplotlib seaborn joblib
jupyter notebook house_price_model.ipynb
# Kernel → Restart & Run All
```

This regenerates `house_price.pkl` and `locations.json` in `notebooks/`. Copy both into
`backend/models/` before starting the backend (already done in this repo).

## Backend setup

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload
# open http://localhost:8000/docs to try /predict from the Swagger UI
```

Run tests:

```bash
pytest -v
```

### Environment variables (`backend/.env`)

| Variable          | Default                     | Description                              |
|-------------------|------------------------------|-------------------------------------------|
| `MODEL_PATH`      | `models/house_price.pkl`     | Path to the pickled sklearn pipeline       |
| `LOCATIONS_PATH`  | `models/locations.json`      | Allowed locations, used to bucket unknowns to `"other"` |
| `CORS_ORIGINS`    | `http://localhost:5173`      | Allowed origin for the frontend            |

## Frontend setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
# open http://localhost:5173
```

### Environment variables (`frontend/.env`)

| Variable              | Default                 | Description                  |
|------------------------|--------------------------|-------------------------------|
| `VITE_API_BASE_URL`   | `http://localhost:8000` | Base URL of the FastAPI backend |

## API reference

### `GET /health`

```bash
curl http://localhost:8000/health
# {"status": "ok"}
```

### `POST /predict`

```bash
curl -X POST http://localhost:8000/predict \
  -H "Content-Type: application/json" \
  -d '{
    "location": "gurgaon",
    "carpet_area_sqft": 1200,
    "floor_num": 3,
    "bathroom": 2,
    "balcony": 1,
    "furnishing": "Semi-Furnished",
    "transaction": "Resale",
    "ownership": "Freehold",
    "facing": "East"
  }'
# {"predicted_price": 12297007.11}
```

Unknown locations are automatically mapped to `"other"` (the same bucket used for rare
locations during training) rather than rejected.

## Model metrics

Trained on 98,482 cleaned listings (80/20 train/test split), target = `log1p(price)`:

| Model                    | MAE (₹)     | RMSE (₹)     | R²     |
|---------------------------|------------|--------------|--------|
| LinearRegression (baseline) | 3,988,438  | 10,081,221   | 0.384  |
| **RandomForestRegressor (selected)** | **1,098,654** | **3,086,427** | **0.942** |

`RandomForestRegressor` (60 trees, `max_depth=14`) was selected: it captures the non-linear,
interaction-heavy relationship between location/area/amenities and price far better than a
linear model, cutting MAE by roughly 3.6x. 5-fold cross-validation (lighter 25-tree config, for
speed) gives a mean R² of ~0.70, with variance across folds likely driven by how many
rare/`"other"`-bucketed locations land in each fold.

## Screenshots

_Add screenshots of the running app here after starting both servers locally — e.g. the
estimator form on `/` and a result on `/result`._

## Common pitfalls

- **scikit-learn version mismatch:** the version used to train (`1.8.0`, see notebook) must
  match `backend/requirements.txt`, or `joblib.load` may behave inconsistently.
- **Hard-coded API URL:** the frontend must read `VITE_API_BASE_URL` from `.env`, not a
  hard-coded `http://localhost:8000`.
- **Training-set metrics:** always report MAE/RMSE/R² on the held-out test set, not training data.
