// ============== PARENT PORTAL FUNCTIONS ==============
console.log("🔍 DEBUG: parent.js loaded - Version with debug");

// Initialize parent dashboard
document.addEventListener('DOMContentLoaded', function() {
    console.log("🔍 DEBUG: DOMContentLoaded fired");
    
    const token = localStorage.getItem('access_token');
    console.log("🔍 DEBUG: Token exists:", token ? "Yes" : "No");
    
    if (!token) {
        console.log("🔍 DEBUG: No token, redirecting to login");
        window.location.href = 'login.html';
        return;
    }
    
    const user = getCurrentUser();
    console.log("🔍 DEBUG: User from getCurrentUser():", user);
    
    if (!user) {
        console.log("🔍 DEBUG: No user object, redirecting to login");
        window.location.href = 'login.html';
        return;
    }
    
    console.log("🔍 DEBUG: User role:", user.role);
    
    if (user.role !== 'parent') {
        console.log("🔍 DEBUG: Not a parent, redirecting to index");
        window.location.href = 'index.html';
        return;
    }
    
    console.log("🔍 DEBUG: Updating parentInfo element");
    const parentInfoEl = document.getElementById('parentInfo');
    if (parentInfoEl) {
        parentInfoEl.innerHTML = 
            `${user.full_name}<br><span class="badge bg-light text-dark">Parent</span>`;
        console.log("🔍 DEBUG: parentInfo updated successfully");
    } else {
        console.log("🔍 DEBUG: parentInfo element not found!");
    }
    
    console.log("🔍 DEBUG: Calling showParentSection('dashboard')");
    showParentSection('dashboard');
});

// Parent navigation
function showParentSection(section) {
    console.log(`🔍 DEBUG: showParentSection called with section: ${section}`);
    
    // Update active nav
    document.querySelectorAll('.parent-sidebar a').forEach(a => a.classList.remove('active'));
    const navElement = document.getElementById(`parent-nav-${section}`);
    if (navElement) {
        navElement.classList.add('active');
        console.log(`🔍 DEBUG: Activated nav for ${section}`);
    } else {
        console.log(`🔍 DEBUG: Nav element for ${section} not found!`);
    }
    
    // Load section
    if (section === 'dashboard') {
        console.log("🔍 DEBUG: Loading dashboard");
        loadParentDashboard();
    }
    if (section === 'children') {
        console.log("🔍 DEBUG: Loading children");
        loadMyChildren();
    }
    if (section === 'payments') {
        console.log("🔍 DEBUG: Loading payments");
        loadParentPayments();
    }
    if (section === 'reports') {
        console.log("🔍 DEBUG: Loading reports");
        loadParentReports();
    }
}

