"""main.py — the Signature Style reference backend (FastAPI + SQLite).

The runnable skeleton of the docs/SCHEMA_V3.md contract: the core
endpoints (events, attendees, ledger-entries, milestones, graph, decks,
flashcards, matchups) with GET/POST + the Paginated envelope, the
ApiError error shape, and the Money-in-Cents / --sig-* token rules
enforced at the model layer (models.py) and the storage layer
(database.py CHECK constraints).

RUN (from this directory):

    pip install -r requirements.txt
    uvicorn main:app --reload --port 8000

    → http://localhost:8000/docs   (the interactive OpenAPI UI)

CORS is wired for the playground dev server (http://localhost:5173) —
the pattern-studio rehearsal rig talks to THIS app through the
WorkspaceRepository seam (playground/workspace-repository.ts documents
the swap).

This is a STARTER, not the production service: in-memory SQLite, no
auth, no migrations tooling. Each aggregate grows exactly the way
SCHEMA_V3.md's table describes.
"""

from __future__ import annotations

import json
from collections.abc import Awaitable, Callable
from typing import Any

from fastapi import FastAPI, HTTPException, Query, Request, Response
from fastapi.middleware.cors import CORSMiddleware

import database
from models import (
    ApiError,
    Attendee,
    AttendeeIn,
    Event,
    EventIn,
    Flashcard,
    FlashcardDeck,
    FlashcardDeckIn,
    FlashcardIn,
    GameMatchup,
    GameMatchupIn,
    GraphNodeRecord,
    GraphNodeRecordIn,
    LedgerEntry,
    LedgerEntryIn,
    Milestone,
    MilestoneIn,
    Paginated,
    new_id,
)

app = FastAPI(
    title="Signature Style — reference backend",
    version="3.6.0",
    description="The docs/SCHEMA_V3.md contract as a runnable FastAPI + SQLite starter.",
)

# CORS — the playground dev server is the only sanctioned origin (the
# rehearsal rig); tighten before ever exposing this beyond localhost.
# STRICT: allow_origins names EXACTLY the dev origin http://localhost:5173;
# no wildcard origin and no origin-pattern matching.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Accept"],
)


# The auto-generated documentation pages (FastAPI defaults); the CSP below
# is scoped to these paths only.
_DOCS_PATHS = frozenset({"/docs", "/redoc"})

# Conservative Content-Security-Policy for the docs pages: default-deny,
# no eval, no objects, no framing, no base-tag hijack, no external form
# targets, assets only from self + FastAPI's pinned CDN + font origins.
# Scripts: NO 'unsafe-inline' — the one inline init script FastAPI 0.115.6
# emits on /docs is allowlisted by its exact sha256. Inline STYLE is
# required (Swagger UI / ReDoc inject runtime styles); styles can't run
# script, so that grant stays narrow. ReDoc additionally pulls fonts.
_DOCS_CSP = "; ".join(
    [
        "default-src 'self'",
        "script-src 'self' https://cdn.jsdelivr.net "
        "'sha256-QOOQu4W1oxGqd2nbXbxiA1Di6OHQOLQD+o+G9oWL8YY='",
        "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://fonts.googleapis.com",
        "img-src 'self' data: https://fastapi.tiangolo.com",
        "font-src 'self' https://cdn.jsdelivr.net https://fonts.gstatic.com data:",
        "connect-src 'self'",
        "worker-src 'self' blob:",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
    ]
)


# Request-size guard: reject bodies larger than 1 MiB (1048576 bytes)
# with 413 before any handler runs. A malformed or negative
# Content-Length is treated as oversized. Zero new dependencies.
MAX_REQUEST_BYTES = 1 * 1024 * 1024  # 1 MiB request-body limit


def _apply_baseline_security_headers(response: Response) -> None:
    """Baseline security headers on EVERY response (zero new dependencies).

    Conservative values, no CORS interference:
    - X-Content-Type-Options: nosniff   (no MIME sniffing)
    - X-Frame-Options: DENY             (never embeddable; clickjacking)
    - Referrer-Policy: no-referrer      (no referrer leakage)
    """
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"


def _request_too_large() -> Response:
    """413 response that still carries the baseline security headers."""
    response = Response(status_code=413)
    _apply_baseline_security_headers(response)
    return response


def _content_length_too_large(raw_content_length: str | None) -> bool:
    """True when Content-Length is oversized, malformed, or negative.

    Content-Length is `1*DIGIT` per RFC 9110; an absent header is fine
    (no body declared). Anything present that is empty, signed, fractional,
    non-ASCII, or non-numeric — or a value above MAX_REQUEST_BYTES, or a
    negative number — is treated as oversized.
    """
    if raw_content_length is None:
        return False
    text = raw_content_length.strip()
    if not text or not text.isascii() or not text.isdigit():
        return True
    return int(text, 10) > MAX_REQUEST_BYTES


