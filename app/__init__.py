from flask import Flask
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_bcrypt import Bcrypt
from .config import Config
from .database import db, migrate


# Initialize extensions
jwt = JWTManager()
bcrypt = Bcrypt()

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    
    # JWT Configuration
    app.config['JWT_SECRET_KEY'] = 'super-secret-key-change-in-production'
    app.config['JWT_ACCESS_TOKEN_EXPIRES'] = 86400  # 24 hours
    
    CORS(app)
    
    # Initialize extensions
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    bcrypt.init_app(app)
    
    # Import blueprints from routes folder
    from .routes.auth import auth_bp
    from .routes.students import students_bp
    from .routes.payments import payments_bp
    from .routes.admin import admin_bp
    from .routes.classes import classes_bp
    from .routes.attendance import attendance_bp
    from .routes.subjects import subjects_bp
    from .routes.marks import marks_bp
    from .routes.parents import parents_bp
    
    # Register blueprints
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(students_bp, url_prefix='/api/students')
    app.register_blueprint(payments_bp, url_prefix='/api/payments')
    app.register_blueprint(admin_bp, url_prefix='/api/admin')
    app.register_blueprint(classes_bp, url_prefix='/api/classes')
    app.register_blueprint(attendance_bp, url_prefix='/api/attendance')
    app.register_blueprint(subjects_bp, url_prefix='/api/subjects')
    app.register_blueprint(marks_bp, url_prefix='/api/marks')
    app.register_blueprint(parents_bp, url_prefix='/api/parents')
    
    @app.route('/')
    def health_check():
        return {'status': 'healthy', 'message': 'School Payment System API'}, 200
    
    return app