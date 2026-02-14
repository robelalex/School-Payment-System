from .database import db
from datetime import datetime
from flask_bcrypt import generate_password_hash, check_password_hash

# ============== USER MODEL ==============
class User(db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(200), nullable=False)
    
    # User Role: 'admin', 'teacher', 'parent', 'accountant'
    role = db.Column(db.String(20), nullable=False, default='parent')
    
    # Personal Info
    full_name = db.Column(db.String(100))
    phone = db.Column(db.String(20))
    
    # For Teachers: which class they teach (one-to-one with Class)
    class_id = db.Column(db.Integer, db.ForeignKey('classes.id'), nullable=True)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    is_active = db.Column(db.Boolean, default=True)
    
    # Relationship (teacher to class)
    taught_class = db.relationship('Class', foreign_keys=[class_id], backref='homeroom_teacher')
    
    # ... rest of the User model methods (set_password, check_password, to_dict)
    
    def set_password(self, password):
        """Hash and set password"""
        self.password_hash = generate_password_hash(password).decode('utf-8')
    
    def check_password(self, password):
        """Verify password"""
        return check_password_hash(self.password_hash, password)
    
    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'full_name': self.full_name,
            'role': self.role,
            'phone': self.phone,
            'class_id': self.class_id,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'is_active': self.is_active
        }

# Association table for Parent-Student relationship
parent_student = db.Table('parent_student',
    db.Column('parent_id', db.Integer, db.ForeignKey('users.id'), primary_key=True),
    db.Column('student_id', db.Integer, db.ForeignKey('students.id'), primary_key=True)
)


# ============== CLASS MODEL ==============
class Class(db.Model):
    __tablename__ = 'classes'
    
    id = db.Column(db.Integer, primary_key=True)
    grade = db.Column(db.Integer, nullable=False)  # 1,2,3,4,5,6,7,8
    section = db.Column(db.String(1), nullable=False, default='A')  # A, B, C
    academic_year = db.Column(db.String(9), default='2025-2026')  # e.g., "2025-2026"
    
    # Homeroom teacher (one teacher per class)
    teacher_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    teacher = db.relationship('User', foreign_keys=[teacher_id], backref='homeroom_class')
    
    # Room/location
    room_number = db.Column(db.String(20))
    
    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    is_active = db.Column(db.Boolean, default=True)
    
    @property
    def name(self):
        """Return class name like 'Grade 5A'"""
        return f"Grade {self.grade}{self.section}"
    
    @property
    def student_count(self):
        """Count students in this class"""
        return Student.query.filter_by(class_id=self.id).count()
    
    @property
    def total_fees_collected(self):
        """Sum of all payments for students in this class"""
        students = Student.query.filter_by(class_id=self.id).all()
        total = 0
        for student in students:
            total += student.total_paid
        return total
    
    @property
    def total_fees_expected(self):
        """Expected fees (assuming 5000 per student)"""
        return self.student_count * 5000
    
    @property
    def collection_rate(self):
        """Percentage of fees collected"""
        if self.total_fees_expected == 0:
            return 0
        return (self.total_fees_collected / self.total_fees_expected) * 100
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'grade': self.grade,
            'section': self.section,
            'academic_year': self.academic_year,
            'teacher_id': self.teacher_id,
            'teacher_name': self.teacher.full_name if self.teacher else None,
            'room_number': self.room_number,
            'student_count': self.student_count,
            'total_collected': self.total_fees_collected,
            'total_expected': self.total_fees_expected,
            'collection_rate': self.collection_rate,
            'is_active': self.is_active,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


# ============== STUDENT MODEL ==============
class Student(db.Model):
    __tablename__ = 'students'
    
    id = db.Column(db.Integer, primary_key=True)
    first_name = db.Column(db.String(50), nullable=False)
    last_name = db.Column(db.String(50), nullable=False)
    date_of_birth = db.Column(db.Date)
    
    # Link to Class (instead of just grade string)
    class_id = db.Column(db.Integer, db.ForeignKey('classes.id'), nullable=True)
    
    # Keep grade for backward compatibility
    grade = db.Column(db.String(20))  # Can be derived from class
    
    parent_name = db.Column(db.String(100))
    parent_phone = db.Column(db.String(20))
    parent_email = db.Column(db.String(100))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    payments = db.relationship('Payment', backref='student', lazy=True)
    parents = db.relationship('User', secondary=parent_student, 
                              backref=db.backref('children', lazy='dynamic'))
    class_obj = db.relationship('Class', backref='students')
    
    @property
    def total_paid(self):
        return sum(payment.amount for payment in self.payments if payment.status == 'completed')
    
    @property
    def current_balance(self):
        return 5000 - self.total_paid
    
    def to_dict(self):
        return {
            'id': self.id,
            'first_name': self.first_name,
            'last_name': self.last_name,
            'full_name': f"{self.first_name} {self.last_name}",
            'grade': self.grade,
            'class_id': self.class_id,
            'class_name': self.class_obj.name if self.class_obj else None,
            'parent_name': self.parent_name,
            'parent_phone': self.parent_phone,
            'parent_email': self.parent_email,
            'total_paid': self.total_paid,
            'current_balance': self.current_balance,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

# ============== PAYMENT MODEL ==============
class Payment(db.Model):
    __tablename__ = 'payments'
    
    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('students.id'), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    payment_date = db.Column(db.DateTime, default=datetime.utcnow)
    payment_method = db.Column(db.String(50))
    transaction_id = db.Column(db.String(100), unique=True)
    status = db.Column(db.String(20), default='pending')
    receipt_number = db.Column(db.String(50), unique=True)
    notes = db.Column(db.Text)
    recorded_by = db.Column(db.String(100))
    
    def to_dict(self):
        return {
            'id': self.id,
            'student_id': self.student_id,
            'student_name': f"{self.student.first_name} {self.student.last_name}" if self.student else None,
            'amount': self.amount,
            'payment_date': self.payment_date.isoformat(),
            'payment_method': self.payment_method,
            'transaction_id': self.transaction_id,
            'status': self.status,
            'receipt_number': self.receipt_number,
            'notes': self.notes
        }
    # ============== ATTENDANCE MODEL ==============
class Attendance(db.Model):
    __tablename__ = 'attendance'
    
    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('students.id'), nullable=False)
    date = db.Column(db.Date, nullable=False, default=datetime.utcnow)
    status = db.Column(db.String(10), nullable=False)  # 'present', 'absent', 'late', 'excused'
    
    # Who marked this attendance
    marked_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    
    # Optional notes
    notes = db.Column(db.Text)
    
    # Timestamp
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    student = db.relationship('Student', backref='attendance_records')
    marker = db.relationship('User', foreign_keys=[marked_by])
    
    def to_dict(self):
        return {
            'id': self.id,
            'student_id': self.student_id,
            'student_name': self.student.full_name if self.student else None,
            'date': self.date.isoformat() if self.date else None,
            'status': self.status,
            'marked_by': self.marked_by,
            'marker_name': self.marker.full_name if self.marker else None,
            'notes': self.notes,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }
    # ============== SUBJECT MODEL ==============
