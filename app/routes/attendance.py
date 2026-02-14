from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..models import Attendance, Student, User, db
from datetime import datetime, date

attendance_bp = Blueprint('attendance', __name__)

# ============== MARK ATTENDANCE ==============
@attendance_bp.route('/', methods=['POST'])
@jwt_required()
def mark_attendance():
    """Mark attendance for a student"""
    data = request.json
    current_user_id = get_jwt_identity()
    
    # Validate required fields
    if not data.get('student_id') or not data.get('status'):
        return jsonify({'error': 'student_id and status are required'}), 400
    
    # Validate status
    valid_statuses = ['present', 'absent', 'late', 'excused']
    if data['status'] not in valid_statuses:
        return jsonify({'error': f'Status must be one of: {valid_statuses}'}), 400
    
    # Check if student exists
    student = Student.query.get(data['student_id'])
    if not student:
        return jsonify({'error': 'Student not found'}), 404
    
    # Check if attendance already marked for today
    attendance_date = datetime.strptime(data.get('date', date.today().isoformat()), '%Y-%m-%d').date()
    existing = Attendance.query.filter_by(
        student_id=data['student_id'],
        date=attendance_date
    ).first()
    
    if existing:
        # Update existing attendance
        existing.status = data['status']
        existing.notes = data.get('notes', existing.notes)
        existing.marked_by = current_user_id
        db.session.commit()
        return jsonify({'message': 'Attendance updated', 'attendance': existing.to_dict()}), 200
    else:
        # Create new attendance
        attendance = Attendance(
            student_id=data['student_id'],
            date=attendance_date,
            status=data['status'],
            notes=data.get('notes', ''),
            marked_by=current_user_id
        )
        db.session.add(attendance)
        db.session.commit()
        return jsonify({'message': 'Attendance marked', 'attendance': attendance.to_dict()}), 201

# ============== GET ATTENDANCE FOR A STUDENT ==============
@attendance_bp.route('/student/<int:student_id>', methods=['GET'])
@jwt_required()
def get_student_attendance(student_id):
    """Get attendance records for a specific student"""
    # Optional date range
    start_date = request.args.get('start_date')
    end_date = request.args.get('end_date')
    
    query = Attendance.query.filter_by(student_id=student_id)
    
    if start_date:
        query = query.filter(Attendance.date >= datetime.strptime(start_date, '%Y-%m-%d').date())
    if end_date:
        query = query.filter(Attendance.date <= datetime.strptime(end_date, '%Y-%m-%d').date())
    
    attendance = query.order_by(Attendance.date.desc()).all()
    return jsonify([a.to_dict() for a in attendance]), 200

# ============== GET ATTENDANCE FOR A CLASS ==============
@attendance_bp.route('/class/<int:class_id>', methods=['GET'])
@jwt_required()
def get_class_attendance(class_id):
    """Get attendance for all students in a class for a specific date"""
    date_str = request.args.get('date', date.today().isoformat())
    attendance_date = datetime.strptime(date_str, '%Y-%m-%d').date()
    
    # Get all students in the class
    students = Student.query.filter_by(class_id=class_id).all()
    
    result = []
    for student in students:
        attendance = Attendance.query.filter_by(
            student_id=student.id,
            date=attendance_date
        ).first()
        
        result.append({
            'student_id': student.id,
            'student_name': student.full_name,
            'attendance': attendance.to_dict() if attendance else None,
            'status': attendance.status if attendance else 'not_marked'
        })
    
    return jsonify(result), 200

# ============== GET ATTENDANCE SUMMARY ==============
@attendance_bp.route('/summary/<int:student_id>', methods=['GET'])
@jwt_required()
def get_attendance_summary(student_id):
    """Get attendance summary for a student (percentage)"""
    # Get date range (default: current month)
    year = request.args.get('year', datetime.now().year)
    month = request.args.get('month', datetime.now().month)
    
    start_date = date(int(year), int(month), 1)
    if int(month) == 12:
        end_date = date(int(year) + 1, 1, 1)
    else:
        end_date = date(int(year), int(month) + 1, 1)
    
    attendance = Attendance.query.filter(
        Attendance.student_id == student_id,
        Attendance.date >= start_date,
        Attendance.date < end_date
    ).all()
    
    total = len(attendance)
    present = sum(1 for a in attendance if a.status == 'present')
    absent = sum(1 for a in attendance if a.status == 'absent')
    late = sum(1 for a in attendance if a.status == 'late')
    excused = sum(1 for a in attendance if a.status == 'excused')
    
    percentage = (present / total * 100) if total > 0 else 0
    
    return jsonify({
        'student_id': student_id,
        'year': year,
        'month': month,
        'total_days': total,
        'present': present,
        'absent': absent,
        'late': late,
        'excused': excused,
        'attendance_percentage': round(percentage, 2)
    }), 200