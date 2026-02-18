// ============== SUBJECT ASSIGNMENT MANAGEMENT ==============

async function loadSubjectAssignments() {
    try {
        const user = getCurrentUser();
        if (user.role !== 'admin') {
            alert('Access denied');
            return;
        }
        
        // Fetch all necessary data
        const [teachersRes, subjectsRes, classesRes, assignmentsRes] = await Promise.all([
            axios.get(`${API_BASE}/admin/users?role=teacher`, getAuthHeaders()),
            axios.get(`${API_BASE}/subjects/`, getAuthHeaders()),
            axios.get(`${API_BASE}/classes/`, getAuthHeaders()),
            axios.get(`${API_BASE}/subject-assignments/`, getAuthHeaders())
        ]);
        
        const teachers = teachersRes.data;
        const subjects = subjectsRes.data;
        const classes = classesRes.data;
        const assignments = assignmentsRes.data;
        
        // Group subjects by grade for easier selection
        const subjectsByGrade = {};
        subjects.forEach(s => {
            if (!subjectsByGrade[s.grade]) {
                subjectsByGrade[s.grade] = [];
            }
            subjectsByGrade[s.grade].push(s);
        });
        
        let html = `
            <h2 class="fw-bold mb-4">📚 Subject Teacher Assignments</h2>
            
            <div class="row">
                <!-- Create New Assignment -->
                <div class="col-md-5">
                    <div class="card mb-4">
                        <div class="card-header bg-primary text-white">
                            <h5 class="mb-0">Assign Teacher to Subject</h5>
                        </div>
                        <div class="card-body">
                            <form onsubmit="createSubjectAssignment(event)">
                                <div class="mb-3">
                                    <label class="form-label">Select Class</label>
                                    <select id="assignmentClass" class="form-select" required onchange="updateSubjectsForClass()">
                                        <option value="">Choose a class...</option>
                                        ${classes.map(c => `
                                            <option value="${c.id}" data-grade="${c.grade}">${c.name}</option>
                                        `).join('')}
                                    </select>
                                </div>
                                
                                <div class="mb-3">
                                    <label class="form-label">Select Subject</label>
                                    <select id="assignmentSubject" class="form-select" required>
                                        <option value="">First select a class...</option>
                                    </select>
                                </div>
                                
                                <div class="mb-3">
                                    <label class="form-label">Select Teacher</label>
                                    <select id="assignmentTeacher" class="form-select" required>
                                        <option value="">Choose a teacher...</option>
                                        ${teachers.map(t => `
                                            <option value="${t.id}">${t.full_name}</option>
                                        `).join('')}
                                    </select>
                                </div>
                                
                                <div class="card mt-3 mb-3">
                                    <div class="card-header bg-info text-white">
                                        <h6 class="mb-0">Weight Distribution (%)</h6>
                                    </div>
                                    <div class="card-body">
                                        <div class="row">
                                            <div class="col-6 mb-2">
                                                <label>Daily Activity</label>
                                                <input type="number" id="dailyWeight" class="form-control" value="10" min="0" max="100">
                                            </div>
                                            <div class="col-6 mb-2">
                                                <label>Tests</label>
                                                <input type="number" id="testWeight" class="form-control" value="20" min="0" max="100">
                                            </div>
                                            <div class="col-6 mb-2">
                                                <label>Mid Exam</label>
                                                <input type="number" id="midWeight" class="form-control" value="30" min="0" max="100">
                                            </div>
                                            <div class="col-6 mb-2">
                                                <label>Final Exam</label>
                                                <input type="number" id="finalWeight" class="form-control" value="40" min="0" max="100">
                                            </div>
                                        </div>
                                        <small class="text-muted">Total should be 100%</small>
                                    </div>
                                </div>
                                
                                <button type="submit" class="btn btn-primary w-100">Create Assignment</button>
                            </form>
                        </div>
                    </div>
                </div>
                
                <!-- Current Assignments List -->
                <div class="col-md-7">
                    <div class="card">
                        <div class="card-header bg-success text-white">
                            <h5 class="mb-0">Current Assignments</h5>
                        </div>
                        <div class="card-body">
                            ${assignments.length === 0 ? `
                                <div class="alert alert-info">No subject assignments yet.</div>
                            ` : `
                                <div class="table-responsive">
                                    <table class="table table-sm">
                                        <thead>
                                            <tr>
                                                <th>Class</th>
                                                <th>Subject</th>
                                                <th>Teacher</th>
                                                <th>Weights</th>
                                                <th>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            ${assignments.map(a => `
                                                <tr>
                                                    <td>${a.class_name}</td>
                                                    <td>${a.subject_name}</td>
                                                    <td>${a.teacher_name}</td>
                                                    <td>
                                                        <small>
                                                            D:${a.daily_activity_weight}% 
                                                            T:${a.test_weight}% 
                                                            M:${a.mid_exam_weight}% 
                                                            F:${a.final_exam_weight}%
                                                        </small>
                                                    </td>
                                                    <td>
                                                        <button class="btn btn-sm btn-danger" onclick="deleteAssignment(${a.id})">
                                                            <i class="fas fa-trash"></i>
                                                        </button>
                                                    </td>
                                                </tr>
                                            `).join('')}
                                        </tbody>
                                    </table>
                                </div>
                            `}
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.getElementById('content').innerHTML = html;
        
    } catch (error) {
        console.error('Error loading subject assignments:', error);
        document.getElementById('content').innerHTML = `
            <div class="alert alert-danger">Error: ${error.message}</div>
        `;
    }
}

// Update subjects dropdown based on selected class
function updateSubjectsForClass() {
    const classSelect = document.getElementById('assignmentClass');
    const subjectSelect = document.getElementById('assignmentSubject');
    const selectedOption = classSelect.options[classSelect.selectedIndex];
    const grade = selectedOption.getAttribute('data-grade');
    
    if (!grade) {
        subjectSelect.innerHTML = '<option value="">First select a class...</option>';
        return;
    }
    
    // Fetch subjects for this grade
    axios.get(`${API_BASE}/subjects/?grade=${grade}`, getAuthHeaders())
        .then(response => {
            const subjects = response.data;
            subjectSelect.innerHTML = '<option value="">Choose a subject...</option>';
            subjects.forEach(s => {
                subjectSelect.innerHTML += `<option value="${s.id}">${s.name}</option>`;
            });
        })
        .catch(error => {
            console.error('Error loading subjects:', error);
        });
}

// Create new subject assignment
async function createSubjectAssignment(event) {
    event.preventDefault();
    
    const classId = document.getElementById('assignmentClass').value;
    const subjectId = document.getElementById('assignmentSubject').value;
    const teacherId = document.getElementById('assignmentTeacher').value;
    
    const dailyWeight = parseFloat(document.getElementById('dailyWeight').value);
    const testWeight = parseFloat(document.getElementById('testWeight').value);
    const midWeight = parseFloat(document.getElementById('midWeight').value);
    const finalWeight = parseFloat(document.getElementById('finalWeight').value);
    
    // Validate total = 100
    const total = dailyWeight + testWeight + midWeight + finalWeight;
    if (total !== 100) {
        alert('Weights must total 100%');
        return;
    }
    
    const data = {
        class_id: parseInt(classId),
        subject_id: parseInt(subjectId),
        teacher_id: parseInt(teacherId),
        daily_activity_weight: dailyWeight,
        test_weight: testWeight,
        mid_exam_weight: midWeight,
        final_exam_weight: finalWeight
    };
    
    try {
        const response = await axios.post(`${API_BASE}/subject-assignments/`, data, getAuthHeaders());
        alert('✅ Assignment created successfully!');
        loadSubjectAssignments(); // Reload the page
    } catch (error) {
        alert('❌ Error: ' + (error.response?.data?.error || error.message));
    }
}

// Delete assignment
async function deleteAssignment(assignmentId) {
    if (!confirm('Are you sure you want to delete this assignment?')) return;
    
    try {
        await axios.delete(`${API_BASE}/subject-assignments/${assignmentId}`, getAuthHeaders());
        alert('✅ Assignment deleted');
        loadSubjectAssignments();
    } catch (error) {
        alert('❌ Error: ' + error.message);
    }
}

// Make functions globally available
window.loadSubjectAssignments = loadSubjectAssignments;
window.createSubjectAssignment = createSubjectAssignment;
window.updateSubjectsForClass = updateSubjectsForClass;
window.deleteAssignment = deleteAssignment;