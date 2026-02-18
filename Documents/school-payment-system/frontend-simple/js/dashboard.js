// ============== DASHBOARD FUNCTIONS ==============

async function loadDashboard() {
    try {
        const students = await axios.get(`${API_BASE}/students/`, getAuthHeaders());
        const payments = await axios.get(`${API_BASE}/payments/`);
        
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