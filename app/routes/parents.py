from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from ..models import User, Student, db

parents_bp = Blueprint('parents', __name__)

# ============== GET PARENT'S CHILDREN ==============
@parents_bp.route('/children', methods=['GET'])
@jwt_required()
def get_my_children():
    """Get all children of the logged-in parent"""
    current_user_id = get_jwt_identity()
    parent = User.query.get(current_user_id)
    
    if not parent or parent.role != 'parent':
        return jsonify({'error': 'Access denied'}), 403
    
    children = parent.children.all()
    return jsonify([child.to_dict() for child in children]), 200

# ============== GET CHILD DETAILS ==============
@parents_bp.route('/children/<int:student_id>', methods=['GET'])
@jwt_required()
def get_child_details(student_id):
    """Get details of a specific child (must be parent's child)"""
    current_user_id = get_jwt_identity()
    parent = User.query.get(current_user_id)
    
    if not parent or parent.role != 'parent':
        return jsonify({'error': 'Access denied'}), 403
    
    child = Student.query.get(student_id)
    if not child:
        return jsonify({'error': 'Student not found'}), 404
    
    # Check if this child belongs to the parent
    if child not in parent.children:
        return jsonify({'error': 'Access denied'}), 403
    
    return jsonify(child.to_dict()), 200