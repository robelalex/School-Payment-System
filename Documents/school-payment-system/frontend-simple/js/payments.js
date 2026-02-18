// ============== PAYMENT FUNCTIONS ==============

async function loadPaymentStatus() {
    try {
        const students = await axios.get(`${API_BASE}/students/`);
        const payments = await axios.get(`${API_BASE}/payments/`);
        
        // Group by grade
        const gradeStats = {};
        GRADES.forEach(g => gradeStats[g] = { 
            total: 0, 
            paid: 0, 
            pending: 0,
            collected: 0,
            expected: 0
        });
        
        students.data.forEach(s => {
            const grade = s.grade || 'Grade 1';
            if (gradeStats[grade]) {
                gradeStats[grade].total++;
                gradeStats[grade].expected += 5000; // Assuming 5000 ETB fee
                if (s.current_balance < 1000) {
                    gradeStats[grade].paid++;
                    gradeStats[grade].collected += (5000 - s.current_balance);
                } else {
                    gradeStats[grade].pending++;
                    gradeStats[grade].collected += (5000 - s.current_balance);
                }
            }
        });
        
        document.getElementById('content').innerHTML = getPaymentStatusHTML(gradeStats);
        
        // Create payment status chart
        setTimeout(() => {
            createPaymentStatusChart(gradeStats);
        }, 100);
        
    } catch (error) {
        alert('Error loading payment status: ' + error.message);
    }
}

function getPaymentStatusHTML(gradeStats) {
    return `
        <h2 class="fw-bold mb-4">💰 Payment Status by Class</h2>
        
        <div class="row mb-4">
            <div class="col-md-12">
                <div class="card">
                    <div class="card-body">
                        <div class="chart-container" style="height: 300px;">
                            <canvas id="paymentStatusChart"></canvas>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        
        <div class="card">
            <div class="card-header bg-transparent">
                <h5 class="fw-bold mb-0">Class Payment Summary</h5>
            </div>
            <div class="card-body">
                <div class="table-responsive">
                    <table class="table table-hover">
                        <thead>
                            <tr>
                                <th>Class</th>
                                <th>Students</th>
                                <th>Collected</th>
                                <th>Expected</th>
                                <th>Collection %</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${GRADES.map(grade => {
                                const stats = gradeStats[grade];
                                const rate = stats.expected ? ((stats.collected / stats.expected) * 100).toFixed(1) : 0;
                                return `
                                    <tr>
                                        <td><span class="grade-badge grade-${grade.split(' ')[1]}">${grade}</span></td>
                                        <td class="fw-bold">${stats.total || 0}</td>
                                        <td>${(stats.collected || 0).toFixed(0)} ETB</td>
                                        <td>${(stats.expected || 0).toFixed(0)} ETB</td>
                                        <td>
                                            <div class="d-flex align-items-center">
                                                <div class="progress" style="width: 100px; height: 8px;">
                                                    <div class="progress-bar ${rate > 80 ? 'bg-success' : rate > 50 ? 'bg-warning' : 'bg-danger'}" 
                                                         style="width: ${rate}%"></div>
                                                </div>
                                                <span class="ms-2 fw-bold">${rate}%</span>
                                            </div>
                                        </td>
                                        <td>
                                            ${rate > 80 ? '<span class="badge bg-success">Good</span>' : 
                                              rate > 50 ? '<span class="badge bg-warning">Average</span>' : 
                                              '<span class="badge bg-danger">Low</span>'}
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

function createPaymentStatusChart(gradeStats) {
    const ctx = document.getElementById('paymentStatusChart')?.getContext('2d');
    if (!ctx) return;
    
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: GRADES.map(g => g),
            datasets: [
                {
                    label: 'Collected (ETB)',
                    data: GRADES.map(g => gradeStats[g]?.collected || 0),
                    backgroundColor: '#10b981',
                    borderRadius: 8
                },
                {
                    label: 'Expected (ETB)',
                    data: GRADES.map(g => gradeStats[g]?.expected || 0),
                    backgroundColor: '#94a3b8',
                    borderRadius: 8
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'top' }
            }
        }
    });
}

