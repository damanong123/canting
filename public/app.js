const API_BASE = 'http://localhost:3000/api';

let currentUser = null;
let selectedTable = null;
let menuData = [];
let inventoryData = {};
let cookingOrders = [];
let tableOrders = {};

const ingredientNames = {
    tomato: '西红柿',
    egg: '鸡蛋',
    potato: '土豆',
    beef: '牛肉',
    chicken: '鸡肉',
    rice: '米饭'
};

const ingredientEmojis = {
    tomato: '🍅',
    egg: '🥚',
    potato: '🥔',
    beef: '🥩',
    chicken: '🍗',
    rice: '🍚'
};

const foodEmojis = {
    1: '🍳',
    2: '🥔',
    3: '🍗',
    4: '🍚',
    5: '🍲',
    6: '🍚'
};

document.addEventListener('DOMContentLoaded', () => {
    initAuthTabs();
    initForms();
    initModals();
    initButtons();
});

function initAuthTabs() {
    const loginTab = document.getElementById('loginTab');
    const registerTab = document.getElementById('registerTab');
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');

    loginTab.addEventListener('click', () => {
        loginTab.classList.add('active');
        registerTab.classList.remove('active');
        loginForm.classList.add('active');
        registerForm.classList.remove('active');
        document.getElementById('loginError').textContent = '';
        document.getElementById('registerError').textContent = '';
    });

    registerTab.addEventListener('click', () => {
        registerTab.classList.add('active');
        loginTab.classList.remove('active');
        registerForm.classList.add('active');
        loginForm.classList.remove('active');
        document.getElementById('loginError').textContent = '';
        document.getElementById('registerError').textContent = '';
    });
}

function initForms() {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const restockForm = document.getElementById('restockForm');
    const restockAmount = document.getElementById('restockAmount');
    const restockCost = document.getElementById('restockCost');

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('loginUsername').value;
        const password = document.getElementById('loginPassword').value;
        
        try {
            const response = await fetch(`${API_BASE}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            
            const data = await response.json();
            
            if (data.success) {
                currentUser = data.user;
                showRestaurant();
            } else {
                document.getElementById('loginError').textContent = data.message;
            }
        } catch (error) {
            document.getElementById('loginError').textContent = '网络错误，请检查服务器是否启动';
        }
    });

    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('registerUsername').value;
        const password = document.getElementById('registerPassword').value;
        const passwordConfirm = document.getElementById('registerPasswordConfirm').value;
        
        if (password !== passwordConfirm) {
            document.getElementById('registerError').textContent = '两次密码输入不一致';
            return;
        }
        
        try {
            const response = await fetch(`${API_BASE}/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            
            const data = await response.json();
            
            if (data.success) {
                currentUser = data.user;
                showRestaurant();
            } else {
                document.getElementById('registerError').textContent = data.message;
            }
        } catch (error) {
            document.getElementById('registerError').textContent = '网络错误，请检查服务器是否启动';
        }
    });

    restockAmount.addEventListener('input', () => {
        const amount = parseInt(restockAmount.value) || 0;
        restockCost.textContent = amount * 2;
    });

    restockForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const ingredient = document.getElementById('restockIngredient').value;
        const amount = parseInt(document.getElementById('restockAmount').value);
        
        try {
            const response = await fetch(`${API_BASE}/restock`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ingredient, amount })
            });
            
            const data = await response.json();
            
            if (data.success) {
                inventoryData = data.inventory;
                currentUser.balance = data.user.balance;
                updateInventoryDisplay();
                updateUserDisplay();
                closeModal('restockModal');
                document.getElementById('restockError').textContent = '';
            } else {
                document.getElementById('restockError').textContent = data.message;
            }
        } catch (error) {
            document.getElementById('restockError').textContent = '网络错误';
        }
    });
}

function initModals() {
    const modals = document.querySelectorAll('.modal');
    const closeButtons = document.querySelectorAll('.close');

    closeButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            const modal = this.closest('.modal');
            modal.classList.remove('active');
        });
    });

    modals.forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('active');
            }
        });
    });
}

function initButtons() {
    const inventoryBtn = document.getElementById('inventoryBtn');
    const restockBtn = document.getElementById('restockBtn');

    inventoryBtn.addEventListener('click', showInventory);
    restockBtn.addEventListener('click', () => {
        openModal('restockModal');
    });
}

function showRestaurant() {
    document.getElementById('authPage').classList.remove('active');
    document.getElementById('restaurantPage').classList.add('active');
    
    updateUserDisplay();
    loadInventory();
    loadMenu();
    createTables();
    startGameLoop();
}

function updateUserDisplay() {
    if (currentUser) {
        document.getElementById('userName').textContent = `欢迎，${currentUser.username}`;
        document.getElementById('userBalance').textContent = currentUser.balance;
    }
}