@app.middleware("http")
async def security_headers(
    request: Request,
    call_next: Callable[[Request], Awaitable[Response]],
) -> Response:
    """Baseline security headers on EVERY response (zero new dependencies).

    Conservative values, no CORS interference:
    - X-Content-Type-Options: nosniff   (no MIME sniffing)
    - X-Frame-Options: DENY             (never embeddable; clickjacking)
    - Referrer-Policy: no-referrer      (no referrer leakage)
    """
    # 1 MiB request-body guard: reject oversized/malformed Content-Length
    # before any handler runs; 413 keeps the baseline security headers.
    if _content_length_too_large(request.headers.get("content-length")):
        return _request_too_large()
    response = await call_next(request)
    _apply_baseline_security_headers(response)
    # Conservative CSP for the auto-generated DOCS pages only. FastAPI
    # 0.115.6 (pinned) serves Swagger UI / ReDoc from cdn.jsdelivr.net,
    # loads fonts from fonts.googleapis.com/fonts.gstatic.com, emits ONE
    # inline init <script>, allows runtime-injected inline styles, uses
    # blob: workers, data: images, and a fastapi.tiangolo.com favicon.
    # Nothing else is allowed; API responses stay CSP-free (no rendering).
    if request.url.path in _DOCS_PATHS:
        response.headers["Content-Security-Policy"] = _DOCS_CSP
    return response


class RequestSizeLimitMiddleware:
    """Enforce MAX_REQUEST_BYTES on Content-Length and chunked POST/PUT/PATCH bodies."""

    def __init__(self, app: Any) -> None:
        self.app = app

    async def __call__(
        self,
        scope: dict[str, Any],
        receive: Callable[[], Awaitable[dict[str, Any]]],
        send: Callable[[dict[str, Any]], Awaitable[None]],
    ) -> None:
        if scope.get("type") != "http":
            await self.app(scope, receive, send)
            return

        headers = {k.lower(): v for k, v in scope.get("headers", [])}
        raw_cl = headers.get(b"content-length")
        cl_text = raw_cl.decode("latin-1") if raw_cl is not None else None
        if _content_length_too_large(cl_text):
            response = _request_too_large()
            await response(scope, receive, send)
            return

        if scope.get("method") in ("POST", "PUT", "PATCH"):
            total = 0
            buffered: list[bytes] = []
            while True:
                message = await receive()
                if message.get("type") == "http.request":
                    chunk = message.get("body", b"")
                    total += len(chunk)
                    if total > MAX_REQUEST_BYTES:
                        response = _request_too_large()
                        await response(scope, receive, send)
                        return
                    if chunk:
                        buffered.append(chunk)
                    if not message.get("more_body", False):
                        break
                elif message.get("type") == "http.disconnect":
                    return

            body_bytes = b"".join(buffered)
            sent_body = False

            async def replay_receive() -> dict[str, Any]:
                nonlocal sent_body
                if not sent_body:
                    sent_body = True
                    return {"type": "http.request", "body": body_bytes, "more_body": False}
                return await receive()

            await self.app(scope, replay_receive, send)
            return

        await self.app(scope, receive, send)


app.add_middleware(RequestSizeLimitMiddleware)


# The 422 validation shape rides FastAPI's default; the ApiError envelope
# is the documented every-error BODY for the 404/conflict paths below.
_ERROR = ApiError(code="not_found", message="resource not found")


def _not_found() -> HTTPException:
    return HTTPException(status_code=404, detail=_ERROR.model_dump())


def _paginate(items: list[dict[str, Any]], limit: int, offset: int) -> Paginated:
    """The Paginated envelope: one page slice + the true total."""
    window = items[offset : offset + limit]
    return Paginated(data=window, total=len(items), limit=limit, offset=offset)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "version": "3.6.0"}


# ---------------------------------------------------------------------------
# EVENTS
# ---------------------------------------------------------------------------


@app.get("/events", response_model_exclude_none=True)
def list_events(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
) -> Paginated:
    rows = database.query("SELECT * FROM events ORDER BY created_at")
    return _paginate(rows, limit, offset)


