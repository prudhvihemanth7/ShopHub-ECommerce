
const API = window.location.origin;

let token = sessionStorage.getItem("shophub_token") || "";

let products = [];
let orders = [];
let notificationTimer;

const $ = id => document.getElementById(id);


// ==============================
// HELPER FUNCTIONS
// ==============================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));
}

function money(value) {
    return Number(value).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function notify(message, error = false) {
    const box = $("notification");

    box.textContent = message;
    box.style.background = error ? "#dc2626" : "#15803d";
    box.style.display = "block";

    clearTimeout(notificationTimer);

    notificationTimer = setTimeout(() => {
        box.style.display = "none";
    }, 3000);
}

function statusBadge(status) {
    const allowed = [
        "pending", "confirmed", "shipped", "delivered"
    ];

    const style = allowed.includes(status) ? status : "";

    return `<span class="status ${style}">
        ${escapeHTML(status)}
    </span>`;
}


// ==============================
// API REQUEST
// ==============================

async function request(path, options = {}) {
    const headers = new Headers(options.headers || {});

    if (token) {
        headers.set("Authorization", `Bearer ${token}`);
    }

    if (options.body) {
        headers.set("Content-Type", "application/json");
    }

    const response = await fetch(API + path, {
        ...options,
        headers
    });

    const data = await response.json();

    if (!response.ok) {

        if (response.status === 401) {
            logout();
        }

        const message = Array.isArray(data.detail)
            ? data.detail.map(item => item.msg).join(", ")
            : data.detail;

        throw new Error(message || "Request failed");
    }

    return data;
}


// ==============================
// ADMIN AUTHENTICATION
// ==============================

async function checkAdmin() {

    if (!token) {
        window.location.replace("/");
        return;
    }

    try {
        const user = await request("/auth/me");

        if (user.role !== "admin") {
            $("accessMessage").textContent =
                "Access denied. Admin account required.";

            setTimeout(() => {
                window.location.replace("/");
            }, 2000);

            return;
        }

        $("adminName").textContent =
            `Welcome back, ${user.name}!`;

        $("accessMessage").hidden = true;
        $("adminLayout").hidden = false;

        await refreshData();

    } catch (error) {
        $("accessMessage").textContent = error.message;
    }
}

function logout() {
    sessionStorage.removeItem("shophub_token");
    token = "";
    window.location.replace("/");
}


// ==============================
// NAVIGATION
// ==============================

function showPage(page) {
    ["dashboard", "products", "orders", "inventory"]
        .forEach(id => {
            $(id).hidden = id !== page;
        });

    window.scrollTo(0, 0);
}


// ==============================
// LOAD BACKEND DATA
// ==============================

async function refreshData() {
    try {

        [products, orders] = await Promise.all([
            request("/products"),
            request("/orders/all")
        ]);

        renderDashboard();
        renderProducts();
        renderOrders();
        renderInventory();

    } catch (error) {
        notify(error.message, true);
    }
}


// ==============================
// DASHBOARD STATISTICS
// ==============================

function renderDashboard() {

    $("totalProducts").textContent = products.length;

    $("totalOrders").textContent = orders.length;

    const totalValue = orders.reduce(
        (sum, order) => sum + Number(order.total_amount),
        0
    );

    $("totalRevenue").textContent = `₹${money(totalValue)}`;

    $("lowStock").textContent = products.filter(
        product => product.stock <= 5
    ).length;

    const statuses = [
        { name: "pending", color: "#eab308" },
        { name: "confirmed", color: "#2563eb" },
        { name: "shipped", color: "#7c3aed" },
        { name: "delivered", color: "#16a34a" }
    ];

    $("statusChart").innerHTML = statuses.map(status => {

        const count = orders.filter(
            order => order.status === status.name
        ).length;

        const percentage = orders.length
            ? count / orders.length * 100
            : 0;

        return `
            <div class="chart-row">

                <span>${status.name}</span>

                <div class="chart-track">
                    <div class="chart-bar"
                        style="width:${percentage}%;
                        background:${status.color}">
                    </div>
                </div>

                <strong>${count}</strong>

            </div>
        `;

    }).join("");

    $("recentOrders").innerHTML = orders.length
        ? orders.slice(0, 5).map(order => `
            <tr>
                <td>#${Number(order.order_id)}</td>
                <td>${Number(order.user_id)}</td>
                <td>₹${money(order.total_amount)}</td>
                <td>${statusBadge(order.status)}</td>
            </tr>
        `).join("")
        : `<tr><td colspan="4">No orders yet</td></tr>`;
}


// ==============================
// PRODUCT MANAGEMENT
// ==============================

function renderProducts() {

    const search = $("productSearch").value
        .trim().toLowerCase();

    const filtered = products.filter(product =>
        product.name.toLowerCase().includes(search) ||
        product.category.toLowerCase().includes(search)
    );

    $("productTable").innerHTML = filtered.length
        ? filtered.map(product => `
            <tr>

                <td>${Number(product.id)}</td>

                <td>${escapeHTML(product.name)}</td>

                <td>${escapeHTML(product.category)}</td>

                <td>₹${money(product.price)}</td>

                <td>${Number(product.stock)}</td>

                <td>
                    <button class="edit-btn"
                        onclick="openProductModal(${Number(product.id)})">
                        Edit
                    </button>

                    <button class="delete-btn"
                        onclick="deleteProduct(${Number(product.id)})">
                        Delete
                    </button>
                </td>

            </tr>
        `).join("")
        : `<tr><td colspan="6">No products found</td></tr>`;
}

function openProductModal(id = null) {

    $("productForm").reset();
    $("productId").value = "";

    $("modalTitle").textContent =
        id ? "Edit Product" : "Add Product";

    if (id) {

        const product = products.find(p => p.id === id);

        if (!product) return;

        $("productId").value = product.id;
        $("productName").value = product.name;
        $("productDescription").value = product.description || "";

        const categorySelect = $("productCategory");

        if (![...categorySelect.options].some(
            option => option.value === product.category
        )) {
            categorySelect.add(
                new Option(product.category, product.category)
            );
        }

        categorySelect.value = product.category;

        $("productPrice").value = product.price;
        $("productStock").value = product.stock;
        $("productImage").value = product.image_url || "";
    }

    $("productModal").hidden = false;
}

function closeProductModal() {
    $("productModal").hidden = true;
}

$("productForm").addEventListener("submit", async event => {

    event.preventDefault();

    const id = $("productId").value;

    const imageURL = $("productImage").value.trim();

    if (imageURL) {
    try {
        const url = new URL(imageURL, window.location.origin);

        const isLocalImage =
            url.origin === window.location.origin &&
            url.pathname.startsWith("/static/images/");

        if (!isLocalImage && url.protocol !== "https:") {
            notify("Use HTTPS URL or local image path", true);
            return;
        }
    } catch (error) {
        notify("Invalid image URL", true);
        return;
    }
}

    const product = {
        name: $("productName").value.trim(),
        description: $("productDescription").value.trim(),
        category: $("productCategory").value,
        price: $("productPrice").value,
        stock: Number($("productStock").value),
        image_url: imageURL || null
    };

    $("saveProductBtn").disabled = true;

    try {

        await request(
            id ? `/products/${id}` : "/products",
            {
                method: id ? "PUT" : "POST",
                body: JSON.stringify(product)
            }
        );

        closeProductModal();

        notify(id
            ? "Product updated successfully"
            : "Product added successfully"
        );

        await refreshData();

    } catch (error) {
        notify(error.message, true);

    } finally {
        $("saveProductBtn").disabled = false;
    }
});

async function deleteProduct(id) {

    if (!confirm("Are you sure you want to delete this product?")) {
        return;
    }

    try {

        await request(`/products/${id}`, {
            method: "DELETE"
        });

        notify("Product deleted successfully");

        await refreshData();

    } catch (error) {
        notify(error.message, true);
    }
}


// ==============================
// ORDER MANAGEMENT
// ==============================

const nextStatus = {
    pending: "confirmed",
    confirmed: "shipped",
    shipped: "delivered"
};

function renderOrders() {

    const filter = $("orderFilter").value;

    const filtered = orders.filter(
        order => !filter || order.status === filter
    );

    $("orderTable").innerHTML = filtered.length
        ? filtered.map(order => {

            const next = nextStatus[order.status];

            return `
                <tr>

                    <td>#${Number(order.order_id)}</td>

                    <td>${Number(order.user_id)}</td>

                    <td>₹${money(order.total_amount)}</td>

                    <td>${statusBadge(order.status)}</td>

                    <td>

                        <button class="edit-btn"
                            onclick="viewOrder(${Number(order.order_id)})">
                            View
                        </button>

                        ${next ? `
                            <button onclick="updateStatus(
                                ${Number(order.order_id)}, this
                            )">
                                Mark ${next}
                            </button>
                        ` : "Completed"}

                    </td>

                </tr>
            `;

        }).join("")
        : `<tr><td colspan="5">No orders found</td></tr>`;
}

