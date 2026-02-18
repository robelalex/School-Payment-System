// ============== MARKS FUNCTIONS ==============

// Load marks entry page for a class
async function loadMarks() {
    try {
        const user = getCurrentUser();
        const classId = user.class_id;
        
        // Get students in class
        const studentsResponse = await axios.get(`${API_BASE}/classes/${classId}/students`, getAuthHeaders());
        const students = studentsResponse.data;
        
        // Get subjects for this grade
        const classResponse = await axios.get(`${API_BASE}/classes/${classId}`, getAuthHeaders());
        const classData = classResponse.data;
        
        const subjectsResponse = await axios.get(`${API_BASE}/subjects/?grade=${classData.grade}`, getAuthHeaders());
        const subjects = subjectsResponse.data;
        
        // Get current marks (Term 1 by default)
        const term = 1;
        const marksResponse = await axios.get(`${API_BASE}/marks/?class_id=${classId}&term=${term}`, getAuthHeaders());
        const marks = marksResponse.data;
        
        // Create a map of student_id + subject_id -> mark
        const marksMap = {};
        marks.forEach(m => {
            const key = `${m.student_id}-${m.subject_id}`;
            marksMap[key] = m;
        });
        
        let html = `
            <div class="d-flex justify-content-between align-items-center mb-4">
                <h2 class="fw-bold">📝 Enter Marks - ${classData.name}</h2>
                <div>
                    <select id="termSelect" class="form-select d-inline-block w-auto me-2" onchange="loadMarks()">
                        <option value="1">Term 1</option>
                        <option value="2">Term 2</option>
                        <option value="3">Term 3</option>
                        <option value="4">Term 4</option>
                    </select>
                    <button class="btn btn-success" onclick="saveAllMarks()">
                        <i class="fas fa-save me-2"></i>Save All
                    </button>
                </div>
            </div>
            
            <div class="card">
                <div class="card-body">
                    <div class="table-responsive">
                        <table class="table table-bordered table-hover">
                            <thead class="bg-light">
                                <tr>
                                    <th>Student</th>
                                    ${subjects.map(s => `
                                        <th colspan="3" class="text-center">${s.name}</th>
                                    `).join('')}
                                </tr>
                                <tr>
                                    <th></th>
                                    ${subjects.map(() => `
                                        <th>T1</th><th>T2</th><th>Exam</th>
                                    `).join('')}
                                </tr>
                            </thead>
                            <tbody>
                                ${students.map(student => {
                                    let row = `<tr><td class="fw-bold">${student.full_name}</td>`;
                                    
                                    subjects.forEach(subject => {
                                        const key = `${student.id}-${subject.id}`;
                                        const mark = marksMap[key] || {};
                                        
                                        row += `
                                            <td>
                                                <input type="number" class="form-control form-control-sm" 
                                                       id="t1-${student.id}-${subject.id}" 
                                                       value="${mark.test1 || ''}" 
                                                       style="width: 70px;" 
                                                       onchange="markChanged(${student.id}, ${subject.id})">
                                            </td>
                                            <td>
                                                <input type="number" class="form-control form-control-sm" 
                                                       id="t2-${student.id}-${subject.id}" 
                                                       value="${mark.test2 || ''}" 
                                                       style="width: 70px;"
                                                       onchange="markChanged(${student.id}, ${subject.id})">
                                            </td>
                                            <td>
                                                <input type="number" class="form-control form-control-sm" 
                                                       id="exam-${student.id}-${subject.id}" 
                                                       value="${mark.exam || ''}" 
                                                       style="width: 70px;"
                                                       onchange="markChanged(${student.id}, ${subject.id})">
                                            </td>
                                        `;
                                    });
                                    
                                    row += `</tr>`;
                                    return row;
                                }).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
            
            <div class="mt-4" id="summarySection"></div>
        `;
        
        document.getElementById('content').innerHTML = html;
        
    } catch (error) {
        console.error('Error loading marks page:', error);
        alert('Error loading marks page');
    }
}

// Track changed marks
let changedMarks = new Set();

function markChanged(studentId, subjectId) {
    changedMarks.add(`${studentId}-${subjectId}`);
}

function viewReportCard(studentId) {
    window.open(`report-card.html?student_id=${studentId}&term=1`, '_blank');
}

// Save a single mark
async function saveMark(studentId, subjectId) {
    const term = document.getElementById('termSelect').value;
    const test1 = document.getElementById(`t1-${studentId}-${subjectId}`).value;
    const test2 = document.getElementById(`t2-${studentId}-${subjectId}`).value;
    const exam = document.getElementById(`exam-${studentId}-${subjectId}`).value;
    
    const data = {
        student_id: studentId,
        subject_id: subjectId,
        term: parseInt(term),
        academic_year: '2025-2026'
    };
    
    if (test1) data.test1 = parseFloat(test1);
    if (test2) data.test2 = parseFloat(test2);
    if (exam) data.exam = parseFloat(exam);
    
    try {
        await axios.post(`${API_BASE}/marks/`, data, getAuthHeaders());
        
        // Highlight saved cell
        const inputs = [
            `t1-${studentId}-${subjectId}`,
            `t2-${studentId}-${subjectId}`,
            `exam-${studentId}-${subjectId}`
        ];
        
        inputs.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                el.style.backgroundColor = '#d4edda';
                setTimeout(() => {
                    el.style.backgroundColor = '';
                }, 500);
            }
        });
        
        return true;
    } catch (error) {
        console.error('Error saving mark:', error);
        return false;
    }
}

// Save all changed marks
async function saveAllMarks() {
    let success = 0;
    let failed = 0;
    
    for (const key of changedMarks) {
        const [studentId, subjectId] = key.split('-').map(Number);
        const result = await saveMark(studentId, subjectId);
        if (result) success++;
        else failed++;
    }
    
    changedMarks.clear();
    alert(`✅ Marks saved: ${success} successful, ${failed} failed`);
}

