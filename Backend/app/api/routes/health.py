from fastapi import APIRouter

router = APIRouter()

@router.get("/health")
def health_check():
    return {"status": "ok"}

@router.get("/ready")
def ready_check():
    # To truly check readiness, you might want to verify chroma connection and model readiness.
    return {"status": "ready"}
