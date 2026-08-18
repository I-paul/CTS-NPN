import logging
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from app.api.routes import qa, health
from app.config import settings
import uuid

# Configure structured logging
logging.basicConfig(
    level=settings.LOG_LEVEL,
    format='%(asctime)s - %(name)s - %(levelname)s - [%(request_id)s] - %(message)s'
)

# Custom log filter to inject request_id
class RequestIdFilter(logging.Filter):
    def __init__(self):
        super().__init__()
        self.request_id = "SYSTEM"

    def filter(self, record):
        record.request_id = self.request_id
        return True

log_filter = RequestIdFilter()
for handler in logging.root.handlers:
    handler.addFilter(log_filter)

def get_app() -> FastAPI:
    app = FastAPI(title="AI RAG Service")

    @app.middleware("http")
    async def add_request_id_and_log(request: Request, call_next):
        req_id = request.headers.get("X-Request-ID", str(uuid.uuid4()))
        log_filter.request_id = req_id
        
        logger = logging.getLogger("server")
        logger.info(f"Request started: {request.method} {request.url.path}")
        
        try:
            response = await call_next(request)
            logger.info(f"Request completed with status {response.status_code}")
            return response
        except Exception as exc:
            logger.error(f"Request failed: {str(exc)}", exc_info=False)
            return JSONResponse(
                status_code=500,
                content={"detail": "Internal server error"}
            )
        finally:
            log_filter.request_id = "SYSTEM"

    app.include_router(health.router)
    app.include_router(qa.router)
    
    from app.api.routes import ingest
    app.include_router(ingest.router)
    
    return app

app = get_app()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host=settings.AI_HOST, port=settings.AI_PORT)
