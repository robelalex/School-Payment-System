from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..models import Subject, db

subjects_bp = Blueprint('subjects', __name__)

# ============== GET ALL SUBJECTS ==============
@subjects_bp.route('/', methods=['GET'])
@jwt_required()
def get_all_subjects():
    """Get all subjects (optionally filtered by grade)"""
    grade = request.args.get('grade', type=int)
    
    query = Subject.query
    if grade:
        query = query.filter_by(grade=grade)
    
    subjects = query.all()
    return jsonify([s.to_dict() for s in subjects]), 200

# ============== GET SINGLE SUBJECT ==============
@subjects_bp.route('/<int:subject_id>', methods=['GET'])
@jwt_required()
def get_subject(subject_id):
    subject = Subject.query.get_or_404(subject_id)
    return jsonify(subject.to_dict()), 200

# ============== CREATE SUBJECT ==============
@subjects_bp.route('/', methods=['POST'])
@jwt_required()
def create_subject():
    """Create a new subject (admin only)"""
    data = request.json
    
    # Validate required fields
    if not data.get('name') or not data.get('grade'):
        return jsonify({'error': 'name and grade are required'}), 400
    
    # Check if subject already exists for this grade
    existing = Subject.query.filter_by(
        name=data['name'],
        grade=data['grade']
    ).first()
    
    if existing:
        return jsonify({'error': 'Subject already exists for this grade'}), 400
    
    subject = Subject(
        name=data['name'],
        grade=data['grade'],
        description=data.get('description', ''),
        test1_weight=data.get('test1_weight', 0.2),
        test2_weight=data.get('test2_weight', 0.2),
        exam_weight=data.get('exam_weight', 0.6),
        pass_mark=data.get('pass_mark', 50.0),
        max_mark=data.get('max_mark', 100.0)
    )
    
    try:
        db.session.add(subject)
        db.session.commit()
        return jsonify(subject.to_dict()), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

# ============== UPDATE SUBJECT ==============
@subjects_bp.route('/<int:subject_id>', methods=['PUT'])
@jwt_required()
def update_subject(subject_id):
    subject = Subject.query.get_or_404(subject_id)
    data = request.json
    
    if 'name' in data:
        subject.name = data['name']
    if 'description' in data:
        subject.description = data['description']
    if 'test1_weight' in data:
        subject.test1_weight = data['test1_weight']
    if 'test2_weight' in data:
        subject.test2_weight = data['test2_weight']
    if 'exam_weight' in data:
        subject.exam_weight = data['exam_weight']
    if 'pass_mark' in data:
        subject.pass_mark = data['pass_mark']
    if 'max_mark' in data:
        subject.max_mark = data['max_mark']
    
    try:
        db.session.commit()
        return jsonify(subject.to_dict()), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

# ============== DELETE SUBJECT ==============
@subjects_bp.route('/<int:subject_id>', methods=['DELETE'])
@jwt_required()
def delete_subject(subject_id):
    subject = Subject.query.get_or_404(subject_id)
    
    # Check if marks exist for this subject
    from ..models import Mark
    if Mark.query.filter_by(subject_id=subject_id).first():
        return jsonify({'error': 'Cannot delete subject with existing marks'}), 400
    
    try:
        db.session.delete(subject)
        db.session.commit()
        return jsonify({'message': 'Subject deleted successfully'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400