async function loadInventory() {
    try {
        const response = await fetch(`${API_BASE}/inventory`);
        const data = await response.json();
        
        if (data.success) {
            inventoryData = data.inventory;
            updateInventoryDisplay();
        }
    } catch (error) {
        console.error('加载食材库存失败:', error);
    }
}

function updateInventoryDisplay() {
    Object.keys(inventoryData).forEach(key => {
        const element = document.getElementById(`inventory-${key}`);
        if (element) {
            element.textContent = inventoryData[key];
            
            const parent = element.closest('.inventory-item');
            if (parent) {
                if (inventoryData[key] <= 3) {
                    parent.classList.add('low');
                } else {
                    parent.classList.remove('low');
                }
            }
        }
    });
}

async function loadMenu() {
    try {
        const response = await fetch(`${API_BASE}/menu`);
        const data = await response.json();
        
        if (data.success) {
            menuData = data.menu;
        }
    } catch (error) {
        console.error('加载菜单失败:', error);
    }
}

function createTables() {
    const container = document.getElementById('tablesContainer');
    container.innerHTML = '';
    
    for (let i = 1; i <= 6; i++) {
        const table = document.createElement('div');
        table.className = 'table';
        table.dataset.tableId = i;
        
        table.innerHTML = `
            <div class="chair"></div>
            <div class="chair"></div>
            <div class="chair"></div>
            <div class="chair"></div>
            <div class="table-top">
                <span class="table-number">${i}号桌</span>
            </div>
        `;
        
        table.addEventListener('click', () => handleTableClick(i));
        container.appendChild(table);
    }
}

function handleTableClick(tableId) {
    const table = document.querySelector(`[data-table-id="${tableId}"]`);
    
    if (!table.classList.contains('occupied')) {
        seatCustomer(tableId);
    } else {
        const orderStatus = tableOrders[tableId];
        
        if (orderStatus === 'ready') {
            serveFood(tableId);
        } else if (orderStatus === 'eating') {
            return;
        } else if (orderStatus !== 'cooking') {
            showMenu(tableId);
        }
    }
}

function seatCustomer(tableId) {
    const table = document.querySelector(`[data-table-id="${tableId}"]`);
    table.classList.add('occupied');
    
    const status = document.createElement('div');
    status.className = 'table-status';
    status.textContent = '等待点餐';
    const tableTop = table.querySelector('.table-top');
    tableTop.appendChild(status);
    
    tableOrders[tableId] = 'waiting';
    
    setTimeout(() => {
        if (tableOrders[tableId] === 'waiting') {
            showMenu(tableId);
        }
    }, 1000);
}

async function showMenu(tableId) {
    selectedTable = tableId;
    
    try {
        const response = await fetch(`${API_BASE}/menu`);
        const data = await response.json();
        
        if (data.success) {
            menuData = data.menu;
            renderMenu();
            openModal('menuModal');
        }
    } catch (error) {
        console.error('加载菜单失败:', error);
    }
}

function renderMenu() {
    const container = document.getElementById('menuItems');
    container.innerHTML = '';
    
    menuData.forEach(item => {
        const menuItem = document.createElement('div');
        menuItem.className = `menu-item ${item.available ? '' : 'unavailable'}`;
        
        const ingredientsText = Object.entries(item.ingredients)
            .map(([key, amount]) => `${ingredientEmojis[key] || ''} ${ingredientNames[key] || key} x${amount}`)
            .join(', ');
        
        menuItem.innerHTML = `
            <div class="menu-item-image">${foodEmojis[item.id] || '🍽️'}</div>
            <div class="menu-item-content">
                <div class="menu-item-header">
                    <span class="menu-item-name">${item.name}</span>
                    <span class="menu-item-price">¥${item.price}</span>
                </div>
                <p class="menu-item-description">${item.description}</p>
                <p class="menu-item-ingredients">食材: ${ingredientsText}</p>
            </div>
            ${!item.available ? '<div class="unavailable-badge">食材不足</div>' : ''}
        `;
        
        if (item.available) {
            menuItem.addEventListener('click', () => placeOrder(item.id));
        }
        
        container.appendChild(menuItem);
    });
}

async function placeOrder(menuId) {
    if (!selectedTable) return;
    
    try {
        const response = await fetch(`${API_BASE}/order`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ menuId, tableId: selectedTable })
        });
        
        const data = await response.json();
        
        if (data.success) {
            closeModal('menuModal');
            
            inventoryData = data.inventory;
            updateInventoryDisplay();
            
            tableOrders[selectedTable] = 'cooking';
            updateTableStatus(selectedTable, '制作中', 'cooking');
            
            cookingOrders.push({
                orderId: data.order.id,
                menuName: data.order.menuName,
                tableId: selectedTable,
                startTime: Date.now()
            });
            
            updateCookingDisplay();
            loadMenu();
        } else {
            alert(data.message);
        }
    } catch (error) {
        console.error('下单失败:', error);
        alert('下单失败，请检查网络连接');
    }
}

