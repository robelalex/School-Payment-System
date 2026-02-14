from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..models import Student, Payment, User, Class, Mark, db
from sqlalchemy import func
from datetime import datetime, timedelta

admin_bp = Blueprint('admin', __name__)

@admin_bp.route('/dashboard', methods=['GET'])
def dashboard_summary():
    total_students = Student.query.count()
    total_payments = db.session.query(func.sum(Payment.amount)).filter_by(status='completed').scalar() or 0
    
    week_ago = datetime.now() - timedelta(days=7)
    recent_payments = Payment.query.filter(Payment.payment_date >= week_ago).count()
    
    students = Student.query.all()
    low_balance_students = 0
    for student in students:
        if student.current_balance < 1000:
            low_balance_students += 1
    
    return jsonify({
        'total_students': total_students,
        'total_payments_volume': float(total_payments),
        'recent_payments_count': recent_payments,
        'low_balance_students': low_balance_students
    })

@admin_bp.route('/reports/monthly', methods=['GET'])
def monthly_report():
    month = request.args.get('month', datetime.now().strftime('%Y-%m'))
    
    try:
        year, month_num = map(int, month.split('-'))
        start_date = datetime(year, month_num, 1)
        if month_num == 12:
            end_date = datetime(year + 1, 1, 1)
        else:
            end_date = datetime(year, month_num + 1, 1)
    except:
        return jsonify({'error': 'Invalid month format. Use YYYY-MM'}), 400
    
    payments = Payment.query.filter(
        Payment.status == 'completed',
        Payment.payment_date >= start_date,
        Payment.payment_date < end_date
    ).all()
    
    total_amount = sum(p.amount for p in payments)
    
    by_method = {}
    for p in payments:
        by_method[p.payment_method] = by_method.get(p.payment_method, 0) + p.amount
    
    return jsonify({
        'month': month,
        'total_payments': len(payments),
        'total_amount': float(total_amount),
        'by_payment_method': {k: float(v) for k, v in by_method.items()},
        'payments': [p.to_dict() for p in payments[:50]]
    })
# ============== PROMOTION SYSTEM ==============
@admin_bp.route('/promote/class/<int:class_id>', methods=['POST'])
@jwt_required()
def promote_class(class_id):
    """Promote all passing students in a class to the next grade"""
    current_user = get_jwt_identity()
    user = User.query.get(current_user)
    
    if user.role != 'admin':
        return jsonify({'error': 'Admin access required'}), 403
    
    class_obj = Class.query.get_or_404(class_id)
    students = Student.query.filter_by(class_id=class_id).all()
    
    promoted = []
    failed = []
    retained = []
    
    for student in students:
        # Check if student passed all subjects
        marks = Mark.query.filter_by(
            student_id=student.id,
            academic_year=class_obj.academic_year
        ).all()
        
        if not marks:
            retained.append({'student': student.full_name, 'reason': 'No marks found'})
            continue
        
        # Check if any subject failed
        has_failed = any(m.status == 'fail' for m in marks)
        
        if has_failed:
            retained.append({'student': student.full_name, 'reason': 'Failed one or more subjects'})
            failed.append(student.full_name)
        else:
            # Promote to next grade
            next_grade = class_obj.grade + 1
            if next_grade <= 8:
                # Find next grade class
                next_class = Class.query.filter_by(
                    grade=next_grade,
                    section=class_obj.section,
                    academic_year=str(int(class_obj.academic_year.split('-')[0]) + 1) + '-' + str(int(class_obj.academic_year.split('-')[1]) + 1)
                ).first()
                
                if next_class:
                    student.class_id = next_class.id
                    student.grade = f"Grade {next_grade}"
                    promoted.append(student.full_name)
                else:
                    retained.append({'student': student.full_name, 'reason': 'Next grade class not found'})
            else:
                # Graduated from Grade 8
                student.status = 'graduated'
                promoted.append(f"{student.full_name} (GRADUATED)")
    
    try:
        db.session.commit()
        return jsonify({
            'message': 'Promotion process completed',
            'promoted': promoted,
            'retained': retained,
            'total_promoted': len(promoted),
            'total_retained': len(retained)
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@admin_bp.route('/promote/student/<int:student_id>', methods=['POST'])
@jwt_required()
def promote_student(student_id):
    """Manually promote a specific student"""
    current_user = get_jwt_identity()
    user = User.query.get(current_user)
    
    if user.role != 'admin':
        return jsonify({'error': 'Admin access required'}), 403
    
    student = Student.query.get_or_404(student_id)
    
    if not student.class_id:
        return jsonify({'error': 'Student not assigned to any class'}), 400
    
    class_obj = Class.query.get(student.class_id)
    next_grade = class_obj.grade + 1
    
    if next_grade > 8:
        student.status = 'graduated'
        message = f"{student.full_name} has graduated!"
    else:
        next_class = Class.query.filter_by(
            grade=next_grade,
            section=class_obj.section,
            academic_year=str(int(class_obj.academic_year.split('-')[0]) + 1) + '-' + str(int(class_obj.academic_year.split('-')[1]) + 1)
        ).first()
        
        if not next_class:
            return jsonify({'error': 'Next grade class not found'}), 400
        
        student.class_id = next_class.id
        student.grade = f"Grade {next_grade}"
        message = f"{student.full_name} promoted to Grade {next_grade}"
    
    try:
        db.session.commit()
        return jsonify({'message': message, 'student': student.to_dict()}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@admin_bp.route('/class-performance/<int:class_id>', methods=['GET'])
@jwt_required()
def class_performance(class_id):
    """Get performance summary for a class"""
    class_obj = Class.query.get_or_404(class_id)
    students = Student.query.filter_by(class_id=class_id).all()
    
    performance = []
    class_average = 0
    
    for student in students:
        marks = Mark.query.filter_by(
            student_id=student.id,
            academic_year=class_obj.academic_year
        ).all()
        
        if marks:
            avg = sum(m.total for m in marks if m.total) / len(marks)
            class_average += avg
            status = 'pass' if all(m.status == 'pass' for m in marks) else 'fail'
        else:
            avg = 0
            status = 'no_marks'
        
        performance.append({
            'student_id': student.id,
            'student_name': student.full_name,
            'average': round(avg, 2),
            'status': status
        })
    
    class_average = class_average / len(students) if students else 0
    
    return jsonify({
        'class_name': class_obj.name,
        'total_students': len(students),
        'class_average': round(class_average, 2),
        'performance': performance
    }), 200