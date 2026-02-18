// ============== MAIN CONFIGURATION ==============

// API Configuration
const API_BASE = 'http://localhost:5000/api';

// Grade levels for elementary (1-8)
const GRADES = ['Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8'];

// Chart instances (global)
let classDistributionChart = null;
let paymentStatusChart = null;

// ============== AUTHENTICATION FUNCTIONS ==============

// Get auth headers for API calls
function getAuthHeaders() {
    const token = localStorage.getItem('access_token');
    return {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    };
}

// Get current user
function getCurrentUser() {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
}

// Check if user has required role
function hasRole(requiredRole) {
    const user = getCurrentUser();
    if (!user) return false;
    
    if (requiredRole === 'admin' && user.role === 'admin') return true;
    if (requiredRole === 'teacher' && (user.role === 'teacher' || user.role === 'admin')) return true;
    if (requiredRole === 'parent' && (user.role === 'parent' || user.role === 'admin')) return true;
    
    return false;
}

// Logout function
function logout() {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    window.location.href = 'login.html';
}

// ============== SIDEBAR UPDATE ==============
function updateSidebar() {
    const user = getCurrentUser();
    const nav = document.querySelector('.sidebar nav');
    if (!nav) return;
    
    if (user.role === 'admin') {
    nav.innerHTML = `
        <a href="#" onclick="showSection('dashboard')" id="nav-dashboard" class="active">
            <i class="fas fa-chart-pie me-3"></i> Dashboard
        </a>
        <a href="#" onclick="showSection('classes')" id="nav-classes">
            <i class="fas fa-users-class me-3"></i> Classes
        </a>
        <a href="#" onclick="showSection('students')" id="nav-students">
            <i class="fas fa-user-graduate me-3"></i> All Students
        </a>
        <a href="#" onclick="loadTeacherManagement()" id="nav-teachers">
            <i class="fas fa-chalkboard-teacher me-3"></i> Teachers
        </a>
        <a href="#" onclick="loadSubjectAssignments()" id="nav-subject-assignments">
            <i class="fas fa-book-open me-3"></i> Subject Assignments
        </a>
        <a href="#" onclick="showSection('payments')" id="nav-payments">
            <i class="fas fa-coins me-3"></i> Payment Status
        </a>
        <a href="#" onclick="showSection('reports')" id="nav-reports">
            <i class="fas fa-chart-line me-3"></i> Analytics
        </a>
        <a href="#" onclick="loadPromotionDashboard()" id="nav-promotion">
            <i class="fas fa-arrow-up me-3"></i> Promotion
        </a>
        <hr class="mx-3 my-3 opacity-25">
        <a href="#" onclick="logout()" style="color: #ff6b6b;">
            <i class="fas fa-sign-out-alt me-3"></i> Logout
        </a>
    `;
} else if (user.role === 'teacher') {
    nav.innerHTML = `
        <a href="#" onclick="showSection('dashboard')" id="nav-dashboard" class="active">
            <i class="fas fa-chart-pie me-3"></i> My Class Dashboard
        </a>
        <a href="#" onclick="showSection('students')" id="nav-students">
            <i class="fas fa-user-graduate me-3"></i> My Students
        </a>
        <a href="#" onclick="loadAttendance(${user.class_id})" id="nav-attendance">
            <i class="fas fa-calendar-check me-3"></i> Attendance
        </a>
        <a href="#" onclick="loadTeacherMarks()" id="nav-marks">
            <i class="fas fa-pen me-3"></i> Enter Marks
        </a>
        <hr class="mx-3 my-3 opacity-25">
        <a href="#" onclick="logout()" style="color: #ff6b6b;">
            <i class="fas fa-sign-out-alt me-3"></i> Logout
        </a>
    `;
}else if (user.role === 'parent') {
        // For parent, we don't update sidebar here because they use parent-dashboard.html
        // This function won't be called for parents
    }
}

// ============== INITIALIZATION ==============

