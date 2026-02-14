from app import create_app
from app.database import db
from app.models import Student, Payment
from app.models.user import User

app = create_app()

with app.app_context():
    # Create all tables
    db.create_all()
    print("✅ All tables created successfully!")