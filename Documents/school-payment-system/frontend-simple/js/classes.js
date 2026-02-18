// ============== CLASSES FUNCTIONS ==============

async function loadClasses() {
    try {
        const students = await axios.get(`${API_BASE}/students/`);
        
        let html = `
            <h2 class="fw-bold mb-4">📚 Classes • Grades 1-8</h2>
            
            <div class="row">
                ${GRADES.map(grade => {
                    const classStudents = students.data.filter(s => s.grade === grade);
                    const totalBalance = classStudents.reduce((sum, s) => sum + (s.current_balance || 0), 0);
                    const paidCount = classStudents.filter(s => s.current_balance < 1000).length;
                    
                    return `
                        <div class="col-md-3 mb-4">
                            <div class="card h-100">
                                <div class="card-body">
                                    <div class="d-flex justify-content-between align-items-center mb-3">
                                        <span class="grade-badge grade-${grade.split(' ')[1]} fs-6">${grade}</span>
                                        <span class="badge bg-light text-dark">${classStudents.length} Students</span>
                                    </div>
                                    <h3 class="fw-bold mt-2">${classStudents.length}</h3>
                                    <p class="text-muted small">Enrolled students</p>
                                    
                                    <div class="mt-3">
                                        <div class="d-flex justify-content-between">
                                            <span>Collection Rate</span>
                                            <span class="fw-bold">${classStudents.length ? ((paidCount/classStudents.length)*100).toFixed(0) : 0}%</span>
                                        </div>
                                        <div class="progress mt-1" style="height: 6px;">
                                            <div class="progress-bar bg-success" style="width: ${classStudents.length ? ((paidCount/classStudents.length)*100) : 0}%"></div>
                                        </div>
                                    </div>
                                    
                                    <div class="mt-3 text-muted small">
                                        <i class="fas fa-coins me-1"></i> Pending: ${totalBalance.toFixed(0)} ETB
                                    </div>
                                    
                                    <button class="btn btn-outline-primary w-100 mt-3" onclick="viewClass('${grade}')">
                                        View Class Details
                                    </button>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
        
        document.getElementById('content').innerHTML = html;
        
    } catch (error) {
        alert('Error loading classes: ' + error.message);
    }
}

async function viewClass(grade) {
    try {
        const students = await axios.get(`${API_BASE}/students/`);
        const classStudents = students.data.filter(s => s.grade === grade);
        
        const fullyPaid = classStudents.filter(s => s.current_balance < 1000).length;
        const pendingFees = classStudents.reduce((sum, s) => sum + (s.current_balance || 0), 0);
        const paymentRate = classStudents.length ? ((fullyPaid / classStudents.length) * 100).toFixed(1) : 0;
        
        let html = `
            <div class="d-flex justify-content-between align-items-center mb-4">
                <h2 class="fw-bold">
                    <span class="grade-badge grade-${grade.split(' ')[1]} me-2 fs-5">${grade}</span>
                    Class Dashboard
                </h2>
                <button class="btn btn-outline-secondary" onclick="loadClasses()">
                    <i class="fas fa-arrow-left me-2"></i>Back to Classes
                </button>
            </div>
            
            <!-- Class Stats -->
            <div class="row mb-4">
                <div class="col-md-3">
                    <div class="card bg-light">
                        <div class="card-body">
                            <h6 class="text-muted">Total Students</h6>
                            <h3 class="fw-bold">${classStudents.length}</h3>
                        </div>
                    </div>
                </div>
                <div class="col-md-3">
                    <div class="card bg-light">
                        <div class="card-body">
                            <h6 class="text-muted">Fully Paid</h6>
                            <h3 class="fw-bold text-success">${fullyPaid}</h3>
                        </div>
                    </div>
                </div>
                <div class="col-md-3">
                    <div class="card bg-light">
                        <div class="card-body">
                            <h6 class="text-muted">Pending Fees</h6>
                            <h3 class="fw-bold text-warning">${pendingFees.toFixed(0)} ETB</h3>
                        </div>
                    </div>
                </div>
                <div class="col-md-3">
                    <div class="card bg-light">
                        <div class="card-body">
                            <h6 class="text-muted">Payment Rate</h6>
                            <h3 class="fw-bold">${paymentRate}%</h3>
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- Students List -->
            <div class="card">
                <div class="card-header bg-transparent d-flex justify-content-between align-items-center">
                    <h5 class="fw-bold mb-0">Students in ${grade}</h5>
                    <button class="btn btn-sm btn-primary" onclick="showAddStudentForm('${grade}')">
                        <i class="fas fa-plus me-2"></i>Add Student
                    </button>
                </div>
                <div class="card-body">
                    <div class="table-responsive">
                        <table class="table table-hover">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Student Name</th>
                                    <th>Parent Name</th>
                                    <th>Phone</th>
                                    <th>Balance</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${classStudents.map(s => `
                                    <tr>
                                        <td>${s.id}</td>
                                        <td class="fw-bold">${s.full_name}</td>
                                        <td>${s.parent_name || 'N/A'}</td>
                                        <td>${s.parent_phone || 'N/A'}</td>
                                        <td class="fw-bold ${s.current_balance > 3000 ? 'text-danger' : 'text-success'}">${s.current_balance} ETB</td>
                                        <td>
                                            ${s.current_balance < 1000 ? 
                                                '<span class="badge bg-success">Paid</span>' : 
                                                '<span class="badge bg-warning">Pending</span>'}
                                        </td>
                                        <td>
                                            <button class="btn btn-sm btn-info" onclick="viewStudent(${s.id})">
                                                <i class="fas fa-eye"></i>
                                            </button>
                                            <button class="btn btn-sm btn-danger" onclick="deleteStudent(${s.id})">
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
        
        document.getElementById('content').innerHTML = html;
        
    } catch (error) {
        alert('Error loading class: ' + error.message);
    }
}