// ============== ANALYTICS / REPORTS FUNCTIONS ==============

async function loadAnalytics() {
    try {
        const students = await axios.get(`${API_BASE}/students/`);
        const payments = await axios.get(`${API_BASE}/payments/`);
        
        document.getElementById('content').innerHTML = getAnalyticsHTML(students, payments);
        
        // Create method distribution chart
        setTimeout(() => {
            createMethodChart(payments.data);
            createTimelineChart(payments.data);
        }, 100);
        
    } catch (error) {
        alert('Error loading analytics: ' + error.message);
    }
}

function getAnalyticsHTML(students, payments) {
    const totalStudents = students.data.length;
    const totalTransactions = payments.data.length;
    const activeClasses = GRADES.filter(g => students.data.some(s => s.grade === g)).length;
    const collectionRate = ((students.data.filter(s => s.current_balance < 1000).length / totalStudents) * 100 || 0).toFixed(1);
    
    // Calculate monthly totals
    const monthlyTotals = {};
    payments.data.forEach(p => {
        const date = new Date(p.payment_date);
        const monthYear = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        monthlyTotals[monthYear] = (monthlyTotals[monthYear] || 0) + p.amount;
    });
    
    return `
        <h2 class="fw-bold mb-4">📈 Analytics Dashboard</h2>
        
        <div class="row">
            <div class="col-md-6 mb-4">
                <div class="card">
                    <div class="card-header bg-transparent">
                        <h5 class="fw-bold">Payment Methods Distribution</h5>
                    </div>
                    <div class="card-body">
                        <div class="chart-container" style="height: 250px;">
                            <canvas id="methodChart"></canvas>
                        </div>
                    </div>
                </div>
            </div>
            <div class="col-md-6 mb-4">
                <div class="card">
                    <div class="card-header bg-transparent">
                        <h5 class="fw-bold">Monthly Collection Trend</h5>
                    </div>
                    <div class="card-body">
                        <div class="chart-container" style="height: 250px;">
                            <canvas id="timelineChart"></canvas>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        
        <div class="card mb-4">
            <div class="card-header bg-transparent">
                <h5 class="fw-bold">School Performance Metrics</h5>
            </div>
            <div class="card-body">
                <div class="row">
                    <div class="col-md-3 text-center mb-3">
                        <div class="p-3 bg-light rounded">
                            <h3 class="fw-bold text-primary">${totalStudents}</h3>
                            <p class="text-muted mb-0">Total Students</p>
                        </div>
                    </div>
                    <div class="col-md-3 text-center mb-3">
                        <div class="p-3 bg-light rounded">
                            <h3 class="fw-bold text-success">${totalTransactions}</h3>
                            <p class="text-muted mb-0">Transactions</p>
                        </div>
                    </div>
                    <div class="col-md-3 text-center mb-3">
                        <div class="p-3 bg-light rounded">
                            <h3 class="fw-bold text-info">${activeClasses}</h3>
                            <p class="text-muted mb-0">Active Classes</p>
                        </div>
                    </div>
                    <div class="col-md-3 text-center mb-3">
                        <div class="p-3 bg-light rounded">
                            <h3 class="fw-bold text-warning">${collectionRate}%</h3>
                            <p class="text-muted mb-0">Collection Rate</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        
        <div class="card">
            <div class="card-header bg-transparent">
                <h5 class="fw-bold">Recent Transactions</h5>
            </div>
            <div class="card-body">
                <div class="table-responsive">
                    <table class="table table-hover">
                        <thead>
                            <tr>
                                <th>Receipt No</th>
                                <th>Student</th>
                                <th>Amount</th>
                                <th>Method</th>
                                <th>Date</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${payments.data.slice(0, 10).map(p => `
                                <tr>
                                    <td><code>${p.receipt_number}</code></td>
                                    <td>${p.student_name}</td>
                                    <td class="fw-bold">${p.amount} ETB</td>
                                    <td><span class="badge bg-info">${p.payment_method}</span></td>
                                    <td>${new Date(p.payment_date).toLocaleDateString()}</td>
                                    <td><span class="badge bg-success">${p.status}</span></td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
}

function createMethodChart(paymentsData) {
    const methodCounts = {};
    paymentsData.forEach(p => {
        methodCounts[p.payment_method] = (methodCounts[p.payment_method] || 0) + 1;
    });
    
    const ctx = document.getElementById('methodChart')?.getContext('2d');
    if (!ctx) return;
    
    new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(methodCounts),
            datasets: [{
                data: Object.values(methodCounts),
                backgroundColor: ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444'],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

function createTimelineChart(paymentsData) {
    // Group by month
    const monthlyData = {};
    paymentsData.forEach(p => {
        const date = new Date(p.payment_date);
        const monthYear = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        monthlyData[monthYear] = (monthlyData[monthYear] || 0) + p.amount;
    });
    
    // Sort by date
    const sortedMonths = Object.keys(monthlyData).sort((a, b) => {
        return new Date(a) - new Date(b);
    });
    
    const ctx = document.getElementById('timelineChart')?.getContext('2d');
    if (!ctx) return;
    
    new Chart(ctx, {
        type: 'line',
        data: {
            labels: sortedMonths,
            datasets: [{
                label: 'Monthly Collection (ETB)',
                data: sortedMonths.map(m => monthlyData[m]),
                borderColor: '#3b82f6',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });
}