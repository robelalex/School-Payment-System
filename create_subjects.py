from app import create_app
from app.database import db
from app.models import Subject

app = create_app()

with app.app_context():
    # Subjects for each grade (1-8)
    subjects_by_grade = {
        1: ['Mathematics', 'English', 'Science', 'Art'],
        2: ['Mathematics', 'English', 'Science', 'Art'],
        3: ['Mathematics', 'English', 'Science', 'Social Studies', 'Art'],
        4: ['Mathematics', 'English', 'Science', 'Social Studies', 'Art'],
        5: ['Mathematics', 'English', 'Science', 'Social Studies', 'Art'],
        6: ['Mathematics', 'English', 'Science', 'Social Studies', 'Art'],
        7: ['Mathematics', 'English', 'Science', 'Social Studies', 'Art'],
        8: ['Mathematics', 'English', 'Science', 'Social Studies', 'Art']
    }
    
    for grade, subjects in subjects_by_grade.items():
        for subject_name in subjects:
            existing = Subject.query.filter_by(name=subject_name, grade=grade).first()
            if not existing:
                subject = Subject(
                    name=subject_name,
                    grade=grade,
                    description=f"{subject_name} for Grade {grade}",
                    test1_weight=0.2,
                    test2_weight=0.2,
                    exam_weight=0.6,
                    pass_mark=50.0,
                    max_mark=100.0
                )
                db.session.add(subject)
                print(f"✅ Created {subject_name} for Grade {grade}")
    
    db.session.commit()
    print("✅ All subjects created successfully!")