async function updateStatus(id, button) {

    const order = orders.find(o => o.order_id === id);

    if (!order) return;

    const status = nextStatus[order.status];

    if (!status) return;

    if (!confirm(`Mark order #${id} as ${status}?`)) {
        return;
    }

    button.disabled = true;

    try {

        await request(`/orders/${id}/status`, {
            method: "PUT",
            body: JSON.stringify({ status })
        });

        notify(`Order #${id} updated to ${status}`);

        await refreshData();

    } catch (error) {
        notify(error.message, true);

    } finally {
        button.disabled = false;
    }
}

async function viewOrder(id) {

    try {

        const order = await request(`/orders/${id}`);

        $("orderDetails").innerHTML = `

            <p><strong>Order ID:</strong>
                #${Number(order.order_id)}</p>

            <p><strong>Customer ID:</strong>
                ${Number(order.user_id)}</p>

            <p><strong>Status:</strong>
                ${statusBadge(order.status)}</p>

            <p><strong>Shipping Address:</strong>
                ${escapeHTML(order.shipping_address)}</p>

            <p><strong>Ordered On:</strong>
                ${escapeHTML(
                    new Date(order.created_at)
                        .toLocaleString("en-IN")
                )}</p>

            <hr>

            <h3>Products</h3>

            ${order.items.map(item => `
                <p>
                    ${escapeHTML(item.name)}
                    × ${Number(item.quantity)}
                    — ₹${money(item.subtotal)}
                </p>
            `).join("")}

            <hr>

            <h3>Total: ₹${money(order.total_amount)}</h3>
        `;

        $("orderModal").hidden = false;

    } catch (error) {
        notify(error.message, true);
    }
}

function closeOrderModal() {
    $("orderModal").hidden = true;
}


// ==============================
// INVENTORY MANAGEMENT
// ==============================

function renderInventory() {

    const sorted = [...products].sort(
        (a, b) => a.stock - b.stock
    );

    $("inventoryTable").innerHTML = sorted.length
        ? sorted.map(product => {

            let status = "In Stock";
            let style = "in-stock";

            if (product.stock === 0) {
                status = "Out of Stock";
                style = "out-of-stock";

            } else if (product.stock <= 5) {
                status = "Low Stock";
                style = "low-stock";
            }

            return `
                <tr>

                    <td>${escapeHTML(product.name)}</td>

                    <td>${escapeHTML(product.category)}</td>

                    <td>${Number(product.stock)}</td>

                    <td>
                        <span class="status ${style}">
                            ${status}
                        </span>
                    </td>

                    <td>
                        <button class="edit-btn"
                            onclick="openProductModal(${Number(product.id)})">
                            Update Stock
                        </button>
                    </td>

                </tr>
            `;

        }).join("")
        : `<tr><td colspan="5">No products found</td></tr>`;
}


// ==============================
// INITIALIZE ADMIN DASHBOARD
// ==============================

checkAdmin();