// Check authentication on page load
document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in
    const token = localStorage.getItem('access_token');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }
    
    // Get current user
    const user = getCurrentUser();
    
    // If parent, redirect to parent dashboard
    if (user.role === 'parent') {
        window.location.href = 'parent-dashboard.html';
        return;
    }
    
    // For admin and teacher, update sidebar and show dashboard
    updateSidebar();
    
    // Display user info in sidebar
    const userInfoEl = document.getElementById('userInfo');
    if (userInfoEl) {
        userInfoEl.innerHTML = `${user.full_name || user.username}<br><span class="badge bg-light text-dark">${user.role || 'user'}</span>`;
    }
    
    // Show dashboard by default
    showSection('dashboard');
});

// Navigation function
function showSection(section) {
    const token = localStorage.getItem('access_token');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }
    
    
    // Update active nav
    document.querySelectorAll('.sidebar a').forEach(a => a.classList.remove('active'));
    const navElement = document.getElementById(`nav-${section}`);
    if (navElement) navElement.classList.add('active');
    
    // Get current user
    const user = getCurrentUser();
    
    // Load section based on role
    if (section === 'dashboard') {
        if (user.role === 'admin') loadDashboard();
        else if (user.role === 'teacher') loadTeacherDashboard();
    }
    else if (section === 'classes') {
        if (hasRole('admin')) loadClasses();
        else alert('You do not have permission to view classes');
    }
    else if (section === 'students') {
        if (user.role === 'admin') loadAllStudents();
        else if (user.role === 'teacher') loadTeacherStudents();
        else alert('You do not have permission to view students');
    }
    else if (section === 'payments') {
        if (hasRole('admin')) loadPaymentStatus();
        else alert('You do not have permission to view payments');
    }
    else if (section === 'reports') {
        if (hasRole('admin')) loadAnalytics();
        else alert('You do not have permission to view reports');
    }
    else if (section === 'settings') {
        loadSettings();
    }
    else if (section === 'teachers') {
    if (hasRole('admin')) loadTeacherManagement();
    else alert('You do not have permission to manage teachers');
}
else if (section === 'subject-assignments') {
    if (hasRole('admin')) loadSubjectAssignments();
    else alert('Access denied');
}
else if (section === 'marks') {
    if (user.role === 'teacher') loadTeacherMarks();
    else alert('Access denied');
}
}

// ============== ADMIN DASHBOARD ==============
async function loadDashboard() {
    try {
        const students = await axios.get(`${API_BASE}/students/`, getAuthHeaders());
        const payments = await axios.get(`${API_BASE}/payments/`, getAuthHeaders());
        
        // Group students by grade
        const classStats = {};
        GRADES.forEach(g => classStats[g] = { total: 0, paid: 0, pending: 0 });
        
        students.data.forEach(s => {
            const grade = s.grade || 'Grade 1';
            if (classStats[grade]) {
                classStats[grade].total++;
                if (s.current_balance < 5000) classStats[grade].paid++;
                else classStats[grade].pending++;
            }
        });
        
        document.getElementById('content').innerHTML = getDashboardHTML(students, payments, classStats);
        
        // Initialize charts after DOM is updated
        setTimeout(() => {
            createClassChart(classStats);
            createPaymentChart(classStats);
        }, 100);
        
    } catch (error) {
        alert('Error loading dashboard: ' + error.message);
    }
}

