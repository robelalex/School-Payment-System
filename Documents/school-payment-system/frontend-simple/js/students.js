// ============== ALL STUDENTS WITH DROPDOWN CLASS FILTER ==============
let currentGradeFilter = 'all';

async function loadAllStudents() {
    try {
        const response = await axios.get(`${API_BASE}/students/`, getAuthHeaders());
        const allStudents = response.data;
        
        // Get all unique grades and sort them
        const grades = [...new Set(allStudents.map(s => s.grade || 'Grade 1'))].sort();
        
        // Filter students based on current filter
        const filteredStudents = currentGradeFilter === 'all' 
            ? [] // Show empty when "All Grades" is selected (no students shown)
            : allStudents.filter(s => s.grade === currentGradeFilter);
        
        let html = `
            <div class="d-flex justify-content-between align-items-center mb-4">
                <h2 class="fw-bold">👥 Students</h2>
                <button class="btn btn-primary" onclick="showAddStudentForm()">
                    <i class="fas fa-plus me-2"></i>Register New Student
                </button>
            </div>
            
            <!-- Class Dropdown -->
            <div class="card mb-4">
                <div class="card-body">
                    <div class="row align-items-end">
                        <div class="col-md-4">
                            <label class="form-label fw-bold">Select Class</label>
                            <div class="d-flex gap-2">
                                <select id="classSelector" class="form-select" onchange="filterByGrade(this.value)">
                                    <option value="all">📚 All Grades (Hide Students)</option>
                                    ${grades.map(grade => `
                                        <option value="${grade}" ${currentGradeFilter === grade ? 'selected' : ''}>
                                            ${grade}
                                        </option>
                                    `).join('')}
                                </select>
                                ${currentGradeFilter !== 'all' ? `
                                    <button class="btn btn-outline-secondary" onclick="clearClassFilter()">
                                        <i class="fas fa-times"></i>
                                    </button>
                                ` : ''}
                            </div>
                            <small class="text-muted">Select a class to view students</small>
                        </div>
                        ${currentGradeFilter !== 'all' ? `
                            <div class="col-md-4">
                                <div class="alert alert-info py-2 mb-0">
                                    <i class="fas fa-users me-2"></i>
                                    <strong>${filteredStudents.length}</strong> students in ${currentGradeFilter}
                                </div>
                            </div>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
        
        if (currentGradeFilter === 'all') {
            // Show empty state when no class selected
            html += `
                <div class="card">
                    <div class="card-body text-center py-5">
                        <i class="fas fa-hand-pointer fa-4x text-muted mb-3"></i>
                        <h4 class="text-muted">Select a Class to View Students</h4>
                        <p class="text-muted">Choose a grade from the dropdown above to see students</p>
                    </div>
                </div>
            `;
        } else if (filteredStudents.length === 0) {
            html += `
                <div class="alert alert-info">
                    <i class="fas fa-info-circle me-2"></i>
                    No students found in ${currentGradeFilter}.
                    <button class="btn btn-sm btn-primary ms-3" onclick="showAddStudentForm('${currentGradeFilter}')">
                        Add Student to ${currentGradeFilter}
                    </button>
                </div>
            `;
        } else {
            html += `
                <div class="card">
                    <div class="card-header bg-transparent d-flex justify-content-between align-items-center">
                        <h5 class="fw-bold mb-0">
                            ${currentGradeFilter}
                            <span class="badge bg-primary ms-2">${filteredStudents.length} students</span>
                        </h5>
                        <button class="btn btn-sm btn-success" onclick="showAddStudentForm('${currentGradeFilter}')">
                            <i class="fas fa-plus"></i> Add to ${currentGradeFilter}
                        </button>
                    </div>
                    <div class="card-body">
                        <div class="table-responsive">
                            <table class="table table-hover">
                                <thead class="bg-light">
                                    <tr>
                                        <th>ID</th>
                                        <th>Student Name</th>
                                        <th>Parent</th>
                                        <th>Phone</th>
                                        <th>Balance</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${filteredStudents.map(s => `
                                        <tr>
                                            <td>${s.id}</td>
                                            <td class="fw-bold">${s.full_name}</td>
                                            <td>${s.parent_name || 'N/A'}</td>
                                            <td>${s.parent_phone || 'N/A'}</td>
                                            <td class="fw-bold ${s.current_balance > 3000 ? 'text-danger' : 'text-success'}">
                                                ${s.current_balance} ETB
                                            </td>
                                            <td>
                                                ${s.current_balance < 1000 ? 
                                                    '<span class="badge bg-success">Paid</span>' : 
                                                    '<span class="badge bg-warning">Pending</span>'}
                                            </td>
                                            <td>
                                                <button class="btn btn-sm btn-info" onclick="viewStudent(${s.id})" title="View Details">
                                                    <i class="fas fa-eye"></i>
                                                </button>
                                                <button class="btn btn-sm btn-success" onclick="makePayment(${s.id}, '${s.full_name}')" title="Make Payment">
                                                    <i class="fas fa-credit-card"></i>
                                                </button>
                                                <button class="btn btn-sm btn-danger" onclick="deleteStudent(${s.id})" title="Delete">
                                                    <i class="fas fa-trash"></i>
                                                </button>
                                            </td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            `;
        }
        
        document.getElementById('content').innerHTML = html;
        
    } catch (error) {
        console.error('Error loading students:', error);
        alert('Error loading students: ' + error.message);
    }
}

// Filter by grade from dropdown
function filterByGrade(grade) {
    currentGradeFilter = grade;
    loadAllStudents();
}

// Clear class filter (go back to "All Grades")
function clearClassFilter() {
    currentGradeFilter = 'all';
    // Reset dropdown
    const selector = document.getElementById('classSelector');
    if (selector) selector.value = 'all';
    loadAllStudents();
}

// ============== VIEW CLASS STUDENTS (for teacher) ==============
async function loadClassStudents() {
    try {
        const user = getCurrentUser();
        if (!user.class_id) {
            document.getElementById('content').innerHTML = `
                <h2 class="fw-bold mb-4">👥 My Class</h2>
                <div class="alert alert-warning">
                    You are not assigned to any class yet. Please contact the administrator.
                </div>
            `;
            return;
        }
        
        // Get class info
        const classResponse = await axios.get(`${API_BASE}/classes/${user.class_id}`, getAuthHeaders());
        const classData = classResponse.data;
        
        // Get students in class
        const studentsResponse = await axios.get(`${API_BASE}/classes/${user.class_id}/students`, getAuthHeaders());
        const students = studentsResponse.data;
        
        let html = `
            <div class="d-flex justify-content-between align-items-center mb-4">
                <h2 class="fw-bold">👥 My Class: ${classData.name}</h2>
                <span class="badge bg-primary">${students.length} Students</span>
            </div>
            
            <div class="card">
                <div class="card-body">
                    <div class="table-responsive">
                        <table class="table table-hover">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Student Name</th>
                                    <th>Parent</th>
                                    <th>Phone</th>
                                    <th>Balance</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${students.map(s => `
                                    <tr>
                                        <td>${s.id}</td>
                                        <td class="fw-bold">${s.full_name}</td>
                                        <td>${s.parent_name || 'N/A'}</td>
                                        <td>${s.parent_phone || 'N/A'}</td>
                                        <td class="fw-bold ${s.current_balance > 3000 ? 'text-danger' : 'text-success'}">
                                            ${s.current_balance} ETB
                                        </td>
                                        <td>
                                            ${s.current_balance < 1000 ? 
                                                '<span class="badge bg-success">Paid</span>' : 
                                                '<span class="badge bg-warning">Pending</span>'}
                                        </td>
                                        <td>
                                            <button class="btn btn-sm btn-info" onclick="viewStudent(${s.id})">
                                                <i class="fas fa-eye"></i> View
                                            </button>
                                            <button class="btn btn-sm btn-primary" onclick="loadAttendance(${user.class_id})">
                                                <i class="fas fa-calendar-check"></i> Attendance
                                            </button>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
        
        document.getElementById('content').innerHTML = html;
        
    } catch (error) {
        console.error('Error loading class students:', error);
        alert('Error loading class students');
    }
}

// ============== DELETE STUDENT ==============
async function deleteStudent(studentId) {
    if (!confirm('⚠️ Are you sure you want to delete this student? This will also delete all their payment records and cannot be undone.')) {
        return;
    }
    
    try {
        const response = await axios.delete(`${API_BASE}/students/${studentId}`, getAuthHeaders());
        alert('✅ ' + response.data.message);
        loadAllStudents(); // Reload the student list
    } catch (error) {
        console.error('Delete error:', error);
        alert('❌ Error deleting student: ' + (error.response?.data?.error || error.message));
    }
}

// ============== SHOW ADD STUDENT FORM ==============
async function showAddStudentForm(selectedGrade = '') {
    try {
        // Fetch all classes with their teachers
        const classesResponse = await axios.get(`${API_BASE}/classes/`, getAuthHeaders());
        const classes = classesResponse.data;
        
        let classOptions = '';
        classes.forEach(c => {
            const teacherName = c.teacher_name ? ` (Teacher: ${c.teacher_name})` : ' (No teacher assigned)';
            const selected = c.name === selectedGrade ? 'selected' : '';
            classOptions += `<option value="${c.name}" ${selected} data-class-id="${c.id}">${c.name}${teacherName}</option>`;
        });
        
        const modalHTML = `
            <div class="modal fade" id="addStudentModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header bg-primary text-white">
                            <h5 class="modal-title">📝 Register New Student</h5>
                            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form onsubmit="addStudent(event)">
                                <div class="row">
                                    <div class="col-md-6 mb-3">
                                        <label class="form-label fw-bold">First Name *</label>
                                        <input type="text" id="firstName" class="form-control" required>
                                    </div>
                                    <div class="col-md-6 mb-3">
                                        <label class="form-label fw-bold">Last Name *</label>
                                        <input type="text" id="lastName" class="form-control" required>
                                    </div>
                                    <div class="col-md-6 mb-3">
                                        <label class="form-label fw-bold">Class/Grade</label>
                                        <select id="grade" class="form-select" onchange="updateTeacherInfo()">
                                            ${classOptions}
                                        </select>
                                        <small id="teacherInfo" class="text-muted"></small>
                                    </div>
                                    <div class="col-md-6 mb-3">
                                        <label class="form-label fw-bold">Date of Birth</label>
                                        <input type="date" id="dob" class="form-control">
                                    </div>
                                    <div class="col-md-6 mb-3">
                                        <label class="form-label fw-bold">Parent/Guardian Name</label>
                                        <input type="text" id="parentName" class="form-control">
                                    </div>
                                    <div class="col-md-6 mb-3">
                                        <label class="form-label fw-bold">Parent Phone</label>
                                        <input type="tel" id="parentPhone" class="form-control">
                                    </div>
                                    <div class="col-md-12 mb-3">
                                        <label class="form-label fw-bold">Parent Email</label>
                                        <input type="email" id="parentEmail" class="form-control">
                                    </div>
                                </div>
                                <div class="alert alert-info">
                                    <i class="fas fa-info-circle me-2"></i>
                                    Default fee: 5,000 ETB per term
                                </div>
                                <button type="submit" class="btn btn-primary">Save Student</button>
                                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // Remove existing modal and add new one
        const existingModal = document.getElementById('addStudentModal');
        if (existingModal) existingModal.remove();
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        
        // Show teacher info for selected class
        updateTeacherInfo();
        
        const modal = new bootstrap.Modal(document.getElementById('addStudentModal'));
        modal.show();
        
    } catch (error) {
        console.error('Error loading classes:', error);
        alert('Error loading class information');
    }
}

function updateTeacherInfo() {
    const select = document.getElementById('grade');
    const teacherInfo = document.getElementById('teacherInfo');
    if (select && teacherInfo) {
        const selectedOption = select.options[select.selectedIndex];
        const teacherText = selectedOption.text;
        if (teacherText.includes('Teacher:')) {
            const teacher = teacherText.split('Teacher:')[1].replace(')', '');
            teacherInfo.innerHTML = `<i class="fas fa-chalkboard-teacher me-1"></i>Homeroom Teacher: ${teacher}`;
        } else {
            teacherInfo.innerHTML = `<i class="fas fa-exclamation-triangle text-warning me-1"></i>No teacher assigned to this class`;
        }
    }
}

// ============== ADD STUDENT ==============
async function addStudent(event) {
    event.preventDefault();
    
    // Get form values
    const firstName = document.getElementById('firstName').value;
    const lastName = document.getElementById('lastName').value;
    const grade = document.getElementById('grade').value;
    const dob = document.getElementById('dob').value;
    const parentName = document.getElementById('parentName').value;
    const parentPhone = document.getElementById('parentPhone').value;
    const parentEmail = document.getElementById('parentEmail').value;
    
    // IMPORTANT: Get the selected class ID from the dropdown
    const gradeSelect = document.getElementById('grade');
    const selectedOption = gradeSelect.options[gradeSelect.selectedIndex];
    const classId = selectedOption.getAttribute('data-class-id');
    
    console.log('Selected grade:', grade);
    console.log('Class ID:', classId);
    
    const studentData = {
        first_name: firstName,
        last_name: lastName,
        grade: grade,
        class_id: classId ? parseInt(classId) : null,  // Make sure to include class_id
        date_of_birth: dob,
        parent_name: parentName,
        parent_phone: parentPhone,
        parent_email: parentEmail
    };
    
    console.log('Sending student data:', studentData);
    
    try {
        const response = await axios.post(`${API_BASE}/students/`, studentData, getAuthHeaders());
        console.log('Student created:', response.data);
        
        alert('✅ Student registered successfully!');
        bootstrap.Modal.getInstance(document.getElementById('addStudentModal')).hide();
        loadAllStudents(); // Reload the student list
        
    } catch (error) {
        console.error('Error adding student:', error);
        alert('Error adding student: ' + (error.response?.data?.error || error.message));
    }
}

// ============== VIEW STUDENT DETAILS ==============
function viewStudent(studentId) {
    // You can implement this to show student details
    alert(`Viewing student ${studentId} - Details coming soon`);
}