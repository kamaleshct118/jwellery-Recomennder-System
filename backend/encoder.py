"""
===================================================================================
UNIFIED MULTIMODAL QUERY ENCODER (backend/encoder.py)
===================================================================================
Description:
  Supports shared Text+Image embedding backbones with a unified interface:
    1. open_clip (default): Marqo/marqo-fashionSigLIP (768-D, ViT-B/16 SigLIP)
       and any hf-hub open_clip checkpoint.
    2. transformers CLIP (fallback): openai/clip-vit-base-patch32 (512-D).

  Applies aspect-ratio white-canvas letterboxing before image encoding to preserve
  jewellery edges and exposes embedding_dim, logit_scale, and logit_bias for
  both online retrieval and offline ingestion.
===================================================================================
"""

import logging
from typing import List, Optional

from PIL import Image

from config import Config

logger = logging.getLogger(__name__)

try:
    import numpy as np
except ImportError:
    np = None

try:
    import torch
except ImportError:
    torch = None

try:
    import open_clip
except ImportError:
    open_clip = None

try:
    from transformers import CLIPModel, CLIPProcessor
except ImportError:
    CLIPModel = None
    CLIPProcessor = None


def resolve_device(requested_device: Optional[str] = None) -> str:
    """Honors Config.DEVICE while safely falling back to CPU when CUDA is unavailable."""
    desired = (requested_device or Config.DEVICE or "cpu").strip().lower()
    if desired.startswith("cuda"):
        if torch is not None and torch.cuda.is_available():
            return desired
        logger.warning("Requested device '%s' is unavailable; falling back to 'cpu'.", desired)
        return "cpu"
    return desired


def resolve_backend(model_name: str, requested_backend: Optional[str] = None) -> str:
    """Selects 'open_clip' or 'transformers_clip' cleanly."""
    backend = (requested_backend or getattr(Config, "EMBEDDING_BACKEND", "auto") or "auto").strip().lower()
    if backend in {"open_clip", "transformers_clip"}:
        return backend
    lower_name = (model_name or "").lower()
    if "siglip" in lower_name or "marqo" in lower_name or lower_name.startswith("hf-hub:"):
        return "open_clip"
    return "transformers_clip"


def _to_hf_hub_ref(model_name: str) -> str:
    return model_name if model_name.startswith("hf-hub:") else f"hf-hub:{model_name}"


