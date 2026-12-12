
const API = window.location.origin;

let token = sessionStorage.getItem("shophub_token") || "";
let isRegister = false;
let notificationTimer;
let searchRequest = 0;

const $ = id => document.getElementById(id);


// ==============================
// SECURITY AND HELPER FUNCTIONS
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


// ==============================
// API REQUEST FUNCTION
// ==============================

async function request(path, options = {}) {
    const headers = new Headers(options.headers || {});

    if (token) {
        headers.set("Authorization", `Bearer ${token}`);
    }

    if (options.body && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
    }

    const response = await fetch(API + path, {
        ...options,
        headers
    });

    const data = await response.json();

    if (!response.ok) {
        if (response.status === 401 && path !== "/auth/login") {
            logout(false);
        }

        const message = Array.isArray(data.detail)
            ? data.detail.map(item => item.msg).join(", ")
            : data.detail;

        throw new Error(message || "Something went wrong");
    }

    return data;
}


// ==============================
// PAGE NAVIGATION
// ==============================

function showSection(section) {
    ["home", "cart", "orders"].forEach(id => {
        $(id).hidden = id !== section;
    });

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}


// ==============================
// PRODUCT MANAGEMENT
// ==============================

function productIcon(product) {
    const name = product.name.toLowerCase();

    if (name.includes("headphone")) return "🎧";
    if (name.includes("watch")) return "⌚";
    if (name.includes("backpack")) return "🎒";
    if (name.includes("shoe")) return "👟";
    if (name.includes("mouse")) return "🖱️";
    if (name.includes("laptop")) return "💻";
    if (name.includes("phone")) return "📱";

    return "📦";
}



function productImage(product) {
    if (product.image_url) {
        try {
            const url = new URL(
                product.image_url,
                window.location.origin
            );

            const isLocalImage =
                url.origin === window.location.origin &&
                url.pathname.startsWith("/static/images/");

            if (isLocalImage || url.protocol === "https:") {
                return `<img
                    src="${escapeHTML(url.href)}"
                    alt="${escapeHTML(product.name)}"
                    loading="lazy"
                    referrerpolicy="no-referrer">`;
            }
        } catch (error) {
            // Use default product icon
        }
    }

    return productIcon(product);
}

async function loadProducts() {
    const currentRequest = ++searchRequest;

    try {
        const search = $("searchInput").value;
        const category = $("categoryFilter").value;

        const params = new URLSearchParams({
            search,
            category
        });

        const products = await request(`/products?${params}`);

        if (currentRequest !== searchRequest) return;

        if (products.length === 0) {
            $("productList").innerHTML =
                "<p>No products found.</p>";
            return;
        }

        $("productList").innerHTML = products.map(product => `
            <article class="product-card">

                <div class="product-image">
                    ${productImage(product)}
                </div>

                <div class="product-info">

                    <span class="category">
                        ${escapeHTML(product.category)}
                    </span>

                    <h3>${escapeHTML(product.name)}</h3>

                    <p class="description">
                        ${escapeHTML(product.description || "")}
                    </p>

                    <div class="price">
                        ₹${money(product.price)}
                    </div>

                    <p class="stock">
                        ${product.stock > 0
                            ? `${product.stock} units available`
                            : "Out of stock"}
                    </p>

                    <button
                        onclick="addToCart(${Number(product.id)})"
                        ${product.stock === 0 ? "disabled" : ""}>
                        ${product.stock > 0
                            ? "+ Add to Cart"
                            : "Out of Stock"}
                    </button>

                </div>

            </article>
        `).join("");

    } catch (error) {
        if (currentRequest !== searchRequest) return;

        $("productList").textContent = "Unable to load products.";
        notify(error.message, true);
    }
}


// ==============================
// LOGIN AND REGISTRATION
// ==============================

function openAuth() {
    $("authModal").hidden = false;
}

function closeAuth() {
    $("authModal").hidden = true;
    $("authPassword").value = "";
}

function toggleAuth() {
    isRegister = !isRegister;

    $("authTitle").textContent =
        isRegister ? "Create Account" : "Welcome Back";

    $("authSubtitle").textContent =
        isRegister
            ? "Join ShopHub today"
            : "Login to your ShopHub account";

    $("authName").hidden = !isRegister;
    $("authName").required = isRegister;

    $("authSubmit").textContent =
        isRegister ? "Register" : "Login";

    $("authSwitch").innerHTML = isRegister
        ? `Already have an account?
           <button onclick="toggleAuth()">Login</button>`
        : `Don't have an account?
           <button onclick="toggleAuth()">Register</button>`;
}

