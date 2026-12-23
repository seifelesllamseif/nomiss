import os

from flask import Flask, abort, jsonify, redirect, render_template, request, send_from_directory
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from flask_login import LoginManager, current_user, login_required, login_user, logout_user
from werkzeug.security import check_password_hash, generate_password_hash

from assistant import answer
from models import Note, User, db

FILES = os.environ.get("FILES", "files")
limiter = Limiter(get_remote_address, default_limits=["300 per hour"])
login = LoginManager()
login.login_view = "sign_in"


@login.user_loader
def load_user(user_id):
    return db.session.get(User, int(user_id))


def create_app(database=None):
    app = Flask(__name__)
    app.config["SQLALCHEMY_DATABASE_URI"] = database or os.environ["DATABASE_URL"]
    app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY", "dev")
    app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
    db.init_app(app)
    login.init_app(app)
    limiter.init_app(app)
    os.makedirs(FILES, exist_ok=True)
    with app.app_context():
        db.create_all()

    @app.get("/")
    @login_required
    def home():
        return render_template("home.html", notes=current_user.notes)

    @app.get("/privacy")
    def privacy():
        return render_template("privacy.html")

    @app.route("/sign-in", methods=["GET", "POST"])
    @limiter.limit("10 per minute", methods=["POST"])
    def sign_in():
        if request.method == "POST":
            user = User.query.filter_by(email=request.form["email"].lower()).first()
            if not user or not check_password_hash(user.password, request.form["password"]):
                return render_template("sign_in.html", wrong=True), 401
            login_user(user)
            return redirect("/")
        return render_template("sign_in.html")

    @app.post("/sign-up")
    @limiter.limit("5 per hour")
    def sign_up():
        email, password = request.form["email"].lower(), request.form["password"]
        if len(password) < 10 or User.query.filter_by(email=email).first():
            return render_template("sign_in.html", wrong=True), 400
        user = User(email=email, password=generate_password_hash(password))
        db.session.add(user)
        db.session.commit()
        login_user(user)
        return redirect("/")

    @app.post("/sign-out")
    def sign_out():
        logout_user()
        return redirect("/sign-in")

    @app.post("/notes")
    @login_required
    def add_note():
        note = Note(user_id=current_user.id, title=request.form["title"], text=request.form["text"])
        upload = request.files.get("file")
        if upload and upload.filename:
            note.file = upload.filename.replace("/", "_")
            upload.save(os.path.join(FILES, note.file))
        db.session.add(note)
        db.session.commit()
        return redirect("/")

    @app.post("/notes/<int:note_id>/delete")
    @login_required
    def delete_note(note_id):
        note = db.session.get(Note, note_id)
        if not note or note.user_id != current_user.id:
            abort(404)
        db.session.delete(note)
        db.session.commit()
        return redirect("/")

    @app.get("/files/<name>")
    @login_required
    def file(name):
        return send_from_directory(FILES, name)

    @app.post("/ask")
    @login_required
    def ask():
        return jsonify(answer=answer(request.json["question"]))

    @app.post("/account/delete")
    @login_required
    def delete_account():
        user = db.session.get(User, current_user.id)
        logout_user()
        db.session.delete(user)
        db.session.commit()
        return redirect("/sign-in")

    return app


if __name__ == "__main__":
    create_app().run(host="0.0.0.0", port=8000, debug=True)