function updateTableStatus(tableId, statusText, statusClass) {
    const table = document.querySelector(`[data-table-id="${tableId}"]`);
    if (!table) return;
    
    let status = table.querySelector('.table-status');
    if (!status) {
        status = document.createElement('div');
        status.className = 'table-status';
        const tableTop = table.querySelector('.table-top');
        tableTop.appendChild(status);
    }
    
    status.textContent = statusText;
    status.className = `table-status ${statusClass || ''}`;
}

function updateCookingDisplay() {
    const container = document.getElementById('cookingList');
    
    if (cookingOrders.length === 0) {
        container.innerHTML = '<p class="no-cooking">暂无订单</p>';
        return;
    }
    
    container.innerHTML = '';
    
    cookingOrders.forEach(order => {
        const elapsed = Math.floor((Date.now() - order.startTime) / 1000);
        const remaining = Math.max(0, 5 - elapsed);
        
        const item = document.createElement('div');
        item.className = 'cooking-item';
        item.innerHTML = `
            <h4>${order.menuName}</h4>
            <p class="table">桌号: ${order.tableId}号桌</p>
            <p class="timer">剩余时间: ${remaining}秒</p>
        `;
        
        container.appendChild(item);
    });
}

function startGameLoop() {
    setInterval(async () => {
        const now = Date.now();
        
        const completedOrders = cookingOrders.filter(order => {
            return now - order.startTime >= 5000;
        });
        
        completedOrders.forEach(order => {
            const index = cookingOrders.findIndex(o => o.orderId === order.orderId);
            if (index !== -1) {
                cookingOrders.splice(index, 1);
            }
            
            tableOrders[order.tableId] = 'ready';
            updateTableStatus(order.tableId, '点击上菜', 'ready');
        });
        
        if (completedOrders.length > 0) {
            updateCookingDisplay();
            await loadInventory();
            await loadMenu();
        }
        
        if (cookingOrders.length > 0) {
            updateCookingDisplay();
        }
        
    }, 1000);
    
    setInterval(async () => {
        const occupiedCount = document.querySelectorAll('.table.occupied').length;
        
        if (occupiedCount < 6 && Math.random() > 0.7) {
            const emptyTables = Array.from(document.querySelectorAll('.table:not(.occupied)'));
            if (emptyTables.length > 0) {
                const randomTable = emptyTables[Math.floor(Math.random() * emptyTables.length)];
                const tableId = parseInt(randomTable.dataset.tableId);
                seatCustomer(tableId);
            }
        }
    }, 5000);
}

async function serveFood(tableId) {
    const table = document.querySelector(`[data-table-id="${tableId}"]`);
    if (!table) return;
    
    try {
        const response = await fetch(`${API_BASE}/orders`);
        const data = await response.json();
        
        if (data.success) {
            const order = data.orders.find(o => o.tableId === tableId && o.status === 'ready');
            
            if (order) {
                const serveResponse = await fetch(`${API_BASE}/serve`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ orderId: order.id })
                });
                
                const serveData = await serveResponse.json();
                
                if (serveData.success) {
                    if (serveData.user) {
                        currentUser.balance = serveData.user.balance;
                        updateUserDisplay();
                    }
                    
                    tableOrders[tableId] = 'eating';
                    updateTableStatus(tableId, '正在用餐', 'eating');
                    
                    await loadInventory();
                    await loadMenu();
                    
                    setTimeout(() => {
                        finishEating(tableId);
                    }, 5000);
                }
            }
        }
    } catch (error) {
        console.error('上菜失败:', error);
    }
}

function finishEating(tableId) {
    const table = document.querySelector(`[data-table-id="${tableId}"]`);
    if (!table) return;
    
    table.classList.remove('occupied');
    delete tableOrders[tableId];
    
    const status = table.querySelector('.table-status');
    if (status) {
        status.remove();
    }
}

function showInventory() {
    const container = document.getElementById('inventoryList');
    container.innerHTML = '';
    
    Object.entries(inventoryData).forEach(([key, value]) => {
        const card = document.createElement('div');
        card.className = `inventory-card ${value <= 3 ? 'low' : ''}`;
        
        card.innerHTML = `
            <div class="icon">${ingredientEmojis[key] || '📦'}</div>
            <div class="name">${ingredientNames[key] || key}</div>
            <div class="count">${value}</div>
        `;
        
        container.appendChild(card);
    });
    
    openModal('inventoryModal');
}

function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('active');
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('active');
    }
}
