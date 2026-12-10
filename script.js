const form = document.getElementById("transaction-form");

const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

const balanceElement = document.getElementById("balance");
const incomeElement = document.getElementById("income");
const expenseElement = document.getElementById("expense");
const transactionList = document.getElementById("transaction-list");

// Load saved transactions
let transactions = JSON.parse(
    localStorage.getItem("financeTransactions") || "[]"
);

// Set today's date
dateInput.value = new Date().toISOString().split("T")[0];

// Currency formatter
function formatCurrency(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR"
    }).format(amount);
}

// Save transactions
function saveTransactions() {
    localStorage.setItem(
        "financeTransactions",
        JSON.stringify(transactions)
    );
}

// Update dashboard
function updateDashboard() {

    let totalIncome = 0;
    let totalExpense = 0;

    transactions.forEach(transaction => {

        if (transaction.type === "income") {
            totalIncome += transaction.amount;
        } else {
            totalExpense += transaction.amount;
        }

    });

    const balance = totalIncome - totalExpense;

    balanceElement.textContent = formatCurrency(balance);
    incomeElement.textContent = formatCurrency(totalIncome);
    expenseElement.textContent = formatCurrency(totalExpense);

}

// Display transactions
function displayTransactions() {

    transactionList.replaceChildren();

    if (transactions.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 6;
        cell.textContent = "No transactions yet. Add your first transaction!";

        row.appendChild(cell);
        transactionList.appendChild(row);
        return;
    }

    transactions.forEach(transaction => {

        const row = document.createElement("tr");

        const description = document.createElement("td");
        description.textContent = transaction.description;

        const category = document.createElement("td");
        category.textContent = transaction.category;

        const date = document.createElement("td");
        date.textContent = transaction.date;

        const type = document.createElement("td");
        type.textContent = transaction.type;

        const amount = document.createElement("td");
        amount.textContent = formatCurrency(transaction.amount);
        amount.className = transaction.type === "income"
            ? "income-text"
            : "expense-text";

        const action = document.createElement("td");

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";

        deleteButton.addEventListener("click", () => {
            deleteTransaction(transaction.id);
        });

        action.appendChild(deleteButton);

        row.append(
            description,
            category,
            date,
            type,
            amount,
            action
        );

        transactionList.appendChild(row);

    });

}

// Add transaction
form.addEventListener("submit", function(event) {

    event.preventDefault();

    const description = descriptionInput.value.trim();
    const amount = Number(amountInput.value);
    const type = typeInput.value;
    const category = categoryInput.value;
    const date = dateInput.value;

    if (!description || !Number.isFinite(amount) ||
        amount <= 0 || !date) {

        alert("Please enter valid transaction details.");
        return;
    }

    const transaction = {
        id: Date.now().toString() +
            Math.random().toString(36).slice(2),
        description: description,
        amount: amount,
        type: type,
        category: category,
        date: date
    };

    transactions.push(transaction);

    saveTransactions();
    updateDashboard();
    displayTransactions();

    form.reset();

    // Set today's date again
    dateInput.value = new Date().toISOString().split("T")[0];

});

// Delete transaction
function deleteTransaction(id) {

    if (!confirm("Are you sure you want to delete this transaction?")) {
        return;
    }

    transactions = transactions.filter(
        transaction => transaction.id !== id
    );

    saveTransactions();
    updateDashboard();
    displayTransactions();

}

// Initial dashboard loading
updateDashboard();
displayTransactions();

// =====================================
// 1. EXPENSE CHARTS
// =====================================

let expenseChart;
let monthlyChart;

