$(document).ready(function() {
    // === State Management ===
    let expenses = [
        { id: 1, title: 'Internet Bill', amount: 50.00, date: '2025-01-15' },
        { id: 2, title: 'New Keyboard', amount: 120.00, date: '2025-02-10' },
        { id: 3, title: 'Gym Membership', amount: 45.00, date: '2025-03-05' },
        { id: 4, title: 'Streaming Service', amount: 15.99, date: '2026-01-20' },
        { id: 5, title: 'Groceries', amount: 85.50, date: '2026-03-12' },
        { id: 6, title: 'Car Repair', amount: 350.00, date: '2026-03-18' }
    ];

    let monthlyChart = null;

    // === Initialization ===
    init();

    function init() {
        populateYearFilter();
        renderDashboard();
        initChart();
    }

    // === Core Functions ===

    function populateYearFilter() {
        const expenseYears = [...new Set(expenses.map(exp => new Date(exp.date).getFullYear()))];
        const currentYear = new Date().getFullYear();
        
        // Include a standard range of years (e.g., 2020 to 2027) plus any years with data
        let yearSet = new Set([2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027, currentYear]);
        expenseYears.forEach(y => yearSet.add(y));
        
        const sortedYears = [...yearSet].sort((a, b) => b - a);

        const $filter = $('#year-filter');
        const selectedYear = $filter.val() || currentYear;
        
        $filter.empty();
        sortedYears.forEach(year => {
            $filter.append(`<option value="${year}" ${year == selectedYear ? 'selected' : ''}>${year}</option>`);
        });
    }

    function renderDashboard() {
        const selectedYear = parseInt($('#year-filter').val());
        const filteredExpenses = expenses.filter(exp => new Date(exp.date).getFullYear() === selectedYear);
        
        renderExpenseList(filteredExpenses);
        updateStats(filteredExpenses);
        updateChartData(selectedYear);
    }

    function renderExpenseList(filteredExpenses) {
        const $list = $('#expense-list');
        const $emptyMsg = $('#empty-msg');

        $list.empty();

        if (filteredExpenses.length === 0) {
            $emptyMsg.removeClass('d-none');
            return;
        }

        $emptyMsg.addClass('d-none');

        // Sort by date descending
        filteredExpenses.sort((a, b) => new Date(b.date) - new Date(a.date));

        filteredExpenses.forEach(exp => {
            const dateObj = new Date(exp.date);
            const formattedDate = dateObj.toLocaleDateString('en-US', { 
                month: 'short', 
                day: 'numeric', 
                year: 'numeric' 
            });

            const listItem = `
                <li class="list-group-item d-flex justify-content-between align-items-center expense-item">
                    <div>
                        <div class="expense-title text-white">${exp.title}</div>
                        <div class="expense-date text-secondary">
                             <i class="far fa-calendar-alt me-1"></i> ${formattedDate}
                        </div>
                    </div>
                    <div class="expense-amount text-primary">$${parseFloat(exp.amount).toFixed(2)}</div>
                </li>
            `;
            $list.append(listItem);
        });
    }

    function updateStats(filteredExpenses) {
        const total = filteredExpenses.reduce((sum, exp) => sum + parseFloat(exp.amount), 0);
        const monthsCount = new Set(filteredExpenses.map(exp => new Date(exp.date).getMonth())).size || 1;
        
        // Calculate monthly buckets for peak
        const monthlyTotals = Array(12).fill(0);
        filteredExpenses.forEach(exp => {
            monthlyTotals[new Date(exp.date).getMonth()] += parseFloat(exp.amount);
        });
        
        const peak = Math.max(...monthlyTotals);
        const avg = total / 12; // Average over the year

        $('#stat-total').text(`$${total.toLocaleString(undefined, {minimumFractionDigits: 2})}`);
        $('#stat-peak').text(`$${peak.toLocaleString(undefined, {minimumFractionDigits: 2})}`);
        $('#stat-avg').text(`$${avg.toLocaleString(undefined, {minimumFractionDigits: 2})}`);
    }

    // === Charting Logic ===

    function initChart() {
        const ctx = document.getElementById('monthlyChart').getContext('2d');
        
        const gradient = ctx.createLinearGradient(0, 0, 0, 400);
        gradient.addColorStop(0, 'rgba(59, 130, 246, 0.4)');
        gradient.addColorStop(1, 'rgba(59, 130, 246, 0)');

        monthlyChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
                datasets: [{
                    label: 'Monthly Total ($)',
                    data: Array(12).fill(0),
                    backgroundColor: gradient,
                    borderColor: '#3b82f6',
                    borderWidth: 2,
                    borderRadius: 8,
                    maxBarThickness: 40
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: '#1e293b',
                        titleColor: '#94a3b8',
                        bodyColor: '#fff',
                        padding: 12,
                        cornerRadius: 8,
                        displayColors: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        grid: { color: 'rgba(255, 255, 255, 0.05)', drawBorder: false },
                        ticks: { color: '#64748b', font: { family: 'Inter' } }
                    },
                    x: {
                        grid: { display: false },
                        ticks: { color: '#64748b', font: { family: 'Inter' } }
                    }
                }
            }
        });
        
        const selectedYear = parseInt($('#year-filter').val());
        updateChartData(selectedYear);
    }

    function updateChartData(year) {
        if (!monthlyChart) return;

        const monthlyTotals = Array(12).fill(0);
        expenses.filter(exp => new Date(exp.date).getFullYear() === year)
                .forEach(exp => {
                    monthlyTotals[new Date(exp.date).getMonth()] += parseFloat(exp.amount);
                });

        monthlyChart.data.datasets[0].data = monthlyTotals;
        monthlyChart.update();
    }

    // === Event Handlers ===

    $('#expense-form').on('submit', function(e) {
        e.preventDefault();

        const title = $('#expense-title').val().trim();
        const amount = parseFloat($('#expense-amount').val());
        const date = $('#expense-date').val();

        if (!title || isNaN(amount) || !date) {
            alert('Please fill all fields correctly.');
            return;
        }

        const newExpense = {
            id: Date.now(),
            title,
            amount,
            date
        };

        expenses.push(newExpense);
        
        // Reset form
        this.reset();
        
        // Toast/Feedback (Simple)
        const $submitBtn = $('#btn-submit');
        const oldHtml = $submitBtn.html();
        $submitBtn.html('<i class="fas fa-check"></i>').removeClass('btn-primary').addClass('btn-success');
        
        setTimeout(() => {
            $submitBtn.html(oldHtml).removeClass('btn-success').addClass('btn-primary');
        }, 1500);

        // Refresh UI
        populateYearFilter();
        renderDashboard();
    });

    $('#year-filter').on('change', function() {
        renderDashboard();
    });
});