$("authForm").addEventListener("submit", async event => {
    event.preventDefault();

    const email = $("authEmail").value.trim();
    const password = $("authPassword").value;

    $("authSubmit").disabled = true;

    try {
        if (isRegister) {
            await request("/auth/register", {
                method: "POST",
                body: JSON.stringify({
                    name: $("authName").value.trim(),
                    email,
                    password
                })
            });

            notify("Registration successful. Please login.");

            toggleAuth();
            $("authPassword").value = "";
            return;
        }

        const form = new URLSearchParams({
            grant_type: "password",
            username: email,
            password: password
        });

        const data = await request("/auth/login", {
            method: "POST",
            headers: {
                "Content-Type":
                    "application/x-www-form-urlencoded"
            },
            body: form
        });

        token = data.access_token;

        
sessionStorage.setItem("shophub_token", token);

// Verify logged-in user
const user = await request("/auth/me");

// Redirect admin to dashboard
if (String(user.role).trim().toLowerCase() === "admin") {

    window.location.href = "/admin";
    return;
}

// Continue normal customer login
await updateUser();

closeAuth();
$("authForm").reset();

notify("Login successful!");


    } catch (error) {
        notify(error.message, true);

    } finally {
        $("authSubmit").disabled = false;
    }
});


async function updateUser() {

    if (!token) return;

    try {

        const user = await request("/auth/me");

        const role = String(user.role || "")
            .trim().toLowerCase();

        console.log("Logged in user:", user.email);
        console.log("User role:", role);

        $("loginBtn").hidden = true;
        $("logoutBtn").hidden = false;

        const adminButton = $("adminLink");

        if (role === "admin") {

            adminButton.hidden = false;
            adminButton.style.display = "inline-block";

        } else {

            adminButton.hidden = true;
            adminButton.style.display = "none";

        }

        await updateCartCount();

    } catch (error) {

        console.error("User verification failed:", error);

        notify(error.message, true);

        throw error;
    }
}


function logout(showMessage = true) {

    token = "";

    sessionStorage.removeItem("shophub_token");

    $("loginBtn").hidden = false;
    $("logoutBtn").hidden = true;

    $("adminLink").hidden = true;
    $("adminLink").style.display = "none";

    $("cartCount").textContent = "0";

    $("cartItems").innerHTML = "";
    $("orderList").innerHTML = "";
    $("shippingAddress").value = "";

    showSection("home");

    if (showMessage) {
        notify("Logged out successfully");
    }
}

function requireLogin() {
    if (!token) {
        openAuth();
        notify("Please login first", true);
        return false;
    }

    return true;
}


// ==============================
// SHOPPING CART
// ==============================

async function updateCartCount() {
    if (!token) return;

    const cart = await request("/cart");

    $("cartCount").textContent = cart.total_items;
}

async function addToCart(productId) {
    if (!requireLogin()) return;

    try {
        await request("/cart/add", {
            method: "POST",
            body: JSON.stringify({
                product_id: productId,
                quantity: 1
            })
        });

        await updateCartCount();

        notify("Product added to cart!");

    } catch (error) {
        notify(error.message, true);
    }
}

async function showCart() {
    if (!requireLogin()) return;

    showSection("cart");

    await loadCart();
}

async function loadCart() {
    try {
        const cart = await request("/cart");

        $("cartCount").textContent = cart.total_items;
        $("cartTotal").textContent = money(cart.total_amount);

        if (cart.items.length === 0) {
            $("cartItems").innerHTML = `
                <div class="cart-item">
                    <h3>Your cart is empty 🛒</h3>
                    <button onclick="showSection('home')">
                        Continue Shopping
                    </button>
                </div>
            `;
            return;
        }

        $("cartItems").innerHTML = cart.items.map(item => `
            <div class="cart-item">

                <div>
                    <h3>${escapeHTML(item.name)}</h3>
                    <p>₹${money(item.price)} per item</p>
                </div>

                <div class="quantity-controls">

                    <button onclick="updateQuantity(
                        ${Number(item.cart_item_id)},
                        ${Number(item.quantity) - 1}
                    )" ${item.quantity <= 1 ? "disabled" : ""}>
                        −
                    </button>

                    <strong>${Number(item.quantity)}</strong>

                    <button onclick="updateQuantity(
                        ${Number(item.cart_item_id)},
                        ${Number(item.quantity) + 1}
                    )">
                        +
                    </button>

                </div>

                <strong>₹${money(item.subtotal)}</strong>

                <button class="danger"
                    onclick="removeItem(${Number(item.cart_item_id)})">
                    Remove
                </button>

            </div>
        `).join("");

    } catch (error) {
        notify(error.message, true);
    }
}