@app.post("/events", status_code=201)
def create_event(body: EventIn) -> Event:
    event_id = new_id("evt")
    created = Event(
        id=event_id,
        created_at=database._now(),
        **body.model_dump(by_alias=True),
    )
    database.execute(
        """
        INSERT INTO events
            (id, owner_id, title, month, date, time, color_token, icon_name, description, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            event_id,
            body.owner_id,
            body.title,
            body.month,
            body.date,
            body.time,
            body.color_token,
            body.icon_name,
            body.description,
            created.created_at,
        ),
    )
    return created


@app.get("/events/{event_id}")
def get_event(event_id: str) -> dict[str, Any]:
    row = database.query_one("SELECT * FROM events WHERE id = ?", (event_id,))
    if row is None:
        raise _not_found()
    return row


# ---------------------------------------------------------------------------
# ATTENDEES (the live ledger's source)
# ---------------------------------------------------------------------------


@app.get("/events/{event_id}/attendees")
def list_attendees(
    event_id: str,
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
) -> Paginated:
    if database.query_one("SELECT id FROM events WHERE id = ?", (event_id,)) is None:
        raise _not_found()
    rows = database.query(
        "SELECT * FROM attendees WHERE event_id = ? ORDER BY created_at",
        (event_id,),
    )
    return _paginate(rows, limit, offset)


@app.post("/events/{event_id}/attendees", status_code=201)
def create_attendee(event_id: str, body: AttendeeIn) -> Attendee:
    if database.query_one("SELECT id FROM events WHERE id = ?", (event_id,)) is None:
        raise _not_found()
    attendee_id = new_id("att")
    created = Attendee(
        id=attendee_id,
        created_at=database._now(),
        **{**body.model_dump(by_alias=True), "eventId": event_id},
    )
    database.execute(
        """
        INSERT INTO attendees
            (id, event_id, name, attendance, allocation_cents, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (
            attendee_id,
            event_id,
            body.name,
            body.attendance,
            body.allocation_cents,
            created.created_at,
        ),
    )
    return created


# ---------------------------------------------------------------------------
# LEDGER ENTRIES (Money-in-Cents — amount_cents != 0)
# ---------------------------------------------------------------------------


@app.get("/attendees/{attendee_id}/ledger-entries")
def list_ledger_entries(
    attendee_id: str,
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
) -> Paginated:
    if database.query_one("SELECT id FROM attendees WHERE id = ?", (attendee_id,)) is None:
        raise _not_found()
    rows = database.query(
        "SELECT * FROM ledger_entries WHERE attendee_id = ? ORDER BY created_at",
        (attendee_id,),
    )
    return _paginate(rows, limit, offset)


@app.post("/attendees/{attendee_id}/ledger-entries", status_code=201)
def create_ledger_entry(attendee_id: str, body: LedgerEntryIn) -> LedgerEntry:
    if database.query_one("SELECT id FROM attendees WHERE id = ?", (attendee_id,)) is None:
        raise _not_found()
    entry_id = new_id("led")
    created = LedgerEntry(
        id=entry_id,
        created_at=database._now(),
        **{**body.model_dump(by_alias=True), "attendeeId": attendee_id},
    )
    database.execute(
        """
        INSERT INTO ledger_entries
            (id, event_id, attendee_id, amount_cents, memo, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (
            entry_id,
            body.event_id,
            attendee_id,
            body.amount_cents,
            body.memo,
            created.created_at,
        ),
    )
    return created


# ---------------------------------------------------------------------------
# MILESTONES (the TimelineManager composer)
# ---------------------------------------------------------------------------


@app.get("/events/{event_id}/milestones")
def list_milestones(
    event_id: str,
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
) -> Paginated:
    if database.query_one("SELECT id FROM events WHERE id = ?", (event_id,)) is None:
        raise _not_found()
    rows = database.query(
        "SELECT * FROM milestones WHERE event_id = ? ORDER BY created_at",
        (event_id,),
    )
    # month grouping happens CLIENT-side (the SCHEMA_V3 note)
    return _paginate(rows, limit, offset)


@app.post("/events/{event_id}/milestones", status_code=201)
def create_milestone(event_id: str, body: MilestoneIn) -> Milestone:
    if database.query_one("SELECT id FROM events WHERE id = ?", (event_id,)) is None:
        raise _not_found()
    milestone_id = new_id("mil")
    created = Milestone(
        id=milestone_id,
        created_at=database._now(),
        **{**body.model_dump(by_alias=True), "eventId": event_id},
    )
    database.execute(
        """
        INSERT INTO milestones
            (id, event_id, title, month, category_token, category_label, settled, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            milestone_id,
            event_id,
            body.title,
            body.month,
            body.category_token,
            body.category_label,
            int(body.settled),
            created.created_at,
        ),
    )
    return created


# ---------------------------------------------------------------------------
# THE KNOWLEDGE GRAPH (the sig.workspace.v3.graph normalization;
# parent_id: null = root; tags rides the 3.6.0 field)
# ---------------------------------------------------------------------------


@app.get("/graph")
def list_graph_nodes(
    workspace_id: str = Query(default="usr-owner"),
    limit: int = Query(default=200, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
) -> Paginated:
    rows = database.query(
        "SELECT * FROM graph_nodes WHERE workspace_id = ? ORDER BY created_at",
        (workspace_id,),
    )
    for row in rows:
        row["tags"] = json.loads(row["tags"]) if row["tags"] else None
    return _paginate(rows, limit, offset)


@app.post("/graph", status_code=201)
def create_graph_node(body: GraphNodeRecordIn) -> GraphNodeRecord:
    node_id = new_id("kg")
    created = GraphNodeRecord(
        id=node_id,
        created_at=database._now(),
        **body.model_dump(by_alias=True),
    )
    database.execute(
        """
        INSERT INTO graph_nodes
            (id, workspace_id, event_id, label, category_token, note, parent_id, tags, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            node_id,
            body.workspace_id,
            body.event_id,
            body.label,
            body.category_token,
            body.note,
            body.parent_id,
            json.dumps(body.tags) if body.tags else None,
            created.created_at,
        ),
    )
    return created


# ---------------------------------------------------------------------------
# FLASHCARD DECKS + CARDS (the FlipCard pair, persisted)
# ---------------------------------------------------------------------------


@app.get("/decks")
def list_decks(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
) -> Paginated:
    rows = database.query("SELECT * FROM flashcard_decks ORDER BY created_at")
    return _paginate(rows, limit, offset)


@app.post("/decks", status_code=201)
def create_deck(body: FlashcardDeckIn) -> FlashcardDeck:
    deck_id = new_id("dek")
    created = FlashcardDeck(
        id=deck_id,
        created_at=database._now(),
        **body.model_dump(by_alias=True),
    )
    database.execute(
        "INSERT INTO flashcard_decks (id, title, owner_id, event_id, created_at) VALUES (?, ?, ?, ?, ?)",
        (deck_id, body.title, body.owner_id, body.event_id, created.created_at),
    )
    return created


@app.get("/decks/{deck_id}/flashcards")
def list_flashcards(
    deck_id: str,
    limit: int = Query(default=100, ge=1, le=500),
    offset: int = Query(default=0, ge=0),
) -> Paginated:
    if database.query_one("SELECT id FROM flashcard_decks WHERE id = ?", (deck_id,)) is None:
        raise _not_found()
    rows = database.query(
        "SELECT * FROM flashcards WHERE deck_id = ? ORDER BY position",
        (deck_id,),
    )
    return _paginate(rows, limit, offset)


@app.post("/decks/{deck_id}/flashcards", status_code=201)
def create_flashcard(deck_id: str, body: FlashcardIn) -> Flashcard:
    if database.query_one("SELECT id FROM flashcard_decks WHERE id = ?", (deck_id,)) is None:
        raise _not_found()
    card_id = new_id("crd")
    created = Flashcard(id=card_id, deckId=deck_id, front=body.front, back=body.back, position=body.position)
    database.execute(
        "INSERT INTO flashcards (id, deck_id, front, back, position) VALUES (?, ?, ?, ?, ?)",
        (card_id, deck_id, body.front, body.back, body.position),
    )
    return created


# ---------------------------------------------------------------------------
# MATCHUPS (1v1 | 2v2 — the CHECK enforces the partners rule)
# ---------------------------------------------------------------------------


@app.get("/events/{event_id}/matchups")
def list_matchups(
    event_id: str,
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
) -> Paginated:
    if database.query_one("SELECT id FROM events WHERE id = ?", (event_id,)) is None:
        raise _not_found()
    rows = database.query(
        "SELECT * FROM game_matchups WHERE event_id = ? ORDER BY created_at",
        (event_id,),
    )
    return _paginate(rows, limit, offset)


@app.post("/events/{event_id}/matchups", status_code=201)
def create_matchup(event_id: str, body: GameMatchupIn) -> GameMatchup:
    if database.query_one("SELECT id FROM events WHERE id = ?", (event_id,)) is None:
        raise _not_found()
    matchup_id = new_id("mnt")
    try:
        created = GameMatchup(
            id=matchup_id,
            created_at=database._now(),
            **{**body.model_dump(by_alias=True), "eventId": event_id},
        )
        database.execute(
            """
            INSERT INTO game_matchups
                (id, event_id, player_a_id, player_b_id, partner_a_id, partner_b_id, stakes, mode, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                matchup_id,
                event_id,
                body.player_a_id,
                body.player_b_id,
                body.partner_a_id,
                body.partner_b_id,
                body.stakes,
                body.mode,
                created.created_at,
            ),
        )
    except Exception as error:  # the CHECK constraint speaks for the contract
        raise HTTPException(
            status_code=422,
            detail=ApiError(
                code="validation_error",
                message="Matchup violates mode constraints: mode '2v2' requires both partnerAId and partnerBId.",
            ).model_dump(),
        ) from error
    return created