// ============== PARENT DASHBOARD ==============
async function loadParentDashboard() {
    console.log("🔍 DEBUG: loadParentDashboard started");
    
    try {
        const user = getCurrentUser();
        console.log("🔍 DEBUG: Current user in dashboard:", user);
        
        console.log("🔍 DEBUG: Fetching children from API...");
        const response = await axios.get(`${API_BASE}/parents/children`, getAuthHeaders());
        console.log("🔍 DEBUG: API Response status:", response.status);
        console.log("🔍 DEBUG: API Response data:", response.data);
        
        const children = response.data;
        console.log("🔍 DEBUG: Children count:", children.length);
        
        const contentEl = document.getElementById('parentContent');
        if (!contentEl) {
            console.log("🔍 DEBUG: parentContent element not found!");
            return;
        }
        
        if (children.length === 0) {
            console.log("🔍 DEBUG: No children found - showing empty state");
            contentEl.innerHTML = `
                <h2 class="fw-bold mb-4">👋 Welcome, ${user.full_name}</h2>
                <div class="alert alert-info">
                    <i class="fas fa-info-circle me-2"></i>
                    You don't have any children linked to your account yet. Please contact the school administrator.
                </div>
            `;
            return;
        }
        
        // Calculate totals
        let totalPaid = 0;
        let totalBalance = 0;
        children.forEach(child => {
            totalPaid += (5000 - child.current_balance);
            totalBalance += child.current_balance;
        });
        console.log("🔍 DEBUG: Totals - Paid:", totalPaid, "Balance:", totalBalance);
        
        let html = `
            <h2 class="fw-bold mb-4">👋 Welcome, ${user.full_name}</h2>
            
            <div class="row mb-4">
                <div class="col-md-4">
                    <div class="card bg-primary text-white">
                        <div class="card-body">
                            <h5>My Children</h5>
                            <h2>${children.length}</h2>
                        </div>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="card bg-success text-white">
                        <div class="card-body">
                            <h5>Total Paid</h5>
                            <h2>${totalPaid.toFixed(0)} ETB</h2>
                        </div>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="card bg-warning text-white">
                        <div class="card-body">
                            <h5>Outstanding</h5>
                            <h2>${totalBalance.toFixed(0)} ETB</h2>
                        </div>
                    </div>
                </div>
            </div>
            
            <h4 class="mb-3">👶 My Children</h4>
            <div class="row" id="childrenCards">
                ${children.map(child => {
                    console.log(`🔍 DEBUG: Rendering child: ${child.full_name}`);
                    return `
                    <div class="col-md-6">
                        <div class="card child-card">
                            <div class="card-body">
                                <div class="d-flex justify-content-between align-items-start">
                                    <div>
                                        <h4 class="fw-bold">${child.full_name}</h4>
                                        <p class="text-muted">${child.grade || 'Grade not set'}</p>
                                    </div>
                                    <span class="badge ${child.current_balance > 3000 ? 'bg-danger' : child.current_balance > 0 ? 'bg-warning' : 'bg-success'}" style="font-size: 0.9rem; padding: 8px;">
                                        Balance: ${child.current_balance} ETB
                                    </span>
                                </div>
                                
                                <div class="row mt-3">
                                    <div class="col-6">
                                        <button class="btn btn-outline-primary w-100" onclick="viewChildDetails(${child.id})">
                                            <i class="fas fa-eye"></i> View Details
                                        </button>
                                    </div>
                                    <div class="col-6">
                                        <button class="btn btn-outline-success w-100" onclick="makeChildPayment(${child.id}, '${child.full_name}')">
                                            <i class="fas fa-credit-card"></i> Pay Fees
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                `}).join('')}
            </div>
        `;
        
        console.log("🔍 DEBUG: Updating parentContent innerHTML");
        contentEl.innerHTML = html;
        console.log("🔍 DEBUG: Dashboard loaded successfully");
        
    } catch (error) {
        console.error('🔍 DEBUG ERROR in loadParentDashboard:', error);
        console.error('🔍 DEBUG Error details:', error.message);
        if (error.response) {
            console.error('🔍 DEBUG Error response:', error.response.data);
            console.error('🔍 DEBUG Error status:', error.response.status);
        }
        
        const contentEl = document.getElementById('parentContent');
        if (contentEl) {
            contentEl.innerHTML = `
                <div class="alert alert-danger">
                    <h5>Error Loading Dashboard</h5>
                    <p>${error.message}</p>
                    <p>Status: ${error.response ? error.response.status : 'Network error'}</p>
                    <p>Check console for details (F12)</p>
                    <button class="btn btn-sm btn-primary mt-2" onclick="loadParentDashboard()">
                        <i class="fas fa-sync"></i> Retry
                    </button>
                </div>
            `;
        }
    }
}

