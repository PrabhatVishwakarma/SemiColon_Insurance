import uuid
from pathlib import Path

from flask import Flask, jsonify, request
from flask_cors import CORS
from werkzeug.utils import secure_filename

from config import Config, UPLOAD_DIR
from services import document_store
from services.ai_service import call_ai_gateway, generate_mock_response
from services.knowledge_service import detect_conflicts
from services.rag_service import (
    build_rag_context,
    delete_document_chunks,
    format_rag_citations,
    get_stats,
    ingest_file,
    rag_search,
)

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})
config = Config()


def _allowed_file(filename: str) -> bool:
    return Path(filename).suffix.lower() in config.ALLOWED_EXTENSIONS


@app.get("/")
def index():
    stats = get_stats()
    return jsonify(
        {
            "service": "SemiColon Policy Knowledge API",
            "status": "running",
            "mode": "RAG — company documents stored locally",
            "ui": "Open http://localhost:4200 in your browser",
            "indexed_chunks": stats["indexed_chunks"],
            "endpoints": {
                "health": "/api/health",
                "chat": "POST /api/chat",
                "documents": "GET /api/documents",
                "upload": "POST /api/documents/upload",
            },
        }
    )


@app.get("/api/health")
def health():
    stats = get_stats()
    return jsonify(
        {
            "status": "ok",
            "ai_configured": config.ai_configured,
            "model": config.AI_MODEL if config.ai_configured else None,
            "rag": {
                "enabled": True,
                "indexed_chunks": stats["indexed_chunks"],
                "storage": "local",
            },
        }
    )


@app.get("/api/documents")
def list_documents():
    query = (request.args.get("q") or "").strip()
    doc_type = (request.args.get("type") or "").strip().upper()
    return jsonify(document_store.list_documents(query, doc_type))


@app.post("/api/documents/upload")
def upload_document():
    if "file" not in request.files:
        return jsonify({"error": "No file provided"}), 400

    file = request.files["file"]
    if not file or not file.filename:
        return jsonify({"error": "Empty file"}), 400

    if not _allowed_file(file.filename):
        return jsonify(
            {"error": f"Allowed types: {', '.join(sorted(config.ALLOWED_EXTENSIONS))}"}
        ), 400

    file.seek(0, 2)
    size = file.tell()
    file.seek(0)
    if size > config.MAX_UPLOAD_MB * 1024 * 1024:
        return jsonify({"error": f"Max file size is {config.MAX_UPLOAD_MB} MB"}), 400

    category = (request.form.get("category") or "general").strip()
    doc_id = str(uuid.uuid4())
    safe_name = secure_filename(file.filename)
    stored_name = f"{doc_id}_{safe_name}"
    dest = UPLOAD_DIR / stored_name
    file.save(dest)

    try:
        chunks = ingest_file(doc_id, dest, file.filename)
    except Exception as exc:
        if dest.exists():
            dest.unlink()
        return jsonify({"error": "Failed to index document", "detail": str(exc)}), 500

    doc = document_store.add_document_record(
        filename=file.filename,
        stored_name=stored_name,
        file_type=Path(file.filename).suffix,
        size_bytes=size,
        category=category,
        chunk_count=chunks,
        doc_id=doc_id,
    )

    return jsonify(
        {
            "message": "Document uploaded and indexed locally for RAG",
            "document": doc,
            "chunks_indexed": chunks,
        }
    ), 201


@app.delete("/api/documents/<doc_id>")
def delete_document(doc_id: str):
    if not document_store.get_document(doc_id):
        return jsonify({"error": "Document not found"}), 404
    delete_document_chunks(doc_id)
    document_store.remove_document(doc_id)
    return jsonify({"message": "Document and embeddings removed"})


@app.post("/api/chat")
def chat():
    body = request.get_json(silent=True) or {}
    message = (body.get("message") or "").strip()
    history = body.get("history") or []
    response_length = body.get("response_length") or "medium"
    assistant_description = body.get("assistant_description") or ""
    assistant_name = body.get("assistant_name") or ""

    if not message:
        return jsonify({"error": "Message is required"}), 400

    relevant = rag_search(message, limit=6)
    citations = format_rag_citations(relevant)
    conflicts = detect_conflicts(relevant)
    context = build_rag_context(relevant)

    try:
        if config.ai_configured:
            answer = call_ai_gateway(
                message,
                context,
                history,
                response_length,
                assistant_description,
                assistant_name,
            )
        else:
            answer = generate_mock_response(
                message, relevant, conflicts, assistant_description, assistant_name
            )
    except Exception as exc:
        return jsonify(
            {
                "error": "AI gateway request failed",
                "detail": str(exc),
                "citations": citations,
                "conflicts": conflicts,
            }
        ), 502

    return jsonify(
        {
            "answer": answer,
            "citations": citations,
            "conflicts": conflicts,
            "demo_mode": not config.ai_configured,
            "rag_chunks_used": len(relevant),
        }
    )


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=config.FLASK_PORT, debug=config.FLASK_DEBUG)
