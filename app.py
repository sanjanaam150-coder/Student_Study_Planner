from flask import (
    Flask, render_template, request, jsonify,
    redirect, url_for, session, flash
)
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from functools import wraps
import os
from sqlalchemy import inspect, text


app = Flask(__name__)

app.secret_key = os.environ.get(
    "SECRET_KEY", "studyflow_secret_key_change_later"
)

# Database configuration
app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///study_planner.db"
app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

db = SQLAlchemy(app)


# ==================================
# USER DATABASE MODEL
# ==================================

class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(150), unique=True, nullable=False)
    password = db.Column(db.String(255), nullable=False)


# ==================================
# TASK DATABASE MODEL
# ==================================

class Task(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    subject = db.Column(db.String(100), nullable=False)
    date = db.Column(db.String(20), nullable=False)
    priority = db.Column(db.String(20), nullable=False)
    completed = db.Column(db.Boolean, default=False)

    # Nullable temporarily to preserve existing database records
    user_id = db.Column(db.Integer, nullable=True)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "subject": self.subject,
            "date": self.date,
            "priority": self.priority,
            "completed": self.completed
        }


# ==================================
# STUDY SESSION DATABASE MODEL
# ==================================

class StudySession(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    subject = db.Column(db.String(100), nullable=False)
    duration = db.Column(db.Integer, nullable=False)
    session_date = db.Column(db.String(20), nullable=False)

    # Nullable temporarily to preserve existing database records
    user_id = db.Column(db.Integer, nullable=True)

    def to_dict(self):
        return {
            "id": self.id,
            "subject": self.subject,
            "duration": self.duration,
            "session_date": self.session_date
        }


# ==================================
# LOGIN PROTECTION
# ==================================

def login_required(function):
    @wraps(function)
    def wrapper(*args, **kwargs):
        if "user_id" not in session:
            return jsonify({"error": "Please log in first"}), 401

        return function(*args, **kwargs)

    return wrapper


# ==================================
# HOME PAGE
# ==================================

@app.route("/")
def home():
    if "user_id" not in session:
        return redirect(url_for("login"))

    return render_template(
        "index.html",
        username=session.get("username")
    )


# ==================================
# USER REGISTRATION
# ==================================

@app.route("/register", methods=["GET", "POST"])
def register():

    if request.method == "POST":

        username = request.form.get("username", "").strip()
        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")

        if not username or not email or not password:
            flash("All fields are required.")
            return redirect(url_for("register"))

        if len(password) < 8:
            flash("Password must contain at least 8 characters.")
            return redirect(url_for("register"))

        existing_user = User.query.filter_by(email=email).first()

        if existing_user:
            flash("Email already registered. Please log in.")
            return redirect(url_for("login"))

        new_user = User(
            username=username,
            email=email,
            password=generate_password_hash(password)
        )

        db.session.add(new_user)
        db.session.commit()

        flash("Registration successful! Please log in.")
        return redirect(url_for("login"))

    return render_template("register.html")


# ==================================
# USER LOGIN
# ==================================

@app.route("/login", methods=["GET", "POST"])
def login():

    if request.method == "POST":

        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")

        user = User.query.filter_by(email=email).first()

        if user and check_password_hash(user.password, password):

            session.clear()
            session["user_id"] = user.id
            session["username"] = user.username

            return redirect(url_for("home"))

        flash("Invalid email or password.")
        return redirect(url_for("login"))

    return render_template("login.html")


# ==================================
# USER LOGOUT
# ==================================

@app.route("/logout")
def logout():

    session.clear()

    flash("You have been logged out successfully.")

    return redirect(url_for("login"))


# ==================================
# GET ALL TASKS
# ==================================

@app.route("/api/tasks", methods=["GET"])
@login_required
def get_tasks():

    tasks = Task.query.filter_by(
        user_id=session["user_id"]
    ).all()

    return jsonify([task.to_dict() for task in tasks])


# ==================================
# ADD NEW TASK
# ==================================

@app.route("/api/tasks", methods=["POST"])
@login_required
def add_task():

    data = request.get_json()

    if not data:
        return jsonify({"error": "Invalid request"}), 400

    task = Task(
        name=data["name"],
        subject=data["subject"],
        date=data["date"],
        priority=data["priority"],
        user_id=session["user_id"]
    )

    db.session.add(task)
    db.session.commit()

    return jsonify(task.to_dict()), 201


# ==================================
# UPDATE TASK COMPLETION
# ==================================

@app.route("/api/tasks/<int:task_id>", methods=["PATCH"])
@login_required
def update_task(task_id):

    task = Task.query.filter_by(
        id=task_id,
        user_id=session["user_id"]
    ).first()

    if task is None:
        return jsonify({"error": "Task not found"}), 404

    data = request.get_json()

    task.completed = data["completed"]

    db.session.commit()

    return jsonify(task.to_dict())


# ==================================
# EDIT EXISTING TASK
# ==================================

@app.route("/api/tasks/<int:task_id>", methods=["PUT"])
@login_required
def edit_task(task_id):

    task = Task.query.filter_by(
        id=task_id,
        user_id=session["user_id"]
    ).first()

    if task is None:
        return jsonify({"error": "Task not found"}), 404

    data = request.get_json()

    task.name = data["name"]
    task.subject = data["subject"]
    task.date = data["date"]
    task.priority = data["priority"]

    db.session.commit()

    return jsonify(task.to_dict())


# ==================================
# DELETE TASK
# ==================================

@app.route("/api/tasks/<int:task_id>", methods=["DELETE"])
@login_required
def delete_task(task_id):

    task = Task.query.filter_by(
        id=task_id,
        user_id=session["user_id"]
    ).first()

    if task is None:
        return jsonify({"error": "Task not found"}), 404

    db.session.delete(task)
    db.session.commit()

    return jsonify({"message": "Task deleted successfully"})


# ==================================
# GET STUDY SESSIONS
# ==================================

@app.route("/api/study-sessions", methods=["GET"])
@login_required
def get_study_sessions():

    study_sessions = StudySession.query.filter_by(
        user_id=session["user_id"]
    ).order_by(StudySession.id.desc()).all()

    return jsonify([
        study_session.to_dict()
        for study_session in study_sessions
    ])


# ==================================
# ADD STUDY SESSION
# ==================================

@app.route("/api/study-sessions", methods=["POST"])
@login_required
def add_study_session():

    data = request.get_json()

    if not data:
        return jsonify({"error": "Invalid request"}), 400

    subject = data.get("subject")
    duration = data.get("duration")
    session_date = data.get("session_date")

    if not subject or not session_date:
        return jsonify({
            "error": "Subject and date are required"
        }), 400

    try:
        duration = int(duration)

        if duration <= 0:
            raise ValueError

    except (TypeError, ValueError):
        return jsonify({
            "error": "Duration must be a positive number"
        }), 400

    new_session = StudySession(
        subject=subject,
        duration=duration,
        session_date=session_date,
        user_id=session["user_id"]
    )

    db.session.add(new_session)
    db.session.commit()

    return jsonify({
        "message": "Study session saved successfully",
        "id": new_session.id
    }), 201


# ==================================
# DATABASE INITIALIZATION
# ==================================

def initialize_database():

    db.create_all()

    # Add user_id columns to existing SQLite tables
    # without deleting existing records.

    inspector = inspect(db.engine)

    for table in ["task", "study_session"]:

        columns = [
            column["name"]
            for column in inspector.get_columns(table)
        ]

        if "user_id" not in columns:

            db.session.execute(
                text(f'ALTER TABLE "{table}" ADD COLUMN user_id INTEGER')
            )

    db.session.commit()


# RUN APPLICATION
# ==================================

with app.app_context():
    initialize_database()

if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 5000)),
        debug=False
    )