// ============== MY CHILDREN ==============
async function loadMyChildren() {
    console.log("🔍 DEBUG: loadMyChildren started");
    try {
        const response = await axios.get(`${API_BASE}/parents/children`, getAuthHeaders());
        const children = response.data;
        
        let html = `
            <h2 class="fw-bold mb-4">👶 My Children</h2>
            <div class="row">
                ${children.map(child => `
                    <div class="col-md-6 mb-4">
                        <div class="card">
                            <div class="card-header bg-primary text-white">
                                <h5 class="mb-0">${child.full_name}</h5>
                            </div>
                            <div class="card-body">
                                <p><strong>Grade:</strong> ${child.grade || 'Not set'}</p>
                                <p><strong>Balance:</strong> ${child.current_balance} ETB</p>
                                <p><strong>Status:</strong> 
                                    ${child.current_balance < 1000 ? 
                                        '<span class="badge bg-success">Paid</span>' : 
                                        '<span class="badge bg-warning">Pending</span>'}
                                </p>
                                <div class="d-flex gap-2">
                                    <button class="btn btn-sm btn-info" onclick="viewChildDetails(${child.id})">
                                        View Details
                                    </button>
                                    <button class="btn btn-sm btn-success" onclick="makeChildPayment(${child.id}, '${child.full_name}')">
                                        Pay Fees
                                    </button>
                                    <button class="btn btn-sm btn-primary" onclick="viewChildReportCard(${child.id})">
                                        Report Card
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
        
        document.getElementById('parentContent').innerHTML = html;
        
    } catch (error) {
        console.error('Error loading children:', error);
        alert('Error loading children');
    }
}

