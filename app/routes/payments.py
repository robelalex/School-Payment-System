from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..models import Payment, Student, db
from datetime import datetime
import uuid

payments_bp = Blueprint('payments', __name__)

def generate_receipt_number():
    return f"REC-{datetime.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"

@payments_bp.route('/', methods=['GET'])
def get_all_payments():
    student_id = request.args.get('student_id')
    status = request.args.get('status')
    from_date = request.args.get('from_date')
    to_date = request.args.get('to_date')
    
    query = Payment.query
    
    if student_id:
        query = query.filter_by(student_id=student_id)
    if status:
        query = query.filter_by(status=status)
    if from_date:
        query = query.filter(Payment.payment_date >= datetime.strptime(from_date, '%Y-%m-%d'))
    if to_date:
        query = query.filter(Payment.payment_date <= datetime.strptime(to_date, '%Y-%m-%d'))
    
    payments = query.order_by(Payment.payment_date.desc()).all()
    return jsonify([payment.to_dict() for payment in payments])

@payments_bp.route('/', methods=['POST'])
def record_payment():
    data = request.json
    
    try:
        student = Student.query.get_or_404(data['student_id'])
        
        payment = Payment(
            student_id=data['student_id'],
            amount=data['amount'],
            payment_method=data.get('payment_method', 'cash'),
            status='completed',
            receipt_number=generate_receipt_number(),
            notes=data.get('notes', ''),
            recorded_by=data.get('recorded_by', 'admin'),
            transaction_id=data.get('transaction_id', f"MANUAL-{uuid.uuid4().hex[:10].upper()}")
        )
        
        db.session.add(payment)
        db.session.commit()
        
        return jsonify(payment.to_dict()), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 400

@payments_bp.route('/<int:payment_id>', methods=['GET'])
def get_payment(payment_id):
    payment = Payment.query.get_or_404(payment_id)
    return jsonify(payment.to_dict())