from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..models import Class, User, Student, db

classes_bp = Blueprint('classes', __name__)

# ============== GET ALL CLASSES ==============
@classes_bp.route('/', methods=['GET'])
@jwt_required()
def get_all_classes():
    """Get all classes"""
    classes = Class.query.all()
    return jsonify([c.to_dict() for c in classes]), 200

# ============== GET SINGLE CLASS ==============
@classes_bp.route('/<int:class_id>', methods=['GET'])
@jwt_required()
def get_class(class_id):
    """Get a specific class by ID"""
    class_obj = Class.query.get_or_404(class_id)
    return jsonify(class_obj.to_dict()), 200

# ============== CREATE NEW CLASS ==============
@classes_bp.route('/', methods=['POST'])
@jwt_required()
def create_class():
    """Create a new class (admin only)"""
    data = request.json
    
    # Check if class already exists
    existing = Class.query.filter_by(
        grade=data['grade'], 
        section=data.get('section', 'A'),
        academic_year=data.get('academic_year', '2025-2026')
    ).first()
    
    if existing:
        return jsonify({'error': 'Class already exists'}), 400
    
    class_obj = Class(
        grade=data['grade'],
        section=data.get('section', 'A'),
        academic_year=data.get('academic_year', '2025-2026'),
        room_number=data.get('room_number'),
        teacher_id=data.get('teacher_id')
    )
    
    try:
        db.session.add(class_obj)
        db.session.commit()
        return jsonify(class_obj.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

# ============== UPDATE CLASS ==============
@classes_bp.route('/<int:class_id>', methods=['PUT'])
@jwt_required()
def update_class(class_id):
    """Update class information"""
    class_obj = Class.query.get_or_404(class_id)
    data = request.json
    
    if 'teacher_id' in data:
        # Check if teacher exists and is a teacher
        teacher = User.query.get(data['teacher_id'])
        if teacher and teacher.role == 'teacher':
            class_obj.teacher_id = data['teacher_id']
        else:
            return jsonify({'error': 'Invalid teacher ID'}), 400
    
    if 'room_number' in data:
        class_obj.room_number = data['room_number']
    if 'section' in data:
        class_obj.section = data['section']
    if 'academic_year' in data:
        class_obj.academic_year = data['academic_year']
    if 'is_active' in data:
        class_obj.is_active = data['is_active']
    
    try:
        db.session.commit()
        return jsonify(class_obj.to_dict()), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

# ============== DELETE CLASS ==============
@classes_bp.route('/<int:class_id>', methods=['DELETE'])
@jwt_required()
def delete_class(class_id):
    """Delete a class (admin only)"""
    class_obj = Class.query.get_or_404(class_id)
    
    # Check if class has students
    if class_obj.student_count > 0:
        return jsonify({'error': 'Cannot delete class with students'}), 400
    
    try:
        db.session.delete(class_obj)
        db.session.commit()
        return jsonify({'message': 'Class deleted successfully'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

# ============== GET STUDENTS IN CLASS ==============
@classes_bp.route('/<int:class_id>/students', methods=['GET'])
@jwt_required()
def get_class_students(class_id):
    """Get all students in a class"""
    class_obj = Class.query.get_or_404(class_id)
    students = Student.query.filter_by(class_id=class_id).all()
    return jsonify([s.to_dict() for s in students]), 200

# ============== ASSIGN STUDENT TO CLASS ==============
@classes_bp.route('/<int:class_id>/assign-student/<int:student_id>', methods=['POST'])
@jwt_required()
def assign_student(class_id, student_id):
    """Assign a student to a class"""
    class_obj = Class.query.get_or_404(class_id)
    student = Student.query.get_or_404(student_id)
    
    student.class_id = class_id
    student.grade = f"Grade {class_obj.grade}"  # Update grade string for backward compatibility
    
    try:
        db.session.commit()
        return jsonify({'message': 'Student assigned successfully'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400