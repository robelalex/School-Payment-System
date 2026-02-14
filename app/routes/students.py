from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..models import Student, Payment, db
from datetime import datetime

students_bp = Blueprint('students', __name__)

@students_bp.route('/', methods=['GET'])
def get_all_students():
    students = Student.query.all()
    return jsonify([student.to_dict() for student in students])

@students_bp.route('/<int:student_id>', methods=['GET'])
def get_student(student_id):
    student = Student.query.get_or_404(student_id)
    return jsonify(student.to_dict())

@students_bp.route('/', methods=['POST'])
def create_student():
    data = request.json
    
    try:
        dob = None
        if data.get('date_of_birth'):
            dob = datetime.strptime(data['date_of_birth'], '%Y-%m-%d').date()
        
        student = Student(
            first_name=data['first_name'],
            last_name=data['last_name'],
            date_of_birth=dob,
            grade=data.get('grade'),
            parent_name=data.get('parent_name'),
            parent_phone=data.get('parent_phone'),
            parent_email=data.get('parent_email')
        )
        
        db.session.add(student)
        db.session.commit()
        
        return jsonify(student.to_dict()), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@students_bp.route('/<int:student_id>', methods=['PUT'])
def update_student(student_id):
    student = Student.query.get_or_404(student_id)
    data = request.json
    
    try:
        if 'first_name' in data:
            student.first_name = data['first_name']
        if 'last_name' in data:
            student.last_name = data['last_name']
        if 'grade' in data:
            student.grade = data['grade']
        if 'parent_name' in data:
            student.parent_name = data['parent_name']
        if 'parent_phone' in data:
            student.parent_phone = data['parent_phone']
        if 'parent_email' in data:
            student.parent_email = data['parent_email']
        
        db.session.commit()
        return jsonify(student.to_dict())
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@students_bp.route('/<int:student_id>/payments', methods=['GET'])
def get_student_payments(student_id):
    from ..models import Payment
    payments = Payment.query.filter_by(student_id=student_id).order_by(Payment.payment_date.desc()).all()
    return jsonify([payment.to_dict() for payment in payments])

@students_bp.route('/<int:student_id>', methods=['DELETE'])
def delete_student(student_id):
    """Delete a student and all their payment records"""
    from ..models import Payment
    
    student = Student.query.get_or_404(student_id)
    
    try:
        # Delete associated payments first
        Payment.query.filter_by(student_id=student_id).delete()
        
        # Then delete the student
        db.session.delete(student)
        db.session.commit()
        
        return jsonify({
            'message': f'Student {student.first_name} {student.last_name} deleted successfully',
            'success': True
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({
            'error': str(e),
            'success': False
        }), 400
    