class Subject(db.Model):
    __tablename__ = 'subjects'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(50), nullable=False)  # Mathematics, English, Science, etc.
    grade = db.Column(db.Integer, nullable=False)  # Which grade this subject is for (1-8)
    description = db.Column(db.String(200))
    
    # Assessment weights
    test1_weight = db.Column(db.Float, default=0.2)  # 20%
    test2_weight = db.Column(db.Float, default=0.2)  # 20%
    exam_weight = db.Column(db.Float, default=0.6)   # 60%
    
    # Passing criteria
    pass_mark = db.Column(db.Float, default=50.0)    # 50% to pass
    max_mark = db.Column(db.Float, default=100.0)    # Maximum possible mark
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    marks = db.relationship('Mark', backref='subject_ref', lazy=True)
    
    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'grade': self.grade,
            'description': self.description,
            'test1_weight': self.test1_weight,
            'test2_weight': self.test2_weight,
            'exam_weight': self.exam_weight,
            'pass_mark': self.pass_mark,
            'max_mark': self.max_mark,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


# ============== MARK MODEL ==============
class Mark(db.Model):
    __tablename__ = 'marks'
    
    id = db.Column(db.Integer, primary_key=True)
    student_id = db.Column(db.Integer, db.ForeignKey('students.id'), nullable=False)
    subject_id = db.Column(db.Integer, db.ForeignKey('subjects.id'), nullable=False)
    
    # Term (1, 2, 3, or 4)
    term = db.Column(db.Integer, nullable=False)
    academic_year = db.Column(db.String(9), default='2025-2026')
    
    # Assessment marks
    test1 = db.Column(db.Float, nullable=True)
    test2 = db.Column(db.Float, nullable=True)
    exam = db.Column(db.Float, nullable=True)
    
    # Calculated fields
    total = db.Column(db.Float, nullable=True)
    grade = db.Column(db.String(2), nullable=True)  # A, B, C, D, F
    status = db.Column(db.String(10), nullable=True)  # 'pass', 'fail'
    
    # Who entered the marks
    entered_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    
    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    student = db.relationship('Student', backref='marks')
    subject = db.relationship('Subject', foreign_keys=[subject_id])
    entered_by_user = db.relationship('User', foreign_keys=[entered_by])
    
    def calculate_total(self):
        """Calculate weighted total based on subject weights"""
        subject = Subject.query.get(self.subject_id)
        if not subject:
            return 0
        
        total = 0
        if self.test1 is not None:
            total += self.test1 * subject.test1_weight
        if self.test2 is not None:
            total += self.test2 * subject.test2_weight
        if self.exam is not None:
            total += self.exam * subject.exam_weight
        
        self.total = round(total, 2)
        return self.total
    
    def determine_grade(self):
        """Determine letter grade based on total"""
        if not self.total:
            self.calculate_total()
        
        if self.total >= 90:
            self.grade = 'A+'
        elif self.total >= 85:
            self.grade = 'A'
        elif self.total >= 80:
            self.grade = 'A-'
        elif self.total >= 75:
            self.grade = 'B+'
        elif self.total >= 70:
            self.grade = 'B'
        elif self.total >= 65:
            self.grade = 'B-'
        elif self.total >= 60:
            self.grade = 'C+'
        elif self.total >= 55:
            self.grade = 'C'
        elif self.total >= 50:
            self.grade = 'C-'
        else:
            self.grade = 'F'
        
        return self.grade
    
    def determine_status(self):
        """Determine pass/fail status"""
        subject = Subject.query.get(self.subject_id)
        if not subject:
            return 'unknown'
        
        if not self.total:
            self.calculate_total()
        
        self.status = 'pass' if self.total >= subject.pass_mark else 'fail'
        return self.status
    
    def to_dict(self):
        return {
            'id': self.id,
            'student_id': self.student_id,
            'student_name': self.student.full_name if self.student else None,
            'subject_id': self.subject_id,
            'subject_name': self.subject.name if self.subject else None,
            'term': self.term,
            'academic_year': self.academic_year,
            'test1': self.test1,
            'test2': self.test2,
            'exam': self.exam,
            'total': self.total,
            'grade': self.grade,
            'status': self.status,
            'entered_by': self.entered_by,
            'entered_by_name': self.entered_by_user.full_name if self.entered_by_user else None,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }