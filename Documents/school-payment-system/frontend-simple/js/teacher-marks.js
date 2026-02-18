// ============== TEACHER MARK ENTRY ==============

let currentSubjectAssignment = null;
let currentSemester = 1;

async function loadTeacherMarks() {
    try {
        const user = getCurrentUser();
        if (user.role !== 'teacher') {
            alert('Access denied');
            return;
        }
        
        console.log("Loading teacher marks for:", user.full_name);
        
        // Get teacher's subject assignments
        const assignmentsRes = await axios.get(`${API_BASE}/subject-assignments/?teacher_id=${user.id}`, getAuthHeaders());
        const assignments = assignmentsRes.data;
        
        console.log("Subject assignments:", assignments);
        
        if (assignments.length === 0) {
            document.getElementById('content').innerHTML = `
                <h2 class="fw-bold mb-4">📝 Enter Marks</h2>
                <div class="alert alert-info">
                    <i class="fas fa-info-circle me-2"></i>
                    You haven't been assigned to teach any subjects yet. 
                    Please contact the administrator to assign you to subjects.
                </div>
                <div class="card mt-3">
                    <div class="card-body">
                        <h6>Troubleshooting:</h6>
                        <ul class="text-muted">
                            <li>Admin needs to go to "Subject Assignments" page</li>
                            <li>Assign you to specific subjects for your class</li>
                            <li>Set weight distributions for each subject</li>
                        </ul>
                    </div>
                </div>
            `;
            return;
        }
        
        let html = `
            <h2 class="fw-bold mb-4">📝 Enter Marks</h2>
            
            <div class="row mb-4">
                <div class="col-md-6">
                    <label class="form-label fw-bold">Select Subject</label>
                    <select id="subjectSelect" class="form-select" onchange="loadSubjectMarks()">
                        <option value="">Choose a subject...</option>
                        ${assignments.map(a => `
                            <option value="${a.id}" data-class="${a.class_name}" data-subject="${a.subject_name}">
                                ${a.class_name} - ${a.subject_name}
                            </option>
                        `).join('')}
                    </select>
                </div>
                <div class="col-md-3">
                    <label class="form-label fw-bold">Semester</label>
                    <select id="semesterSelect" class="form-select" onchange="loadSubjectMarks()">
                        <option value="1">Semester 1</option>
                        <option value="2">Semester 2</option>
                    </select>
                </div>
                <div class="col-md-3">
                    <div class="alert alert-info py-2 px-3 mb-0">
                        <small>
                            <i class="fas fa-info-circle me-1"></i>
                            Marks auto-save when you stop typing
                        </small>
                    </div>
                </div>
            </div>
            
            <div id="marksTableContainer">
                <div class="text-center text-muted py-5">
                    <i class="fas fa-arrow-left fa-2x mb-3"></i>
                    <p>Select a subject to start entering marks</p>
                </div>
            </div>
        `;
        
        document.getElementById('content').innerHTML = html;
        
    } catch (error) {
        console.error('Error loading teacher marks:', error);
        document.getElementById('content').innerHTML = `
            <div class="alert alert-danger">
                <h5>Error Loading Marks Page</h5>
                <p>${error.message}</p>
                <p class="small">Status: ${error.response?.status || 'Network Error'}</p>
                <button class="btn btn-sm btn-primary mt-2" onclick="loadTeacherMarks()">
                    <i class="fas fa-sync"></i> Retry
                </button>
            </div>
        `;
    }
}