// ============== VIEW CHILD DETAILS ==============
async function viewChildDetails(studentId) {
    console.log("🔍 DEBUG: viewChildDetails started for student:", studentId);
    try {
        const response = await axios.get(`${API_BASE}/students/${studentId}`, getAuthHeaders());
        const student = response.data;
        
        // Get attendance
        const attendanceResponse = await axios.get(`${API_BASE}/attendance/student/${studentId}`, getAuthHeaders());
        const attendance = attendanceResponse.data;
        
        // Get marks
        const marksResponse = await axios.get(`${API_BASE}/marks/?student_id=${studentId}`, getAuthHeaders());
        const marks = marksResponse.data;
        
        // Get payments
        const paymentsResponse = await axios.get(`${API_BASE}/students/${studentId}/payments`, getAuthHeaders());
        const payments = paymentsResponse.data;
        
        let html = `
            <div class="d-flex justify-content-between align-items-center mb-4">
                <h2 class="fw-bold">${student.full_name}</h2>
                <button class="btn btn-outline-secondary" onclick="loadMyChildren()">
                    <i class="fas fa-arrow-left me-2"></i>Back
                </button>
            </div>
            
            <div class="row">
                <div class="col-md-4 mb-3">
                    <div class="card">
                        <div class="card-header bg-info text-white">
                            <h6 class="mb-0">Student Info</h6>
                        </div>
                        <div class="card-body">
                            <p><strong>Grade:</strong> ${student.grade || 'N/A'}</p>
                            <p><strong>Balance:</strong> ${student.current_balance} ETB</p>
                            <p><strong>Status:</strong> 
                                ${student.current_balance < 1000 ? 
                                    '<span class="badge bg-success">Paid</span>' : 
                                    '<span class="badge bg-warning">Pending</span>'}
                            </p>
                        </div>
                    </div>
                </div>
                
                <div class="col-md-8 mb-3">
                    <div class="card">
                        <div class="card-header bg-success text-white">
                            <h6 class="mb-0">Recent Payments</h6>
                        </div>
                        <div class="card-body">
                            <table class="table table-sm">
                                <thead>
                                    <tr>
                                        <th>Date</th>
                                        <th>Amount</th>
                                        <th>Receipt</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${payments.slice(0, 5).map(p => `
                                        <tr>
                                            <td>${new Date(p.payment_date).toLocaleDateString()}</td>
                                            <td>${p.amount} ETB</td>
                                            <td>
                                                <button class="btn btn-sm btn-info" onclick="viewReceipt(${p.id})">
                                                    View
                                                </button>
                                            </td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="row">
                <div class="col-md-6 mb-3">
                    <div class="card">
                        <div class="card-header bg-warning">
                            <h6 class="mb-0">Attendance</h6>
                        </div>
                        <div class="card-body">
                            <div class="table-responsive">
                                <table class="table table-sm">
                                    <thead>
                                        <tr>
                                            <th>Date</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${attendance.slice(0, 10).map(a => `
                                            <tr>
                                                <td>${a.date}</td>
                                                <td>
                                                    ${a.status === 'present' ? '<span class="badge bg-success">Present</span>' : 
                                                      a.status === 'absent' ? '<span class="badge bg-danger">Absent</span>' :
                                                      a.status === 'late' ? '<span class="badge bg-warning">Late</span>' :
                                                      '<span class="badge bg-info">Excused</span>'}
                                                </td>
                                            </tr>
                                        `).join('')}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="col-md-6 mb-3">
                    <div class="card">
                        <div class="card-header bg-primary text-white">
                            <h6 class="mb-0">Recent Marks</h6>
                        </div>
                        <div class="card-body">
                            <table class="table table-sm">
                                <thead>
                                    <tr>
                                        <th>Subject</th>
                                        <th>Term</th>
                                        <th>Total</th>
                                        <th>Grade</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${marks.slice(0, 10).map(m => `
                                        <tr>
                                            <td>${m.subject_name}</td>
                                            <td>Term ${m.term}</td>
                                            <td>${m.total}</td>
                                            <td>${m.grade}</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.getElementById('parentContent').innerHTML = html;
        
    } catch (error) {
        console.error('Error loading child details:', error);
        alert('Error loading child details');
    }
}

// ============== MAKE PAYMENT FOR CHILD ==============
function makeChildPayment(studentId, studentName) {
    console.log("🔍 DEBUG: makeChildPayment for student:", studentId, studentName);
    document.getElementById('parentContent').innerHTML = `
        <div class="d-flex justify-content-between align-items-center mb-4">
            <h2 class="fw-bold">💳 Make Payment for ${studentName}</h2>
            <button class="btn btn-outline-secondary" onclick="loadMyChildren()">
                <i class="fas fa-arrow-left me-2"></i>Back
            </button>
        </div>
        
        <div class="row">
            <div class="col-md-6">
                <div class="card">
                    <div class="card-body">
                        <form onsubmit="processParentPayment(event, ${studentId})">
                            <div class="mb-3">
                                <label class="form-label">Student ID</label>
                                <input type="number" class="form-control" value="${studentId}" readonly>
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
                                    <option value="cash">Cash (Pay at School)</option>
                                    <option value="telebirr">Telebirr</option>
                                    <option value="bank_transfer">Bank Transfer</option>
                                </select>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">Notes</label>
                                <textarea id="paymentNotes" class="form-control" rows="2"></textarea>
                            </div>
                            <button type="submit" class="btn btn-primary">Process Payment</button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// ============== PROCESS PARENT PAYMENT ==============
async function processParentPayment(event, studentId) {
    event.preventDefault();
    console.log("🔍 DEBUG: processParentPayment for student:", studentId);
    
    const paymentData = {
        student_id: studentId,
        amount: parseFloat(document.getElementById('paymentAmount').value),
        payment_method: document.getElementById('paymentMethod').value,
        notes: document.getElementById('paymentNotes').value,
        recorded_by: 'parent'
    };
    
    try {
        const response = await axios.post(`${API_BASE}/payments/`, paymentData, getAuthHeaders());
        showReceipt(response.data);
        alert('✅ Payment recorded successfully!');
    } catch (error) {
        alert('❌ Error processing payment: ' + error.message);
    }
}

// ============== VIEW REPORT CARD ==============
function viewChildReportCard(studentId) {
    console.log("🔍 DEBUG: viewChildReportCard for student:", studentId);
    window.open(`report-card.html?student_id=${studentId}&term=1`, '_blank');
}

// ============== PARENT PAYMENTS HISTORY ==============
async function loadParentPayments() {
    console.log("🔍 DEBUG: loadParentPayments started");
    try {
        const childrenResponse = await axios.get(`${API_BASE}/parents/children`, getAuthHeaders());
        const children = childrenResponse.data;
        
        let allPayments = [];
        for (const child of children) {
            const paymentsResponse = await axios.get(`${API_BASE}/students/${child.id}/payments`, getAuthHeaders());
            allPayments = [...allPayments, ...paymentsResponse.data.map(p => ({
                ...p,
                child_name: child.full_name
            }))];
        }
        
        // Sort by date descending
        allPayments.sort((a, b) => new Date(b.payment_date) - new Date(a.payment_date));
        
        let html = `
            <h2 class="fw-bold mb-4">📋 Payment History</h2>
            
            <div class="card">
                <div class="card-body">
                    <div class="table-responsive">
                        <table class="table table-hover">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Child</th>
                                    <th>Receipt</th>
                                    <th>Amount</th>
                                    <th>Method</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${allPayments.map(p => `
                                    <tr>
                                        <td>${new Date(p.payment_date).toLocaleDateString()}</td>
                                        <td>${p.child_name}</td>
                                        <td><code>${p.receipt_number}</code></td>
                                        <td class="fw-bold">${p.amount} ETB</td>
                                        <td>${p.payment_method}</td>
                                        <td><span class="badge bg-success">${p.status}</span></td>
                                        <td>
                                            <button class="btn btn-sm btn-info" onclick="viewReceipt(${p.id})">
                                                View Receipt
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
        
        document.getElementById('parentContent').innerHTML = html;
        
    } catch (error) {
        console.error('Error loading payments:', error);
        alert('Error loading payments');
    }
}

// ============== PARENT REPORTS ==============
async function loadParentReports() {
    console.log("🔍 DEBUG: loadParentReports started");
    try {
        const childrenResponse = await axios.get(`${API_BASE}/parents/children`, getAuthHeaders());
        const children = childrenResponse.data;
        
        let html = `
            <h2 class="fw-bold mb-4">📊 Reports</h2>
            
            <div class="row">
                ${children.map(child => `
                    <div class="col-md-6 mb-4">
                        <div class="card">
                            <div class="card-header bg-primary text-white">
                                <h5 class="mb-0">${child.full_name}</h5>
                            </div>
                            <div class="card-body">
                                <p><strong>Grade:</strong> ${child.grade || 'N/A'}</p>
                                <p><strong>Balance:</strong> ${child.current_balance} ETB</p>
                                <div class="d-grid gap-2">
                                    <button class="btn btn-outline-primary" onclick="viewChildReportCard(${child.id})">
                                        <i class="fas fa-file-alt me-2"></i>View Report Card
                                    </button>
                                    <button class="btn btn-outline-success" onclick="viewAttendanceReport(${child.id})">
                                        <i class="fas fa-calendar-check me-2"></i>Attendance Report
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
        
        document.getElementById('parentContent').innerHTML = html;
        
    } catch (error) {
        console.error('Error loading reports:', error);
        alert('Error loading reports');
    }
}

// ============== VIEW RECEIPT ==============
async function viewReceipt(paymentId) {
    console.log("🔍 DEBUG: viewReceipt for payment:", paymentId);
    try {
        const response = await axios.get(`${API_BASE}/payments/${paymentId}`, getAuthHeaders());
        const payment = response.data;
        
        const receipt = `
            <div class="receipt p-4">
                <div class="text-center mb-4">
                    <h3>🏫 Ethio School</h3>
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
        
    } catch (error) {
        alert('Error loading receipt: ' + error.message);
    }
}

function printReceipt() {
    console.log("🔍 DEBUG: printReceipt called");
    const receiptContent = document.getElementById('receiptContent').innerHTML;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html>
            <head>
                <title>Payment Receipt</title>
                <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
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