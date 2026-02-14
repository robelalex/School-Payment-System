from app import create_app
from app.database import db
from app.models import Student, Payment
from app.models.user import User

app = create_app()

with app.app_context():
    # Drop all tables (careful! this deletes all data)
    # db.drop_all()
    
    # Create all tables
    db.create_all()
    print("✅ Database tables created successfully!")
    
    # Check if admin exists
    admin = User.query.filter_by(username='admin').first()
    if not admin:
        admin = User(
            username='admin',
            email='admin@school.com',
            full_name='School Administrator',
            role='admin',
            phone='+251911111111'
        )
        admin.set_password('admin123')
        db.session.add(admin)
        db.session.commit()
        print("✅ Admin user created successfully!")
    else:
        print("✅ Admin user already exists")