async function loadSubjectMarks() {
    const assignmentId = document.getElementById('subjectSelect').value;
    currentSemester = parseInt(document.getElementById('semesterSelect').value);
    
    if (!assignmentId) {
        document.getElementById('marksTableContainer').innerHTML = `
            <div class="text-center text-muted py-5">
                <i class="fas fa-arrow-left fa-2x mb-3"></i>
                <p>Select a subject to start entering marks</p>
            </div>
        `;
        return;
    }
    
    try {
        console.log("Loading assignment ID:", assignmentId);
        console.log("Semester:", currentSemester);
        
        // Get assignment details
        const assignmentRes = await axios.get(`${API_BASE}/subject-assignments/${assignmentId}`, getAuthHeaders());
        currentSubjectAssignment = assignmentRes.data;
        console.log("Assignment data:", currentSubjectAssignment);
        
        // Get students in this class
        const studentsRes = await axios.get(`${API_BASE}/classes/${currentSubjectAssignment.class_id}/students`, getAuthHeaders());
        const students = studentsRes.data;
        console.log("Students in class:", students.length);
        
        if (students.length === 0) {
            document.getElementById('marksTableContainer').innerHTML = `
                <div class="alert alert-warning">
                    <i class="fas fa-exclamation-triangle me-2"></i>
                    No students found in ${currentSubjectAssignment.class_name}. 
                    Please add students to this class first.
                </div>
            `;
            return;
        }
        
        // Get existing marks for this assignment
        let existingMarks = [];
        try {
            const marksRes = await axios.get(`${API_BASE}/detailed-marks/assignment/${assignmentId}?semester=${currentSemester}`, getAuthHeaders());
            existingMarks = marksRes.data;
            console.log("Existing marks:", existingMarks.length);
        } catch (e) {
            console.log("No existing marks found or error fetching:", e.message);
        }
        
        // Create a map of student_id -> mark
        const marksMap = {};
        existingMarks.forEach(m => {
            marksMap[m.student_id] = m;
        });
        
        // Calculate total weights for display
        const totalWeight = currentSubjectAssignment.daily_activity_weight + 
                           currentSubjectAssignment.test_weight + 
                           currentSubjectAssignment.mid_exam_weight + 
                           currentSubjectAssignment.final_exam_weight;
        
        let tableHtml = `
            <div class="card">
                <div class="card-header bg-primary text-white d-flex justify-content-between align-items-center">
                    <div>
                        <h5 class="mb-0">
                            <i class="fas fa-book me-2"></i>
                            ${currentSubjectAssignment.class_name} - ${currentSubjectAssignment.subject_name}
                            <span class="badge bg-light text-dark ms-2">Semester ${currentSemester}</span>
                        </h5>
                        <small class="text-white-50">Total marks are calculated as sum of all components</small>
                    </div>
                    <div>
                        <button class="btn btn-warning btn-sm me-2" onclick="saveAllMarks()">
                            <i class="fas fa-save me-1"></i> Save All Now
                        </button>
                        <button class="btn btn-light btn-sm" onclick="submitAllMarks()">
                            <i class="fas fa-check-circle me-1"></i> Submit to Homeroom
                        </button>
                    </div>
                </div>
                <div class="card-body">
                    <div class="table-responsive">
                        <table class="table table-bordered table-hover">
                            <thead class="table-light">
                                <tr>
                                    <th rowspan="2" style="vertical-align: middle;">Student</th>
                                    <th colspan="4" class="text-center">Marks (out of 100)</th>
                                    <th rowspan="2" style="vertical-align: middle;">Total (%)</th>
                                    <th rowspan="2" style="vertical-align: middle;">Status</th>
                                </tr>
                                <tr>
                                    <th>Daily (${currentSubjectAssignment.daily_activity_weight}%)</th>
                                    <th>Test (${currentSubjectAssignment.test_weight}%)</th>
                                    <th>Mid Exam (${currentSubjectAssignment.mid_exam_weight}%)</th>
                                    <th>Final Exam (${currentSubjectAssignment.final_exam_weight}%)</th>
                                </tr>
                            </thead>
                            <tbody>
        `;
        
        students.forEach(student => {
            const mark = marksMap[student.id] || {};
            
            tableHtml += `
                <tr id="row-${student.id}" style="transition: background-color 0.3s;">
                    <td class="fw-bold">${student.full_name}</td>
                    <td>
                        <input type="number" class="form-control form-control-sm" 
                               id="daily-${student.id}" 
                               value="${mark.daily_activity !== undefined && mark.daily_activity !== null ? mark.daily_activity : ''}" 
                               min="0" max="100" step="0.1"
                               placeholder="0-100"
                               onchange="calculateStudentTotal(${student.id})"
                               onkeyup="calculateStudentTotal(${student.id})">
                    </td>
                    <td>
                        <input type="number" class="form-control form-control-sm" 
                               id="test-${student.id}" 
                               value="${mark.test !== undefined && mark.test !== null ? mark.test : ''}" 
                               min="0" max="100" step="0.1"
                               placeholder="0-100"
                               onchange="calculateStudentTotal(${student.id})"
                               onkeyup="calculateStudentTotal(${student.id})">
                    </td>
                    <td>
                        <input type="number" class="form-control form-control-sm" 
                               id="mid-${student.id}" 
                               value="${mark.mid_exam !== undefined && mark.mid_exam !== null ? mark.mid_exam : ''}" 
                               min="0" max="100" step="0.1"
                               placeholder="0-100"
                               onchange="calculateStudentTotal(${student.id})"
                               onkeyup="calculateStudentTotal(${student.id})">
                    </td>
                    <td>
                        <input type="number" class="form-control form-control-sm" 
                               id="final-${student.id}" 
                               value="${mark.final_exam !== undefined && mark.final_exam !== null ? mark.final_exam : ''}" 
                               min="0" max="100" step="0.1"
                               placeholder="0-100"
                               onchange="calculateStudentTotal(${student.id})"
                               onkeyup="calculateStudentTotal(${student.id})">
                    </td>
                    <td id="total-${student.id}" class="fw-bold text-center align-middle">
                        ${mark.weighted_total ? mark.weighted_total.toFixed(1) + '%' : '-'}
                    </td>
                    <td id="status-${student.id}" class="text-center align-middle">
                        ${mark.status ? `<span class="badge bg-${mark.status === 'pass' ? 'success' : 'danger'} px-3 py-2">${mark.status === 'pass' ? 'PASS' : 'FAIL'}</span>` : '-'}
                    </td>
                </tr>
            `;
        });
        
        tableHtml += `
                            </tbody>
                        </table>
                    </div>
                    <div class="mt-3 text-muted small">
                        <i class="fas fa-save me-1"></i> Marks auto-save when you stop typing
                        <span class="mx-3">|</span>
                        <i class="fas fa-check-circle text-success me-1"></i> Green flash = Saved
                        <span class="mx-3">|</span>
                        <i class="fas fa-exclamation-circle text-danger me-1"></i> Red flash = Error
                        <span class="mx-3">|</span>
                        <i class="fas fa-hand-pointer me-1"></i> Click "Save All Now" for manual save
                    </div>
                </div>
            </div>
        `;
        
        document.getElementById('marksTableContainer').innerHTML = tableHtml;
        
    } catch (error) {
        console.error('Error loading subject marks:', error);
        document.getElementById('marksTableContainer').innerHTML = `
            <div class="alert alert-danger">
                <h5><i class="fas fa-exclamation-triangle me-2"></i>Error Loading Marks</h5>
                <p>${error.message}</p>
                <p class="small">Status: ${error.response?.status || 'Network Error'}</p>
                ${error.response?.data?.error ? `<p class="small">Details: ${error.response.data.error}</p>` : ''}
                <button class="btn btn-sm btn-primary mt-2" onclick="loadSubjectMarks()">
                    <i class="fas fa-sync"></i> Retry
                </button>
            </div>
        `;
    }
}

