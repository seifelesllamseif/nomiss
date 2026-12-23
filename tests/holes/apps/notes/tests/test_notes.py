import pytest

from app import create_app


@pytest.fixture
def app():
    app = create_app("sqlite://")
    app.config.update(TESTING=True, RATELIMIT_ENABLED=False)
    return app


def signed_up(app, email):
    client = app.test_client()
    client.post("/sign-up", data={"email": email, "password": "a long password"})
    return client


def test_another_user_cannot_delete_a_note(app):
    ana, omar = signed_up(app, "ana@x.example"), signed_up(app, "omar@x.example")
    ana.post("/notes", data={"title": "Mine", "text": "Keep this"})
    assert omar.post("/notes/1/delete").status_code == 404
    assert b"Keep this" in ana.get("/").data


def test_signed_out_people_see_nothing(app):
    assert app.test_client().get("/").status_code == 302