async function updateQuantity(itemId, quantity) {
    if (quantity < 1) return;

    try {
        await request(`/cart/${itemId}`, {
            method: "PUT",
            body: JSON.stringify({ quantity })
        });

        await loadCart();

        notify("Cart updated");

    } catch (error) {
        notify(error.message, true);
    }
}

async function removeItem(itemId) {
    try {
        await request(`/cart/${itemId}`, {
            method: "DELETE"
        });

        await loadCart();

        notify("Product removed");

    } catch (error) {
        notify(error.message, true);
    }
}

async function clearCart() {
    if (!confirm("Clear your shopping cart?")) return;

    try {
        await request("/cart", {
            method: "DELETE"
        });

        await loadCart();

        notify("Cart cleared");

    } catch (error) {
        notify(error.message, true);
    }
}


// ==============================
// CHECKOUT SYSTEM
// ==============================

let checkoutInProgress = false;

async function checkout() {
    if (!requireLogin() || checkoutInProgress) return;

    const address = $("shippingAddress").value.trim();

    if (address.length < 10) {
        notify("Enter a complete shipping address", true);
        return;
    }

    checkoutInProgress = true;

    const button = document.querySelector(
        'button[onclick="checkout()"]'
    );

    button.disabled = true;
    button.textContent = "Placing Order...";

    try {
        const order = await request("/orders/checkout", {
            method: "POST",
            body: JSON.stringify({
                shipping_address: address
            })
        });

        $("shippingAddress").value = "";

        notify(`Order #${order.order_id} placed successfully!`);

        await updateCartCount();
        await loadProducts();
        await showOrders();

    } catch (error) {
        notify(error.message, true);

    } finally {
        checkoutInProgress = false;
        button.disabled = false;
        button.textContent = "Place Order";
    }
}


// ==============================
// ORDER HISTORY
// ==============================

async function showOrders() {
    if (!requireLogin()) return;

    showSection("orders");

    try {
        const orders = await request("/orders/my-orders");

        if (orders.length === 0) {
            $("orderList").innerHTML = `
                <div class="order-card">
                    <h3>No orders yet 📦</h3>
                    <p>Your orders will appear here.</p>
                </div>
            `;
            return;
        }

        $("orderList").innerHTML = orders.map(order => `
            <article class="order-card">

                <h3>Order #${Number(order.order_id)}</h3>

                <span class="status">
                    ${escapeHTML(order.status)}
                </span>

                <p>
                    Ordered on:
                    ${escapeHTML(
                        new Date(order.created_at).toLocaleString("en-IN")
                    )}
                </p>

                <hr style="margin: 15px 0">

                ${order.items.map(item => `
                    <p>
                        ${escapeHTML(item.name)}
                        × ${Number(item.quantity)}
                        — ₹${money(item.subtotal)}
                    </p>
                `).join("")}

                <hr style="margin: 15px 0">

                <h3>Total: ₹${money(order.total_amount)}</h3>

                <p>
                    Shipping Address:
                    ${escapeHTML(order.shipping_address)}
                </p>

            </article>
        `).join("");

    } catch (error) {
        notify(error.message, true);
    }
}


// ==============================
// INITIALIZE WEBSITE
// ==============================

async function initialize() {
    await loadProducts();

    if (token) {
        try {
            await updateUser();
        } catch (error) {
            logout(false);
            notify(error.message, true);
        }
    }
}

// Reset Search and Category Filters

function resetFilters() {
    document.getElementById("searchInput").value = "";
    document.getElementById("categoryFilter").value = "";

    loadProducts();
}

initialize();
