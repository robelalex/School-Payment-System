from app import create_app
from app.database import db
from app.models import Class

app = create_app()

with app.app_context():
    # Create classes for Grades 1-8, Section A
    for grade in range(1, 9):
        class_name = f"Grade {grade}A"
        existing = Class.query.filter_by(grade=grade, section='A').first()
        if not existing:
            class_obj = Class(
                grade=grade,
                section='A',
                academic_year='2025-2026',
                room_number=f"Room {100 + grade}"
            )
            db.session.add(class_obj)
            print(f"✅ Created {class_name}")
    
    db.session.commit()
    print("✅ All classes created successfully!")