function updateCharts() {

    // Calculate category-wise expenses
    const categories = {};

    transactions
        .filter(t => t.type === "expense")
        .forEach(t => {
            categories[t.category] =
                (categories[t.category] || 0) + t.amount;
        });

    const categoryLabels = Object.keys(categories);
    const categoryValues = Object.values(categories);

    if (expenseChart) {
        expenseChart.destroy();
    }

    expenseChart = new Chart(
        document.getElementById("expenseChart"),
        {
            type: "pie",
            data: {
                labels: categoryLabels,
                datasets: [{
                    data: categoryValues,
                    backgroundColor: [
                        "#2563eb",
                        "#16a34a",
                        "#f59e0b",
                        "#dc2626",
                        "#9333ea",
                        "#0891b2",
                        "#64748b"
                    ]
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: "bottom"
                    }
                }
            }
        }
    );

    // Last six months
    const labels = [];
    const incomeData = [];
    const expenseData = [];

    const now = new Date();

    for (let i = 5; i >= 0; i--) {

        const monthDate = new Date(
            now.getFullYear(),
            now.getMonth() - i,
            1
        );

        const year = monthDate.getFullYear();
        const month = String(
            monthDate.getMonth() + 1
        ).padStart(2, "0");

        const monthKey = `${year}-${month}`;

        labels.push(
            monthDate.toLocaleString("en-IN", {
                month: "short",
                year: "2-digit"
            })
        );

        let income = 0;
        let expense = 0;

        transactions.forEach(t => {

            if (!t.date.startsWith(monthKey)) return;

            if (t.type === "income") {
                income += t.amount;
            } else {
                expense += t.amount;
            }

        });

        incomeData.push(income);
        expenseData.push(expense);
    }

    if (monthlyChart) {
        monthlyChart.destroy();
    }

    monthlyChart = new Chart(
        document.getElementById("monthlyChart"),
        {
            type: "bar",
            data: {
                labels: labels,
                datasets: [
                    {
                        label: "Income",
                        data: incomeData,
                        backgroundColor: "#16a34a"
                    },
                    {
                        label: "Expenses",
                        data: expenseData,
                        backgroundColor: "#dc2626"
                    }
                ]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        }
    );
}


// =====================================
// 2. MONTHLY BUDGET MANAGEMENT
// =====================================

const budgetInput =
    document.getElementById("budgetAmount");

const budgetDisplay =
    document.getElementById("budgetDisplay");

const spentDisplay =
    document.getElementById("spentDisplay");

const remainingDisplay =
    document.getElementById("remainingDisplay");

const budgetProgress =
    document.getElementById("budgetProgress");

const budgetMessage =
    document.getElementById("budgetMessage");

const budgetButton =
    document.getElementById("setBudget");

const currentMonth = new Date()
    .toISOString()
    .slice(0, 7);

const budgetKey = "monthlyBudget_" + currentMonth;

let monthlyBudget = Number(
    localStorage.getItem(budgetKey) || 0
);

budgetInput.value = monthlyBudget || "";

budgetButton.addEventListener("click", function() {

    const value = Number(budgetInput.value);

    if (!Number.isFinite(value) || value <= 0) {
        alert("Enter a valid budget amount.");
        return;
    }

    monthlyBudget = value;

    localStorage.setItem(
        budgetKey,
        monthlyBudget
    );

    updateBudget();

});

function updateBudget() {

    let monthlySpent = 0;

    transactions.forEach(t => {

        if (
            t.type === "expense" &&
            t.date.startsWith(currentMonth)
        ) {
            monthlySpent += t.amount;
        }

    });

    const remaining = monthlyBudget - monthlySpent;

    budgetDisplay.textContent =
        formatCurrency(monthlyBudget);

    spentDisplay.textContent =
        formatCurrency(monthlySpent);

    remainingDisplay.textContent =
        formatCurrency(remaining);

    const percentage = monthlyBudget > 0
        ? (monthlySpent / monthlyBudget) * 100
        : 0;

    budgetProgress.style.width =
        Math.min(percentage, 100) + "%";

    if (percentage >= 100) {

        budgetProgress.style.background = "#dc2626";

        budgetMessage.textContent =
            "Warning! You have exceeded your monthly budget.";

    } else if (percentage >= 80) {

        budgetProgress.style.background = "#f59e0b";

        budgetMessage.textContent =
            "Careful! You are approaching your budget limit.";

    } else {

        budgetProgress.style.background = "#16a34a";

        budgetMessage.textContent =
            "Good job! You are within your budget.";

    }

    if (monthlyBudget === 0) {
        budgetMessage.textContent =
            "Set your monthly budget to get started.";
    }

}


// =====================================
// 3. DOWNLOAD CSV REPORT
// =====================================

document.getElementById("downloadReport")
    .addEventListener("click", function() {

        if (transactions.length === 0) {
            alert("No transactions available to download.");
            return;
        }

        const headers = [
            "Description",
            "Category",
            "Date",
            "Type",
            "Amount"
        ];

        function escapeCSV(value) {
            return '"' +
                String(value).replace(/"/g, '""') +
                '"';
        }

        const rows = transactions.map(t => [
            t.description,
            t.category,
            t.date,
            t.type,
            t.amount
        ]);

        const csvContent = [
            headers,
            ...rows
        ].map(row =>
            row.map(escapeCSV).join(",")
        ).join("\n");

        const blob = new Blob(
            ["\uFEFF" + csvContent],
            {
                type: "text/csv;charset=utf-8;"
            }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;
        link.download = "finance-report.csv";

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);

    });


// =====================================
// 4. PRINT / SAVE AS PDF
// =====================================

document.getElementById("printReport")
    .addEventListener("click", function() {
        window.print();
    });


// =====================================
// 5. INITIALIZE ALL FEATURES
// =====================================

// Update existing dashboard and transaction table
updateDashboard();
displayTransactions();

// Initialize new features
updateCharts();
updateBudget();


