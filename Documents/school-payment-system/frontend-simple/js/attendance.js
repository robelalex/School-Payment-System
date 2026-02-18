// ============== ATTENDANCE FUNCTIONS ==============

// Load attendance page for a class
async function loadAttendance(classId) {
    try {
        console.log("Loading attendance for class ID:", classId);
        
        const user = getCurrentUser();
        
        // If no classId provided, try to get from user
        if (!classId && user.class_id) {
            classId = user.class_id;
            console.log("Using user.class_id:", classId);
        }
        
        if (!classId) {
            document.getElementById('content').innerHTML = `
                <h2 class="fw-bold mb-4">📋 Attendance</h2>
                <div class="alert alert-warning">
                    <i class="fas fa-exclamation-triangle me-2"></i>
                    You are not assigned to any class. Please contact administrator.
                </div>
            `;
            return;
        }
        
        // Get today's date
        const today = new Date().toISOString().split('T')[0];
        console.log("Today's date:", today);
        
        // Get students in class
        console.log("Fetching students for class:", classId);
        const studentsResponse = await axios.get(`${API_BASE}/classes/${classId}/students`, getAuthHeaders());
        const students = studentsResponse.data;
        console.log("Students found:", students.length);
        
        if (students.length === 0) {
            document.getElementById('content').innerHTML = `
                <h2 class="fw-bold mb-4">📋 Attendance</h2>
                <div class="alert alert-info">
                    <i class="fas fa-info-circle me-2"></i>
                    No students found in this class.
                </div>
            `;
            return;
        }
        
        // Get today's attendance
        let attendanceData = [];
        try {
            console.log("Fetching attendance for date:", today);
            const attendanceResponse = await axios.get(`${API_BASE}/attendance/class/${classId}?date=${today}`, getAuthHeaders());
            attendanceData = attendanceResponse.data;
            console.log("Attendance data:", attendanceData);
        } catch (e) {
            console.log("No attendance for today yet or error:", e.message);
        }
        
        // Create a map of student_id -> attendance status
        const attendanceMap = {};
        attendanceData.forEach(item => {
            if (item.attendance) {
                attendanceMap[item.student_id] = item.attendance.status;
            }
        });
        
        let html = `
            <div class="d-flex justify-content-between align-items-center mb-4">
                <h2 class="fw-bold">📋 Mark Attendance - Class ${classId}</h2>
                <div>
                    <span class="badge bg-primary me-2">Today: ${today}</span>
                    <button class="btn btn-success" onclick="saveAttendance(${classId})">
                        <i class="fas fa-save me-2"></i>Save All
                    </button>
                </div>
            </div>
            
            <div class="card">
                <div class="card-body">
                    <div class="table-responsive">
                        <table class="table table-hover">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Student Name</th>
                                    <th>Status</th>
                                    <th>Notes</th>
                                </tr>
                            </thead>
                            <tbody id="attendanceTableBody">
                                ${students.map(s => `
                                    <tr id="row-${s.id}">
                                        <td>${s.id}</td>
                                        <td class="fw-bold">${s.full_name}</td>
                                        <td>
                                            <select class="form-select form-select-sm" id="status-${s.id}" style="width: 140px;">
                                                <option value="present" ${attendanceMap[s.id] === 'present' ? 'selected' : ''}>✅ Present</option>
                                                <option value="absent" ${attendanceMap[s.id] === 'absent' ? 'selected' : ''}>❌ Absent</option>
                                                <option value="late" ${attendanceMap[s.id] === 'late' ? 'selected' : ''}>⏰ Late</option>
                                                <option value="excused" ${attendanceMap[s.id] === 'excused' ? 'selected' : ''}>📝 Excused</option>
                                            </select>
                                        </td>
                                        <td>
                                            <input type="text" class="form-control form-control-sm" id="notes-${s.id}" placeholder="Optional notes" value="">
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
        console.error('Error loading attendance:', error);
        console.error('Error response:', error.response?.data);
        
        let errorMessage = error.message;
        if (error.response?.data?.error) {
            errorMessage = error.response.data.error;
        }
        
        document.getElementById('content').innerHTML = `
            <div class="alert alert-danger">
                <h5><i class="fas fa-exclamation-triangle me-2"></i>Error Loading Attendance</h5>
                <p>${errorMessage}</p>
                <p class="small">Status: ${error.response?.status || 'Network Error'}</p>
                <button class="btn btn-sm btn-primary mt-2" onclick="loadAttendance(${classId})">
                    <i class="fas fa-sync"></i> Retry
                </button>
            </div>
        `;
    }
}

// Save all attendance
async function saveAttendance(classId) {
    try {
        console.log("Saving attendance for class:", classId);
        
        const studentsResponse = await axios.get(`${API_BASE}/classes/${classId}/students`, getAuthHeaders());
        const students = studentsResponse.data;
        
        let success = 0;
        let failed = 0;
        
        for (const student of students) {
            try {
                const status = document.getElementById(`status-${student.id}`).value;
                const notes = document.getElementById(`notes-${student.id}`).value;
                
                console.log(`Saving attendance for student ${student.id}: ${status}`);
                
                await axios.post(`${API_BASE}/attendance/`, {
                    student_id: student.id,
                    status: status,
                    notes: notes
                }, getAuthHeaders());
                
                // Highlight success
                const row = document.getElementById(`row-${student.id}`);
                row.style.backgroundColor = '#d4edda';
                setTimeout(() => {
                    row.style.backgroundColor = '';
                }, 500);
                
                success++;
            } catch (e) {
                console.error(`Error saving student ${student.id}:`, e);
                failed++;
                
                // Highlight error
                const row = document.getElementById(`row-${student.id}`);
                row.style.backgroundColor = '#f8d7da';
                setTimeout(() => {
                    row.style.backgroundColor = '';
                }, 500);
            }
        }
        
        alert(`✅ Attendance saved: ${success} successful, ${failed} failed`);
        
    } catch (error) {
        console.error('Error saving attendance:', error);
        alert('❌ Error saving attendance: ' + error.message);
    }
}

// Make functions globally available
window.loadAttendance = loadAttendance;
window.saveAttendance = saveAttendance;