function getDashboardHTML(students, payments, classStats) {
    const totalCollected = payments.data.reduce((sum, p) => sum + p.amount, 0).toFixed(0);
    const pendingFees = students.data.reduce((sum, s) => sum + (s.current_balance || 0), 0).toFixed(0);
    const paymentRate = ((students.data.filter(s => s.current_balance < 1000).length / students.data.length) * 100 || 0).toFixed(1);
    
    const today = new Date().toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    });
    
    return `
        <div class="d-flex justify-content-between align-items-center mb-4">
            <h2 class="fw-bold">📊 School Dashboard</h2>
            <div class="text-muted">${today}</div>
        </div>
        
        <!-- Stats Cards -->
        <div class="row mb-5">
            <div class="col-md-3 mb-3">
                <div class="card bg-primary text-white stat-card">
                    <h5>Total Students</h5>
                    <h2 class="display-6 fw-bold">${students.data.length}</h2>
                    <span>Across 8 Grades</span>
                    <i class="fas fa-users"></i>
                </div>
            </div>
            <div class="col-md-3 mb-3">
                <div class="card bg-success text-white stat-card">
                    <h5>Total Collected</h5>
                    <h2 class="display-6 fw-bold">${totalCollected} ETB</h2>
                    <span>This academic year</span>
                    <i class="fas fa-money-bill-wave"></i>
                </div>
            </div>
            <div class="col-md-3 mb-3">
                <div class="card bg-warning text-white stat-card">
                    <h5>Pending Fees</h5>
                    <h2 class="display-6 fw-bold">${pendingFees} ETB</h2>
                    <span>Outstanding balance</span>
                    <i class="fas fa-clock"></i>
                </div>
            </div>
            <div class="col-md-3 mb-3">
                <div class="card bg-info text-white stat-card">
                    <h5>Payment Rate</h5>
                    <h2 class="display-6 fw-bold">${paymentRate}%</h2>
                    <span>Students fully paid</span>
                    <i class="fas fa-percent"></i>
                </div>
            </div>
        </div>
        
        <!-- Charts Row -->
        <div class="row mb-4">
            <div class="col-md-6">
                <div class="card p-3">
                    <div class="card-header bg-transparent border-0">
                        <h5 class="fw-bold">📊 Class Distribution</h5>
                        <p class="text-muted small">Number of students per grade</p>
                    </div>
                    <div class="card-body">
                        <div class="chart-container">
                            <canvas id="classChart"></canvas>
                        </div>
                    </div>
                </div>
            </div>
            <div class="col-md-6">
                <div class="card p-3">
                    <div class="card-header bg-transparent border-0">
                        <h5 class="fw-bold">💰 Payment Status by Class</h5>
                        <p class="text-muted small">Paid vs Pending fees per grade</p>
                    </div>
                    <div class="card-body">
                        <div class="chart-container">
                            <canvas id="paymentChart"></canvas>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Grade Summary Table -->
        <div class="card mt-3">
            <div class="card-header bg-transparent d-flex justify-content-between align-items-center">
                <h5 class="fw-bold mb-0">📋 Class Performance Summary</h5>
                <span class="badge bg-primary">Elementary School • Grades 1-8</span>
            </div>
            <div class="card-body">
                <div class="table-responsive">
                    <table class="table table-hover align-middle">
                        <thead class="bg-light">
                            <tr>
                                <th>Class</th>
                                <th>Total Students</th>
                                <th>Fully Paid</th>
                                <th>Pending</th>
                                <th>Collection Rate</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${GRADES.map(grade => {
                                const stats = classStats[grade];
                                const rate = stats.total ? ((stats.paid / stats.total) * 100).toFixed(1) : 0;
                                return `
                                    <tr>
                                        <td>
                                            <span class="grade-badge grade-${grade.split(' ')[1]}">
                                                ${grade}
                                            </span>
                                        </td>
                                        <td class="fw-bold">${stats.total || 0}</td>
                                        <td class="text-success">${stats.paid || 0}</td>
                                        <td class="text-warning">${stats.pending || 0}</td>
                                        <td>
                                            <div class="progress" style="height: 8px; width: 120px;">
                                                <div class="progress-bar bg-success" style="width: ${rate}%"></div>
                                            </div>
                                            <small class="ms-2">${rate}%</small>
                                        </td>
                                        <td>
                                            <button class="btn btn-sm btn-outline-primary" onclick="viewClass('${grade}')">
                                                View Class
                                            </button>
                                        </td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}

