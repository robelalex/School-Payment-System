from app import create_app
from app.database import db
from app.models import User, Student

app = create_app()

with app.app_context():
    # Create a parent
    parent = User(
        username='parent1',
        email='parent@example.com',
        full_name='Kebede Family',
        role='parent',
        phone='+251933334455'
    )
    parent.set_password('parent123')
    
    # Check if parent already exists
    existing = User.query.filter_by(username='parent1').first()
    if not existing:
        db.session.add(parent)
        db.session.commit()
        print("✅ Parent created: parent1 / parent123")
        
        # Link to some students (if they exist)
        students = Student.query.limit(2).all()
        if students:
            parent.children.extend(students)
            db.session.commit()
            print(f"✅ Linked parent to {len(students)} students")
    else:
        print("✅ Parent already exists")