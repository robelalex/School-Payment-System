// ============== TEACHER MANAGEMENT ==============

// Load teacher management page
async function loadTeacherManagement() {
    try {
        // Check if user is admin
        const user = getCurrentUser();
        if (user.role !== 'admin') {
            window.location.href = 'index.html';
            return;
        }
        
        // Get all teachers
        const usersResponse = await axios.get(`${API_BASE}/users?role=teacher`, getAuthHeaders());
        const teachers = usersResponse.data.filter(u => u.role === 'teacher');
        
        // Get all classes
        const classesResponse = await axios.get(`${API_BASE}/classes/`, getAuthHeaders());
        const allClasses = classesResponse.data;
        
        // Separate assigned and available classes
        const assignedClasses = allClasses.filter(c => c.teacher_id);
        const availableClasses = allClasses.filter(c => !c.teacher_id);
        
        let html = `
            <h2 class="fw-bold mb-4">👨‍🏫 Teacher Management</h2>
            
            <div class="row">
                <!-- Create New Teacher Form -->
                <div class="col-md-5">
                    <div class="card teacher-card mb-4">
                        <div class="card-header bg-primary text-white">
                            <h5 class="mb-0"><i class="fas fa-user-plus me-2"></i>Register New Teacher</h5>
                        </div>
                        <div class="card-body">
                            <form onsubmit="createTeacher(event)">
                                <div class="mb-3">
                                    <label class="form-label fw-bold">Full Name</label>
                                    <input type="text" id="teacherFullName" class="form-control" placeholder="e.g., Mr. Kebede" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label fw-bold">Username</label>
                                    <input type="text" id="teacherUsername" class="form-control" placeholder="e.g., kebede" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label fw-bold">Email</label>
                                    <input type="email" id="teacherEmail" class="form-control" placeholder="teacher@school.com" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label fw-bold">Phone</label>
                                    <input type="tel" id="teacherPhone" class="form-control" placeholder="+251911223344">
                                </div>
                                <div class="mb-3">
                                    <label class="form-label fw-bold">Password</label>
                                    <input type="text" id="teacherPassword" class="form-control" value="teacher123" required>
                                    <small class="text-muted">Default password: teacher123</small>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label fw-bold">Assign to Class</label>
                                    <select id="teacherClass" class="form-select" required>
                                        <option value="">Select a class...</option>
                                        ${availableClasses.map(c => `
                                            <option value="${c.id}">${c.name} (Available)</option>
                                        `).join('')}
                                    </select>
                                </div>
                                <button type="submit" class="btn btn-primary w-100">
                                    <i class="fas fa-save me-2"></i>Create Teacher
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
                
                <!-- Current Teachers List -->
                <div class="col-md-7">
                    <div class="card teacher-card">
                        <div class="card-header bg-success text-white">
                            <h5 class="mb-0"><i class="fas fa-chalkboard-teacher me-2"></i>Current Teachers (${teachers.length})</h5>
                        </div>
                        <div class="card-body">
                            ${teachers.length === 0 ? `
                                <div class="alert alert-info">
                                    No teachers registered yet. Use the form to create your first teacher.
                                </div>
                            ` : `
                                <div class="table-responsive">
                                    <table class="table table-hover">
                                        <thead>
                                            <tr>
                                                <th>Name</th>
                                                <th>Username</th>
                                                <th>Class</th>
                                                <th>Status</th>
                                                <th>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            ${teachers.map(t => {
                                                const teacherClass = allClasses.find(c => c.id === t.class_id);
                                                return `
                                                    <tr>
                                                        <td class="fw-bold">${t.full_name}</td>
                                                        <td><code>${t.username}</code></td>
                                                        <td>
                                                            ${teacherClass ? 
                                                                `<span class="badge bg-primary">${teacherClass.name}</span>` : 
                                                                '<span class="badge bg-secondary">Not Assigned</span>'}
                                                        </td>
                                                        <td>
                                                            <span class="badge bg-success">Active</span>
                                                        </td>
                                                        <td>
                                                            <button class="btn btn-sm btn-warning" onclick="resetTeacherPassword(${t.id})">
                                                                <i class="fas fa-key"></i> Reset Password
                                                            </button>
                                                        </td>
                                                    </tr>
                                                `;
                                            }).join('')}
                                        </tbody>
                                    </table>
                                </div>
                            `}
                        </div>
                    </div>
                    
                    <!-- Assigned Classes Summary -->
                    ${assignedClasses.length > 0 ? `
                        <div class="card teacher-card mt-4">
                            <div class="card-header bg-info text-white">
                                <h5 class="mb-0"><i class="fas fa-check-circle me-2"></i>Class Assignments</h5>
                            </div>
                            <div class="card-body">
                                <div class="row">
                                    ${assignedClasses.map(c => {
                                        const teacher = teachers.find(t => t.id === c.teacher_id);
                                        return `
                                            <div class="col-md-6 mb-2">
                                                <div class="d-flex align-items-center">
                                                    <i class="fas fa-users-class me-2 text-primary"></i>
                                                    <strong>${c.name}:</strong>
                                                    <span class="ms-2">${teacher ? teacher.full_name : 'Unknown'}</span>
                                                </div>
                                            </div>
                                        `;
                                    }).join('')}
                                </div>
                            </div>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
        
        document.getElementById('content').innerHTML = html;
        
    } catch (error) {
        console.error('Error loading teacher management:', error);
        document.getElementById('content').innerHTML = `
            <div class="alert alert-danger">
                Error loading teacher management: ${error.message}
            </div>
        `;
    }
}

// Create new teacher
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
        
        // Clear form
        document.getElementById('teacherFullName').value = '';
        document.getElementById('teacherUsername').value = '';
        document.getElementById('teacherEmail').value = '';
        document.getElementById('teacherPhone').value = '';
        document.getElementById('teacherPassword').value = 'teacher123';
        document.getElementById('teacherClass').value = '';
        
        // Reload the page
        loadTeacherManagement();
        
    } catch (error) {
        alert('❌ Error: ' + (error.response?.data?.error || error.message));
    }
}

// Reset teacher password
async function resetTeacherPassword(teacherId) {
    const newPassword = prompt('Enter new password for teacher:', 'teacher123');
    if (!newPassword) return;
    
    try {
        await axios.post(`${API_BASE}/admin/reset-password`, {
            user_id: teacherId,
            new_password: newPassword
        }, getAuthHeaders());
        
        alert('✅ Password reset successfully!');
    } catch (error) {
        alert('❌ Error resetting password: ' + error.message);
    }
}

// Make functions globally available
window.loadTeacherManagement = loadTeacherManagement;
window.createTeacher = createTeacher;
window.resetTeacherPassword = resetTeacherPassword;