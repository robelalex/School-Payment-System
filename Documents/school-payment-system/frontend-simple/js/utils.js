// ============== UTILITY FUNCTIONS ==============

function createClassChart(classStats) {
    const ctx = document.getElementById('classChart')?.getContext('2d');
    if (!ctx) return;
    
    if (classDistributionChart) classDistributionChart.destroy();
    
    classDistributionChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: GRADES.map(g => g),
            datasets: [{
                label: 'Number of Students',
                data: GRADES.map(g => classStats[g]?.total || 0),
                backgroundColor: GRADES.map((_, i) => {
                    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#ec4899', '#14b8a6', '#6b7280'];
                    return colors[i];
                }),
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            }
        }
    });
}

function createPaymentChart(classStats) {
    const ctx = document.getElementById('paymentChart')?.getContext('2d');
    if (!ctx) return;
    
    if (paymentStatusChart) paymentStatusChart.destroy();
    
    paymentStatusChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Fully Paid', 'Partially Paid', 'Not Paid'],
            datasets: [{
                data: [
                    GRADES.reduce((sum, g) => sum + (classStats[g]?.paid || 0), 0),
                    GRADES.reduce((sum, g) => sum + (classStats[g]?.pending || 0), 0),
                    0
                ],
                backgroundColor: ['#10b981', '#f59e0b', '#ef4444']
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });
}

function viewStudent(id) {
    alert(`View student ${id} - Coming soon with full profile`);
}

function filterByGrade(grade) {
    loadAllStudents(); // In real implementation, filter the table
}

function loadSettings() {
    document.getElementById('content').innerHTML = `
        <h2 class="fw-bold mb-4">⚙️ Settings</h2>
        <div class="card">
            <div class="card-body">
                <p class="text-muted">School settings and configuration coming soon...</p>
            </div>
        </div>
    `;
}