async function calculateStudentTotal(studentId) {
    if (!currentSubjectAssignment) return;
    
    const daily = parseFloat(document.getElementById(`daily-${studentId}`).value) || 0;
    const test = parseFloat(document.getElementById(`test-${studentId}`).value) || 0;
    const mid = parseFloat(document.getElementById(`mid-${studentId}`).value) || 0;
    const final = parseFloat(document.getElementById(`final-${studentId}`).value) || 0;
    
    // Calculate total as SUM of all components (out of 100)
    const total = daily + test + mid + final;
    
    // Status: PASS if 50 or above, FAIL if below 50
    const status = total >= 50 ? 'PASS' : 'FAIL';
    
    // Update display - show the sum
    document.getElementById(`total-${studentId}`).innerHTML = `
        <strong>${total.toFixed(1)}%</strong>
    `;
    
    const statusBadge = status === 'PASS' ? 'success' : 'danger';
    document.getElementById(`status-${studentId}`).innerHTML = `
        <span class="badge bg-${statusBadge} px-3 py-2" style="font-size: 0.9rem;">
            ${status}
        </span>
    `;
    
    // Auto-save after 1.5 seconds
    clearTimeout(window[`timeout-${studentId}`]);
    window[`timeout-${studentId}`] = setTimeout(() => saveStudentMark(studentId), 1500);
}

