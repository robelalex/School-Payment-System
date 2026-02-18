// ============== PROMOTION FUNCTIONS ==============

// Load promotion dashboard (admin only)
async function loadPromotionDashboard() {
    try {
        // Get all classes
        const classesResponse = await axios.get(`${API_BASE}/classes/`, getAuthHeaders());
        const classes = classesResponse.data;
        
        let html = `
            <h2 class="fw-bold mb-4">📈 Promotion Management</h2>
            
            <div class="row mb-4">
                <div class="col-md-12">
                    <div class="alert alert-info">
                        <i class="fas fa-info-circle me-2"></i>
                        End of Year Promotion: Students who pass all subjects will be promoted to the next grade.
                        Grade 8 students will graduate.
                    </div>
                </div>
            </div>
            
            <div class="row">
                ${classes.map(c => `
                    <div class="col-md-4 mb-4">
                        <div class="card">
                            <div class="card-body">
                                <h5 class="card-title">${c.name}</h5>
                                <p class="card-text">
                                    <strong>Students:</strong> ${c.student_count}<br>
                                    <strong>Teacher:</strong> ${c.teacher_name || 'Not assigned'}<br>
                                    <strong>Collection Rate:</strong> ${c.collection_rate.toFixed(1)}%
                                </p>
                                <button class="btn btn-primary btn-sm" onclick="viewClassPerformance(${c.id})">
                                    View Performance
                                </button>
                                <button class="btn btn-success btn-sm" onclick="promoteClass(${c.id})">
                                    Promote Class
                                </button>
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
            
            <div id="performanceDetails"></div>
        `;
        
        document.getElementById('content').innerHTML = html;
        
    } catch (error) {
        console.error('Error loading promotion dashboard:', error);
        alert('Error loading promotion dashboard');
    }
}

// View class performance
async function viewClassPerformance(classId) {
    try {
        const response = await axios.get(`${API_BASE}/admin/class-performance/${classId}`, getAuthHeaders());
        const data = response.data;
        
        let html = `
            <div class="card mt-4">
                <div class="card-header bg-primary text-white">
                    <h5 class="mb-0">${data.class_name} - Performance Summary</h5>
                </div>
                <div class="card-body">
                    <div class="row mb-3">
                        <div class="col-md-4">
                            <div class="card bg-info text-white">
                                <div class="card-body">
                                    <h6>Class Average</h6>
                                    <h3>${data.class_average}%</h3>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-4">
                            <div class="card bg-success text-white">
                                <div class="card-body">
                                    <h6>Total Students</h6>
                                    <h3>${data.total_students}</h3>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <table class="table table-hover">
                        <thead>
                            <tr>
                                <th>Student</th>
                                <th>Average</th>
                                <th>Status</th>
                                <th>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${data.performance.map(p => `
                                <tr>
                                    <td>${p.student_name}</td>
                                    <td class="fw-bold">${p.average}%</td>
                                    <td>
                                        ${p.status === 'pass' ? 
                                            '<span class="badge bg-success">Pass</span>' : 
                                            p.status === 'fail' ?
                                            '<span class="badge bg-danger">Fail</span>' :
                                            '<span class="badge bg-warning">No Marks</span>'}
                                    </td>
                                    <td>
                                        <button class="btn btn-sm btn-info" onclick="viewReportCard(${p.student_id})">
                                            Report Card
                                        </button>
                                        ${p.status === 'pass' ? 
                                            `<button class="btn btn-sm btn-success" onclick="promoteStudent(${p.student_id})">
                                                Promote
                                            </button>` : ''}
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        
        document.getElementById('performanceDetails').innerHTML = html;
        
    } catch (error) {
        console.error('Error loading class performance:', error);
        alert('Error loading class performance');
    }
}

// Promote entire class
async function promoteClass(classId) {
    if (!confirm('Are you sure you want to promote all passing students in this class?')) {
        return;
    }
    
    try {
        const response = await axios.post(`${API_BASE}/admin/promote/class/${classId}`, {}, getAuthHeaders());
        const data = response.data;
        
        alert(`✅ Promotion completed!\nPromoted: ${data.total_promoted}\nRetained: ${data.total_retained}`);
        
        // Show details
        let details = 'Promoted Students:\n';
        data.promoted.forEach(p => details += `- ${p}\n`);
        if (data.retained.length > 0) {
            details += '\nRetained Students:\n';
            data.retained.forEach(r => details += `- ${r.student}: ${r.reason}\n`);
        }
        
        console.log(details);
        
    } catch (error) {
        console.error('Error promoting class:', error);
        alert('Error promoting class: ' + error.message);
    }
}

// Promote single student
async function promoteStudent(studentId) {
    if (!confirm('Promote this student to the next grade?')) {
        return;
    }
    
    try {
        const response = await axios.post(`${API_BASE}/admin/promote/student/${studentId}`, {}, getAuthHeaders());
        alert(response.data.message);
        
        // Refresh the view
        const classId = new URLSearchParams(window.location.search).get('class_id');
        if (classId) {
            viewClassPerformance(classId);
        }
        
    } catch (error) {
        console.error('Error promoting student:', error);
        alert('Error promoting student: ' + error.message);
    }
}