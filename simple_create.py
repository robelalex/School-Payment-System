from app import create_app
from app.database import db
from app.models import Student, Payment

app = create_app()

with app.app_context():
    # Create tables
    db.create_all()
    print("✅ Database tables created successfully!")