# ===================================================================================
# AURUM v2 BACKEND DOCKERFILE (Hugging Face Spaces - Docker SDK)
# ===================================================================================
# Embedding Model : Marqo/marqo-fashionSigLIP (768-D, open_clip ViT-B/16 SigLIP)
# Vector Index    : FAISS IndexFlatIP (data/faiss_index/jewellery_faiss.index)
# Intent Gateway  : Google Gemini (gemini-flash-lite-latest via GEMINI_API_KEY)
# Default Port    : 7860 (Hugging Face Spaces standard)
# ===================================================================================

FROM python:3.11-slim

# Prevent interactive prompts, buffer logs, and configure HF cache path
ENV DEBIAN_FRONTEND=noninteractive \
    PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    HF_HOME=/home/user/.cache/huggingface \
    DATA_DIR=/home/user/app/data \
    EMBEDDING_MODEL=Marqo/marqo-fashionSigLIP \
    EMBEDDING_BACKEND=open_clip \
    GEMINI_MODEL=gemini-flash-lite-latest \
    DEVICE=cpu \
    RELOAD=false \
    HOST=0.0.0.0 \
    PORT=7860

# Minimal system libs required by Pillow, FAISS, and OpenMP
RUN apt-get update && apt-get install -y --no-install-recommends \
    libgomp1 \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libxrender1 \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Hugging Face Spaces runs containers as non-root UID 1000
RUN useradd -m -u 1000 user
WORKDIR /home/user/app

# Install CPU-only PyTorch first (keeps image smaller than CUDA wheels)
COPY --chown=user:user requirements.txt ./requirements.txt
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir torch torchvision --index-url https://download.pytorch.org/whl/cpu && \
    pip install --no-cache-dir -r requirements.txt

# Switch to non-root user and pre-download Marqo/marqo-fashionSigLIP weights + tokenizer
USER user
RUN mkdir -p "$HF_HOME" && \
    python -c "import open_clip; \
    ref='hf-hub:Marqo/marqo-fashionSigLIP'; \
    open_clip.create_model_from_pretrained(ref); \
    open_clip.get_tokenizer(ref); \
    print('Pre-cached', ref)"

# Copy backend source code
COPY --chown=user:user . ./

# Expose HF Spaces default port
EXPOSE 7860

# Health check against FastAPI /health endpoint
HEALTHCHECK --interval=30s --timeout=10s --start-period=45s --retries=3 \
    CMD curl -f http://localhost:7860/health || exit 1

# Start FastAPI server via Uvicorn
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "7860"]
