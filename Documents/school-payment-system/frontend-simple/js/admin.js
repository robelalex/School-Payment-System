// ============== TEACHER MANAGEMENT ==============
async function loadTeacherManagement() {
    try {
        // Get all teachers
        const usersResponse = await axios.get(`${API_BASE}/admin/users?role=teacher`, getAuthHeaders());
        const teachers = usersResponse.data;
        
        // Get available classes (without teachers)
        const classesResponse = await axios.get(`${API_BASE}/classes/`, getAuthHeaders());
        const availableClasses = classesResponse.data.filter(c => !c.teacher_id);
        
        let html = `
            <h2 class="fw-bold mb-4">👨‍🏫 Teacher Management</h2>
            
            <div class="row mb-4">
                <div class="col-md-6">
                    <div class="card">
                        <div class="card-header bg-primary text-white">
                            <h5 class="mb-0">Create New Teacher</h5>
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
                                    <input type="password" id="teacherPassword" class="form-control" value="teacher123" required>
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
                                <button type="submit" class="btn btn-primary">Create Teacher</button>
                            </form>
                        </div>
                    </div>
                </div>
                
                <div class="col-md-6">
                    <div class="card">
                        <div class="card-header bg-success text-white">
                            <h5 class="mb-0">Current Teachers</h5>
                        </div>
                        <div class="card-body">
                            <table class="table table-sm">
                                <thead>
                                    <tr>
                                        <th>Name</th>
                                        <th>Class</th>
                                        <th>Username</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${teachers.map(t => `
                                        <tr>
                                            <td>${t.full_name}</td>
                                            <td>${t.class_name || 'Not assigned'}</td>
                                            <td><code>${t.username}</code></td>
                                            <td>
                                                <button class="btn btn-sm btn-warning" onclick="resetTeacherPassword(${t.id})">
                                                    Reset Password
                                                </button>
                                            </td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.getElementById('content').innerHTML = html;
        
    } catch (error) {
        console.error('Error loading teacher management:', error);
        alert('Error loading teacher management');
    }
}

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