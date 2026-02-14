from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..models import Mark, Student, Subject, User, db
from datetime import datetime

marks_bp = Blueprint('marks', __name__)

# ============== GET MARKS ==============
@marks_bp.route('/', methods=['GET'])
@jwt_required()
def get_marks():
    """Get marks with optional filters"""
    student_id = request.args.get('student_id', type=int)
    subject_id = request.args.get('subject_id', type=int)
    class_id = request.args.get('class_id', type=int)
    term = request.args.get('term', type=int)
    academic_year = request.args.get('academic_year', '2025-2026')
    
    query = Mark.query.filter_by(academic_year=academic_year)
    
    if student_id:
        query = query.filter_by(student_id=student_id)
    if subject_id:
        query = query.filter_by(subject_id=subject_id)
    if term:
        query = query.filter_by(term=term)
    
    # If class_id provided, get all students in that class
    if class_id:
        students = Student.query.filter_by(class_id=class_id).all()
        student_ids = [s.id for s in students]
        query = query.filter(Mark.student_id.in_(student_ids))
    
    marks = query.all()
    return jsonify([m.to_dict() for m in marks]), 200

# ============== GET SINGLE MARK ==============
@marks_bp.route('/<int:mark_id>', methods=['GET'])
@jwt_required()
def get_mark(mark_id):
    mark = Mark.query.get_or_404(mark_id)
    return jsonify(mark.to_dict()), 200

# ============== CREATE OR UPDATE MARK ==============
@marks_bp.route('/', methods=['POST'])
@jwt_required()
def save_mark():
    """Create or update a mark"""
    data = request.json
    current_user_id = get_jwt_identity()
    
    # Validate required fields
    required = ['student_id', 'subject_id', 'term']
    for field in required:
        if field not in data:
            return jsonify({'error': f'{field} is required'}), 400
    
    # Check if mark already exists
    existing = Mark.query.filter_by(
        student_id=data['student_id'],
        subject_id=data['subject_id'],
        term=data['term'],
        academic_year=data.get('academic_year', '2025-2026')
    ).first()
    
    if existing:
        # Update existing mark
        if 'test1' in data:
            existing.test1 = data['test1']
        if 'test2' in data:
            existing.test2 = data['test2']
        if 'exam' in data:
            existing.exam = data['exam']
        
        existing.entered_by = current_user_id
        existing.calculate_total()
        existing.determine_grade()
        existing.determine_status()
        
        try:
            db.session.commit()
            return jsonify({'message': 'Mark updated', 'mark': existing.to_dict()}), 200
        except Exception as e:
            db.session.rollback()
            return jsonify({'error': str(e)}), 400
    else:
        # Create new mark
        mark = Mark(
            student_id=data['student_id'],
            subject_id=data['subject_id'],
            term=data['term'],
            academic_year=data.get('academic_year', '2025-2026'),
            test1=data.get('test1'),
            test2=data.get('test2'),
            exam=data.get('exam'),
            entered_by=current_user_id
        )
        
        mark.calculate_total()
        mark.determine_grade()
        mark.determine_status()
        
        try:
            db.session.add(mark)
            db.session.commit()
            return jsonify({'message': 'Mark created', 'mark': mark.to_dict()}), 201
        except Exception as e:
            db.session.rollback()
            return jsonify({'error': str(e)}), 400

# ============== GET STUDENT REPORT CARD ==============
@marks_bp.route('/report-card/<int:student_id>', methods=['GET'])
@jwt_required()
def get_report_card(student_id):
    """Get complete report card for a student"""
    term = request.args.get('term', type=int, default=1)
    academic_year = request.args.get('academic_year', '2025-2026')
    
    student = Student.query.get_or_404(student_id)
    marks = Mark.query.filter_by(
        student_id=student_id,
        term=term,
        academic_year=academic_year
    ).all()
    
    # Calculate averages
    total_marks = 0
    total_subjects = len(marks)
    for mark in marks:
        total_marks += mark.total or 0
    
    average = total_marks / total_subjects if total_subjects > 0 else 0
    
    # Determine overall status
    failed_subjects = [m for m in marks if m.status == 'fail']
    overall_status = 'pass' if len(failed_subjects) == 0 else 'fail'
    
    return jsonify({
        'student': student.to_dict(),
        'term': term,
        'academic_year': academic_year,
        'marks': [m.to_dict() for m in marks],
        'total_subjects': total_subjects,
        'average': round(average, 2),
        'overall_status': overall_status,
        'failed_subjects': len(failed_subjects)
    }), 200