class QueryEncoder:
    """Encodes text queries and PIL images into L2-normalized shared-space embeddings."""

    def __init__(
        self,
        model=None,
        processor=None,
        device: Optional[str] = None,
        backend: Optional[str] = None,
        tokenizer=None,
    ):
        self.model = model
        self.processor = processor
        self.tokenizer = tokenizer
        self.device = resolve_device(device)
        self.backend = backend or "transformers_clip"
        self.model_name: str = ""
        self._embedding_dim: Optional[int] = None

    @property
    def ready(self) -> bool:
        if self.model is None or self.processor is None:
            return False
        if self.backend == "open_clip":
            return self.tokenizer is not None
        return True

    @property
    def is_siglip(self) -> bool:
        return "siglip" in (self.model_name or "").lower() or (
            self.model is not None and hasattr(self.model, "logit_bias") and self.model.logit_bias is not None
        )

    @property
    def logit_scale(self) -> float:
        if self.model is not None and hasattr(self.model, "logit_scale"):
            try:
                return float(self.model.logit_scale.exp().item())
            except Exception:
                pass
        return 100.0

    @property
    def logit_bias(self) -> Optional[float]:
        if self.model is not None and hasattr(self.model, "logit_bias") and self.model.logit_bias is not None:
            try:
                return float(self.model.logit_bias.item())
            except Exception:
                pass
        return None

    @property
    def embedding_dim(self) -> Optional[int]:
        if self._embedding_dim is not None:
            return self._embedding_dim
        if not self.ready:
            return None
        try:
            probe = self.encode_text("jewellery")
            self._embedding_dim = int(len(probe))
            return self._embedding_dim
        except Exception:
            return None

    def load(self, model_name: Optional[str] = None, backend: Optional[str] = None) -> None:
        """Loads open_clip (Marqo-FashionSigLIP) or HuggingFace CLIP onto the resolved device."""
        if torch is None:
            raise RuntimeError("PyTorch is not installed.")

        target_model = model_name or getattr(Config, "EMBEDDING_MODEL", Config.CLIP_MODEL)
        selected_backend = resolve_backend(target_model, backend)
        self.model_name = target_model
        self.backend = selected_backend
        self._embedding_dim = None

        if selected_backend == "open_clip":
            if open_clip is None:
                raise RuntimeError(
                    "open_clip_torch is required for model '%s'. Install with: pip install open_clip_torch"
                    % target_model
                )
            hf_ref = _to_hf_hub_ref(target_model)
            logger.info("Loading open_clip model '%s' on device '%s'", hf_ref, self.device)
            model, preprocess = open_clip.create_model_from_pretrained(hf_ref)
            self.model = model.to(self.device)
            self.model.eval()
            self.processor = preprocess
            self.tokenizer = open_clip.get_tokenizer(hf_ref)
            logger.info("Loaded open_clip model '%s' (is_siglip=%s)", target_model, self.is_siglip)
            return

        if CLIPModel is None or CLIPProcessor is None:
            raise RuntimeError("transformers is required for CLIP model '%s'." % target_model)

        logger.info("Loading transformers CLIP model '%s' on device '%s'", target_model, self.device)
        self.model = CLIPModel.from_pretrained(target_model).to(self.device)
        self.processor = CLIPProcessor.from_pretrained(target_model)
        self.tokenizer = None
        self.model.eval()

    @staticmethod
    def _pad_to_square(image: Image.Image, bg_color=(255, 255, 255)) -> Image.Image:
        """Pads RGB PIL image with a white canvas to maintain aspect ratio without cropping."""
        w, h = image.size
        if w == h:
            return image
        max_side = max(w, h)
        padded_img = Image.new("RGB", (max_side, max_side), bg_color)
        offset = ((max_side - w) // 2, (max_side - h) // 2)
        padded_img.paste(image, offset)
        return padded_img

    def encode_text_batch(self, texts: List[str]):
        """Encodes a batch of text strings into L2-normalized vectors [N, D]."""
        if not self.ready:
            raise RuntimeError("QueryEncoder is not initialized.")
        if not texts:
            raise ValueError("texts must be non-empty.")

        with torch.no_grad():
            if self.backend == "open_clip":
                tokens = self.tokenizer(texts).to(self.device)
                text_features = self.model.encode_text(tokens)
            else:
                inputs = self.processor(
                    text=texts,
                    return_tensors="pt",
                    padding=True,
                    truncation=True,
                    max_length=77,
                )
                input_ids = inputs["input_ids"].to(self.device)
                model_kwargs = {"input_ids": input_ids}
                if "attention_mask" in inputs:
                    model_kwargs["attention_mask"] = inputs["attention_mask"].to(self.device)

                try:
                    text_features = self.model.get_text_features(**model_kwargs)
                    if hasattr(text_features, "pooler_output"):
                        text_features = text_features.pooler_output
                except Exception:
                    text_output = self.model.text_model(**model_kwargs)
                    text_features = text_output.pooler_output
                    if hasattr(self.model, "text_projection"):
                        text_features = self.model.text_projection(text_features)

            if not isinstance(text_features, torch.Tensor):
                text_features = torch.tensor(text_features)

            text_features = text_features.float()
            emb = torch.nn.functional.normalize(text_features, p=2, dim=-1)

        out = emb.cpu().numpy()
        self._embedding_dim = int(out.shape[-1])
        return out

    def encode_text(self, text: str):
        """Encodes a single text string into an L2-normalized vector [D]."""
        return self.encode_text_batch([text])[0]

    def encode_image(self, image: Image.Image):
        """Pads image to square and runs forward pass through the Vision Encoder."""
        if not self.ready:
            raise RuntimeError("QueryEncoder is not initialized.")

        padded_image = self._pad_to_square(image)

        with torch.no_grad():
            if self.backend == "open_clip":
                pixel_values = self.processor(padded_image).unsqueeze(0).to(self.device)
                image_features = self.model.encode_image(pixel_values)
            else:
                inputs = self.processor(
                    images=padded_image,
                    return_tensors="pt",
                    padding=True,
                )
                pixel_values = inputs["pixel_values"].to(self.device)
                try:
                    image_features = self.model.get_image_features(pixel_values=pixel_values)
                    if hasattr(image_features, "pooler_output"):
                        image_features = image_features.pooler_output
                except Exception:
                    vision_output = self.model.vision_model(pixel_values=pixel_values)
                    image_features = vision_output.pooler_output
                    if hasattr(self.model, "visual_projection"):
                        image_features = self.model.visual_projection(image_features)

            if not isinstance(image_features, torch.Tensor):
                image_features = torch.tensor(image_features)

            image_features = image_features.float()
            emb = torch.nn.functional.normalize(image_features, p=2, dim=-1)

        out = emb.cpu().numpy()[0]
        self._embedding_dim = int(out.shape[-1])
        return out
