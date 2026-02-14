from app import create_app
from app.database import db
from app.models import User, Class

app = create_app()

with app.app_context():
    # Find a class (Grade 5A)
    class_obj = Class.query.filter_by(grade=5, section='A').first()
    
    if class_obj:
        # Create teacher
        teacher = User(
            username='teacher',
            email='teacher@school.com',
            full_name='Mr. Kebede',
            role='teacher',
            phone='+251922223344',
            class_id=class_obj.id
        )
        teacher.set_password('teacher123')
        
        # Check if teacher already exists
        existing = User.query.filter_by(username='teacher').first()
        if not existing:
            db.session.add(teacher)
            db.session.commit()
            print(f"✅ Teacher created: teacher / teacher123")
            print(f"✅ Assigned to: {class_obj.name}")
        else:
            print("✅ Teacher already exists")
    else:
        print("❌ Class Grade 5A not found. Run create_classes.py first")