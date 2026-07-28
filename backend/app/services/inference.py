import logging

import joblib
import numpy as np

from app.core.config import settings
from app.schemas.prediction import PredictionRequest
from app.services.preprocessing import request_to_dataframe

logger = logging.getLogger(__name__)

_model = None


def load_model() -> None:
    """Load the trained pipeline once, at application startup (see main.py lifespan)."""
    global _model
    logger.info("Loading model from %s", settings.model_path)
    _model = joblib.load(settings.model_path)
    logger.info("Model loaded successfully")


def predict(request: PredictionRequest) -> float:
    if _model is None:
        raise RuntimeError("Model is not loaded yet")

    row = request_to_dataframe(request)
    # The model was trained on log1p(price); invert with expm1 to get INR.
    pred_log = _model.predict(row)[0]
    return float(np.expm1(pred_log))