// ============== TEACHER DASHBOARD ==============
async function loadTeacherDashboard() {
    try {
        const user = getCurrentUser();
        console.log("Teacher user:", user);
        
        // Get teacher's class info
        let classData = null;
        let students = [];
        let subjectAssignments = [];
        
        // If teacher has a homeroom class
        if (user.class_id) {
            const classResponse = await axios.get(`${API_BASE}/classes/${user.class_id}`, getAuthHeaders());
            classData = classResponse.data;
            
            const studentsResponse = await axios.get(`${API_BASE}/classes/${user.class_id}/students`, getAuthHeaders());
            students = studentsResponse.data;
        }
        
        // Get teacher's subject assignments (subjects they teach)
        try {
            const assignmentsResponse = await axios.get(`${API_BASE}/subject-assignments/?teacher_id=${user.id}`, getAuthHeaders());
            subjectAssignments = assignmentsResponse.data;
            console.log("Subject assignments:", subjectAssignments);
        } catch (e) {
            console.log("No subject assignments yet");
        }
        
        let html = `
            <div class="d-flex justify-content-between align-items-center mb-4">
                <h2 class="fw-bold">👨‍🏫 Teacher Dashboard</h2>
                <span class="badge bg-primary">${user.full_name}</span>
            </div>
            
            <!-- Quick Stats Row -->
            <div class="row mb-4">
                <div class="col-md-3">
                    <div class="card bg-primary text-white">
                        <div class="card-body">
                            <h6>Homeroom Class</h6>
                            <h3>${classData ? classData.name : 'Not Assigned'}</h3>
                        </div>
                    </div>
                </div>
                <div class="col-md-3">
                    <div class="card bg-success text-white">
                        <div class="card-body">
                            <h6>My Students</h6>
                            <h3>${students.length}</h3>
                        </div>
                    </div>
                </div>
                <div class="col-md-3">
                    <div class="card bg-info text-white">
                        <div class="card-body">
                            <h6>Subjects I Teach</h6>
                            <h3>${subjectAssignments.length}</h3>
                        </div>
                    </div>
                </div>
                <div class="col-md-3">
                    <div class="card bg-warning text-white">
                        <div class="card-body">
                            <h6>Today's Date</h6>
                            <h5>${new Date().toLocaleDateString()}</h5>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // Homeroom Class Section
        if (classData) {
            html += `
                <div class="card mb-4">
                    <div class="card-header bg-primary text-white d-flex justify-content-between align-items-center">
                        <h5 class="mb-0"><i class="fas fa-users me-2"></i>My Homeroom Class: ${classData.name}</h5>
                        <div>
                            <button class="btn btn-sm btn-light me-2" onclick="loadAttendance(${user.class_id})">
                                <i class="fas fa-calendar-check"></i> Attendance
                            </button>
                            <button class="btn btn-sm btn-light" onclick="loadClassStudents()">
                                <i class="fas fa-eye"></i> View All
                            </button>
                        </div>
                    </div>
                    <div class="card-body">
                        <div class="table-responsive">
                            <table class="table table-hover">
                                <thead>
                                    <tr>
                                        <th>Student</th>
                                        <th>Parent</th>
                                        <th>Balance</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${students.slice(0, 5).map(s => `
                                        <tr>
                                            <td class="fw-bold">${s.full_name}</td>
                                            <td>${s.parent_name || 'N/A'}</td>
                                            <td>${s.current_balance} ETB</td>
                                            <td>
                                                ${s.current_balance < 1000 ? 
                                                    '<span class="badge bg-success">Paid</span>' : 
                                                    '<span class="badge bg-warning">Pending</span>'}
                                            </td>
                                            <td>
                                                <button class="btn btn-sm btn-info" onclick="viewStudent(${s.id})">
                                                    <i class="fas fa-eye"></i>
                                                </button>
                                            </td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                            ${students.length > 5 ? 
                                `<div class="text-center mt-2">
                                    <a href="#" onclick="loadClassStudents()">View all ${students.length} students →</a>
                                </div>` : ''}
                        </div>
                    </div>
                </div>
            `;
        }
        
        // Subjects I Teach Section
        if (subjectAssignments.length > 0) {
            html += `
                <div class="card">
                    <div class="card-header bg-success text-white">
                        <h5 class="mb-0"><i class="fas fa-book-open me-2"></i>Subjects I Teach</h5>
                    </div>
                    <div class="card-body">
                        <div class="row">
            `;
            
            subjectAssignments.forEach(assignment => {
                html += `
                    <div class="col-md-4 mb-3">
                        <div class="card h-100">
                            <div class="card-body">
                                <h5 class="card-title">${assignment.subject_name}</h5>
                                <h6 class="card-subtitle mb-2 text-muted">${assignment.class_name}</h6>
                                <p class="small mb-2">
                                    <span class="badge bg-info">Daily: ${assignment.daily_activity_weight}%</span>
                                    <span class="badge bg-info">Test: ${assignment.test_weight}%</span>
                                    <span class="badge bg-info">Mid: ${assignment.mid_exam_weight}%</span>
                                    <span class="badge bg-info">Final: ${assignment.final_exam_weight}%</span>
                                </p>
                                <button class="btn btn-sm btn-primary w-100" onclick="loadSubjectMarksForAssignment(${assignment.id})">
                                    <i class="fas fa-pen me-1"></i> Enter Marks
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            });
            
            html += `
                        </div>
                    </div>
                </div>
            `;
        } else {
            html += `
                <div class="alert alert-info">
                    <i class="fas fa-info-circle me-2"></i>
                    You haven't been assigned to teach any subjects yet. Please contact the administrator.
                </div>
            `;
        }
        
        document.getElementById('content').innerHTML = html;
        
    } catch (error) {
        console.error('Error loading teacher dashboard:', error);
        document.getElementById('content').innerHTML = `
            <div class="alert alert-danger">
                Error loading dashboard: ${error.message}
            </div>
        `;
    }
}

// Helper function to load marks for a specific assignment
async function loadSubjectMarksForAssignment(assignmentId) {
    // Set the subject select and load marks
    await loadTeacherMarks();
    
    // Wait for dropdown to populate then select our assignment
    setTimeout(() => {
        const select = document.getElementById('subjectSelect');
        if (select) {
            select.value = assignmentId;
            loadSubjectMarks();
        }
    }, 500);
}
// ============== TEACHER STUDENTS VIEW ==============
async function loadTeacherStudents() {
    loadTeacherDashboard();
}

// ============== TEACHER MANAGEMENT ==============
async function loadTeacherManagement() {
    try {
        const user = getCurrentUser();
        if (user.role !== 'admin') {
            alert('Access denied');
            return;
        }
        
        // Get all teachers
        const usersResponse = await axios.get(`${API_BASE}/admin/users?role=teacher`, getAuthHeaders());
        const teachers = usersResponse.data;
        
        // Get all classes
        const classesResponse = await axios.get(`${API_BASE}/classes/`, getAuthHeaders());
        const classes = classesResponse.data;
        
        // Separate available classes (no teacher assigned)
        const availableClasses = classes.filter(c => !c.teacher_id);
        
        let html = `
            <h2 class="fw-bold mb-4">👨‍🏫 Teacher Management</h2>
            
            <div class="row">
                <!-- Create Teacher Form -->
                <div class="col-md-5">
                    <div class="card mb-4">
                        <div class="card-header bg-primary text-white">
                            <h5 class="mb-0">Register New Teacher</h5>
                        </div>
                        <div class="card-body">
                            <form onsubmit="createTeacher(event)">
                                <div class="mb-3">
                                    <label class="form-label">Full Name</label>
                                    <input type="text" id="teacherFullName" class="form-control" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Username</label>
                                    <input type="text" id="teacherUsername" class="form-control" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Email</label>
                                    <input type="email" id="teacherEmail" class="form-control" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Phone</label>
                                    <input type="tel" id="teacherPhone" class="form-control">
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Password</label>
                                    <input type="text" id="teacherPassword" class="form-control" value="teacher123" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Assign to Class</label>
                                    <select id="teacherClass" class="form-select" required>
                                        <option value="">Select a class...</option>
                                        ${availableClasses.map(c => `
                                            <option value="${c.id}">${c.name}</option>
                                        `).join('')}
                                    </select>
                                </div>
                                <button type="submit" class="btn btn-primary w-100">Create Teacher</button>
                            </form>
                        </div>
                    </div>
                </div>
                
                <!-- Teachers List -->
                <div class="col-md-7">
                    <div class="card">
                        <div class="card-header bg-success text-white">
                            <h5 class="mb-0">Current Teachers (${teachers.length})</h5>
                        </div>
                        <div class="card-body">
                            ${teachers.length === 0 ? `
                                <div class="alert alert-info">No teachers registered yet.</div>
                            ` : `
                                <table class="table">
                                    <thead>
                                        <tr>
                                            <th>Name</th>
                                            <th>Username</th>
                                            <th>Class</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${teachers.map(t => {
                                            const teacherClass = classes.find(c => c.id === t.class_id);
                                            return `
                                                <tr>
                                                    <td>${t.full_name}</td>
                                                    <td><code>${t.username}</code></td>
                                                    <td>${teacherClass ? teacherClass.name : 'Not assigned'}</td>
                                                    <td>
                                                        <button class="btn btn-sm btn-warning" onclick="resetTeacherPassword(${t.id})">
                                                            Reset Password
                                                        </button>
                                                    </td>
                                                </tr>
                                            `;
                                        }).join('')}
                                    </tbody>
                                </table>
                            `}
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.getElementById('content').innerHTML = html;
        
    } catch (error) {
        console.error('Error loading teacher management:', error);
        document.getElementById('content').innerHTML = `
            <div class="alert alert-danger">Error loading teacher management: ${error.message}</div>
        `;
    }
}

// ============== CREATE TEACHER ==============
async function createTeacher(event) {
    event.preventDefault();
    
    const teacherData = {
        full_name: document.getElementById('teacherFullName').value,
        username: document.getElementById('teacherUsername').value,
        email: document.getElementById('teacherEmail').value,
        phone: document.getElementById('teacherPhone').value,
        password: document.getElementById('teacherPassword').value,
        class_id: parseInt(document.getElementById('teacherClass').value)
    };
    
    try {
        const response = await axios.post(`${API_BASE}/admin/create-teacher`, teacherData, getAuthHeaders());
        alert('✅ ' + response.data.message);
        loadTeacherManagement(); // Reload the page
    } catch (error) {
        alert('❌ Error: ' + (error.response?.data?.error || error.message));
    }
}

// ============== RESET TEACHER PASSWORD ==============
async function resetTeacherPassword(teacherId) {
    const newPassword = prompt('Enter new password:', 'teacher123');
    if (!newPassword) return;
    
    try {
        await axios.post(`${API_BASE}/admin/reset-password`, {
            user_id: teacherId,
            new_password: newPassword
        }, getAuthHeaders());
        alert('✅ Password reset successfully!');
    } catch (error) {
        alert('❌ Error: ' + error.message);
    }
}

// Make functions globally available
window.loadTeacherManagement = loadTeacherManagement;
window.createTeacher = createTeacher;
window.resetTeacherPassword = resetTeacherPassword;

// ============== SETTINGS ==============
function loadSettings() {
    document.getElementById('content').innerHTML = `
        <h2 class="fw-bold mb-4">⚙️ Settings</h2>
        <div class="card">
            <div class="card-body">
                <p class="text-muted">Settings coming soon...</p>
            </div>
        </div>
    `;
}

// ============== VIEW STUDENT DETAILS ==============
function viewStudent(studentId) {
    alert(`Viewing student ${studentId} - Details coming soon`);
}