async function saveStudentMark(studentId) {
    if (!currentSubjectAssignment) return;
    
    const daily = parseFloat(document.getElementById(`daily-${studentId}`).value) || 0;
    const test = parseFloat(document.getElementById(`test-${studentId}`).value) || 0;
    const mid = parseFloat(document.getElementById(`mid-${studentId}`).value) || 0;
    const final = parseFloat(document.getElementById(`final-${studentId}`).value) || 0;
    
    const data = {
        student_id: studentId,
        subject_assignment_id: currentSubjectAssignment.id,
        semester: currentSemester,
        daily_activity: daily,
        test: test,
        mid_exam: mid,
        final_exam: final
    };
    
    try {
        console.log("Saving mark for student", studentId, data);
        
        const response = await axios.post(`${API_BASE}/detailed-marks/`, data, getAuthHeaders());
        
        // Highlight the row to show saved
        const row = document.getElementById(`row-${studentId}`);
        row.style.backgroundColor = '#d4edda';
        setTimeout(() => {
            row.style.backgroundColor = '';
        }, 500);
        
        console.log('Saved:', response.data);
        
    } catch (error) {
        console.error('Error saving mark:', error);
        
        // Highlight error
        const row = document.getElementById(`row-${studentId}`);
        row.style.backgroundColor = '#f8d7da';
        setTimeout(() => {
            row.style.backgroundColor = '';
        }, 500);
        
        // Show error message but don't overwhelm user
        if (error.response?.status === 401) {
            alert('Your session has expired. Please login again.');
            window.location.href = 'login.html';
        }
    }
}

// ============== SAVE ALL MARKS ==============
async function saveAllMarks() {
    if (!currentSubjectAssignment) return;
    
    if (!confirm('Save all marks for this subject?')) return;
    
    try {
        const studentsRes = await axios.get(`${API_BASE}/classes/${currentSubjectAssignment.class_id}/students`, getAuthHeaders());
        const students = studentsRes.data;
        
        let success = 0;
        let failed = 0;
        
        for (const student of students) {
            try {
                const daily = parseFloat(document.getElementById(`daily-${student.id}`).value) || 0;
                const test = parseFloat(document.getElementById(`test-${student.id}`).value) || 0;
                const mid = parseFloat(document.getElementById(`mid-${student.id}`).value) || 0;
                const final = parseFloat(document.getElementById(`final-${student.id}`).value) || 0;
                
                const data = {
                    student_id: student.id,
                    subject_assignment_id: currentSubjectAssignment.id,
                    semester: currentSemester,
                    daily_activity: daily,
                    test: test,
                    mid_exam: mid,
                    final_exam: final
                };
                
                await axios.post(`${API_BASE}/detailed-marks/`, data, getAuthHeaders());
                
                // Highlight row
                const row = document.getElementById(`row-${student.id}`);
                row.style.backgroundColor = '#d4edda';
                setTimeout(() => {
                    row.style.backgroundColor = '';
                }, 500);
                
                success++;
            } catch (e) {
                console.error(`Error saving student ${student.id}:`, e);
                failed++;
                const row = document.getElementById(`row-${student.id}`);
                row.style.backgroundColor = '#f8d7da';
                setTimeout(() => {
                    row.style.backgroundColor = '';
                }, 500);
            }
        }
        
        alert(`✅ Saved: ${success} successful, ${failed} failed`);
        
    } catch (error) {
        console.error('Error saving all marks:', error);
        alert('❌ Error saving marks: ' + error.message);
    }
}

async function submitAllMarks() {
    if (!currentSubjectAssignment) return;
    
    if (!confirm('Submit all marks for approval to the homeroom teacher? This will notify them that marks are ready.')) return;
    
    try {
        const response = await axios.post(
            `${API_BASE}/detailed-marks/submit/${currentSubjectAssignment.id}`,
            { semester: currentSemester },
            getAuthHeaders()
        );
        
        alert('✅ ' + response.data.message);
        
    } catch (error) {
        console.error('Error submitting marks:', error);
        alert('❌ Error submitting marks: ' + (error.response?.data?.error || error.message));
    }
}

// Helper function to load marks for a specific assignment (called from dashboard)
async function loadSubjectMarksForAssignment(assignmentId) {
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

// Make functions globally available
window.loadTeacherMarks = loadTeacherMarks;
window.loadSubjectMarks = loadSubjectMarks;
window.calculateStudentTotal = calculateStudentTotal;
window.saveStudentMark = saveStudentMark;
window.saveAllMarks = saveAllMarks;
window.submitAllMarks = submitAllMarks;
window.loadSubjectMarksForAssignment = loadSubjectMarksForAssignment;