// Make Payment function (from your original code)
function makePayment(studentId, studentName) {
    document.getElementById('content').innerHTML = `
        <h2 class="mb-4 fw-bold">💳 Make Payment for ${studentName}</h2>
        <div class="row">
            <div class="col-md-6">
                <div class="card">
                    <div class="card-body">
                        <form onsubmit="processPayment(event)">
                            <div class="mb-3">
                                <label class="form-label">Student ID</label>
                                <input type="number" id="paymentStudentId" class="form-control" value="${studentId}" readonly>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Student Name</label>
                                <input type="text" class="form-control" value="${studentName}" readonly>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Amount (ETB)</label>
                                <input type="number" id="paymentAmount" class="form-control" step="0.01" required>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Payment Method</label>
                                <select id="paymentMethod" class="form-control">
                                    <option value="cash">Cash</option>
                                    <option value="telebirr">Telebirr</option>
                                    <option value="bank_transfer">Bank Transfer</option>
                                </select>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Notes</label>
                                <textarea id="paymentNotes" class="form-control" rows="2"></textarea>
                            </div>
                            <button type="submit" class="btn btn-primary">Process Payment</button>
                            <button type="button" class="btn btn-secondary" onclick="loadAllStudents()">Cancel</button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    `;
}

async function processPayment(event) {
    event.preventDefault();
    
    const paymentData = {
        student_id: parseInt(document.getElementById('paymentStudentId').value),
        amount: parseFloat(document.getElementById('paymentAmount').value),
        payment_method: document.getElementById('paymentMethod').value,
        notes: document.getElementById('paymentNotes').value,
        recorded_by: 'admin'
    };
    
    try {
        const response = await axios.post(`${API_BASE}/payments/`, paymentData);
        showReceipt(response.data);
        alert('✅ Payment recorded successfully!');
    } catch (error) {
        alert('❌ Error processing payment: ' + error.message);
    }
}

function showReceipt(payment) {
    const receipt = `
        <div class="receipt p-4">
            <div class="text-center mb-4">
                <h3>🏫 School Payment System</h3>
                <p>Payment Receipt</p>
            </div>
            <div class="row">
                <div class="col-6">
                    <p><strong>Receipt No:</strong> ${payment.receipt_number}</p>
                    <p><strong>Date:</strong> ${new Date(payment.payment_date).toLocaleDateString()}</p>
                    <p><strong>Student:</strong> ${payment.student_name}</p>
                </div>
                <div class="col-6">
                    <p><strong>Amount:</strong> ${payment.amount} ETB</p>
                    <p><strong>Method:</strong> ${payment.payment_method}</p>
                    <p><strong>Status:</strong> <span class="badge bg-success">${payment.status}</span></p>
                </div>
            </div>
            <hr>
            <p><strong>Transaction ID:</strong> ${payment.transaction_id}</p>
            <p><strong>Notes:</strong> ${payment.notes || '-'}</p>
            <div class="text-center mt-4">
                <p class="text-muted">Thank you for your payment!</p>
            </div>
        </div>
    `;
    
    document.getElementById('receiptContent').innerHTML = receipt;
    new bootstrap.Modal(document.getElementById('receiptModal')).show();
}

function printReceipt() {
    const receiptContent = document.getElementById('receiptContent').innerHTML;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html>
            <head>
                <title>Payment Receipt</title>
                <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
                <style>
                    body { padding: 20px; }
                    .receipt { max-width: 800px; margin: 0 auto; }
                </style>
            </head>
            <body>
                ${receiptContent}
                <script>
                    window.onload = function() { window.print(); window.close(); }
                <\/script>
            </body>
        </html>
    `);
    printWindow.document.close();
}