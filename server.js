const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

let users = [];

const initialInventory = {
  tomato: 10,
  egg: 10,
  potato: 10,
  beef: 10,
  chicken: 10,
  rice: 10
};

const menu = [
  {
    id: 1,
    name: '西红柿炒鸡蛋',
    price: 25,
    ingredients: { tomato: 1, egg: 2 },
    image: '/images/tomato-egg.jpg',
    description: '经典家常菜，酸甜可口'
  },
  {
    id: 2,
    name: '土豆烧牛肉',
    price: 45,
    ingredients: { potato: 2, beef: 1 },
    image: '/images/potato-beef.jpg',
    description: '香浓入味，下饭神器'
  },
  {
    id: 3,
    name: '宫保鸡丁',
    price: 35,
    ingredients: { chicken: 1, peanut: 0 },
    image: '/images/kung-pao-chicken.jpg',
    description: '麻辣鲜香，经典川菜'
  },
  {
    id: 4,
    name: '蛋炒饭',
    price: 15,
    ingredients: { egg: 2, rice: 1 },
    image: '/images/egg-fried-rice.jpg',
    description: '简单美味，粒粒分明'
  },
  {
    id: 5,
    name: '番茄牛肉汤',
    price: 30,
    ingredients: { tomato: 2, beef: 1 },
    image: '/images/tomato-beef-soup.jpg',
    description: '营养丰富，汤鲜味美'
  },
  {
    id: 6,
    name: '白米饭',
    price: 5,
    ingredients: { rice: 1 },
    image: '/images/rice.jpg',
    description: '香喷喷的白米饭'
  }
];

let currentInventory = { ...initialInventory };
let orders = [];
let cookingOrders = [];

app.post('/api/register', (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ 
      success: false, 
      message: '用户名和密码不能为空' 
    });
  }
  
  if (users.find(u => u.username === username)) {
    return res.status(400).json({ 
      success: false, 
      message: '用户名已存在' 
    });
  }
  
  const newUser = {
    id: Date.now(),
    username,
    password,
    balance: 100,
    restaurantLevel: 1
  };
  
  users.push(newUser);
  
  res.json({ 
    success: true, 
    message: '注册成功',
    user: { id: newUser.id, username: newUser.username, balance: newUser.balance }
  });
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  
  const user = users.find(u => u.username === username && u.password === password);
  
  if (!user) {
    return res.status(401).json({ 
      success: false, 
      message: '用户名或密码错误' 
    });
  }
  
  res.json({ 
    success: true, 
    message: '登录成功',
    user: { id: user.id, username: user.username, balance: user.balance }
  });
});

app.get('/api/inventory', (req, res) => {
  res.json({ 
    success: true, 
    inventory: currentInventory 
  });
});

app.get('/api/menu', (req, res) => {
  const menuWithAvailability = menu.map(item => {
    const available = checkIngredients(item.ingredients);
    return { ...item, available };
  });
  
  res.json({ 
    success: true, 
    menu: menuWithAvailability 
  });
});

function checkIngredients(ingredients) {
  for (const [ingredient, amount] of Object.entries(ingredients)) {
    if (!currentInventory[ingredient] || currentInventory[ingredient] < amount) {
      return false;
    }
  }
  return true;
}

app.post('/api/order', (req, res) => {
  const { menuId, tableId } = req.body;
  
  const menuItem = menu.find(m => m.id === menuId);
  
  if (!menuItem) {
    return res.status(404).json({ 
      success: false, 
      message: '菜品不存在' 
    });
  }
  
  if (!checkIngredients(menuItem.ingredients)) {
    return res.status(400).json({ 
      success: false, 
      message: '食材不足，无法制作此菜品' 
    });
  }
  
  for (const [ingredient, amount] of Object.entries(menuItem.ingredients)) {
    currentInventory[ingredient] -= amount;
  }
  
  const order = {
    id: Date.now(),
    menuId,
    menuName: menuItem.name,
    tableId,
    status: 'cooking',
    orderTime: new Date().toISOString()
  };
  
  orders.push(order);
  cookingOrders.push(order);
  
  setTimeout(() => {
    const index = cookingOrders.findIndex(o => o.id === order.id);
    if (index !== -1) {
      cookingOrders.splice(index, 1);
      order.status = 'ready';
    }
  }, 5000);
  
  res.json({ 
    success: true, 
    message: '订单已提交，开始制作',
    order,
    inventory: currentInventory
  });
});

app.get('/api/cooking', (req, res) => {
  res.json({ 
    success: true, 
    cooking: cookingOrders 
  });
});

app.get('/api/orders', (req, res) => {
  res.json({ 
    success: true, 
    orders 
  });
});

app.post('/api/serve', (req, res) => {
  const { orderId } = req.body;
  
  const order = orders.find(o => o.id === orderId);
  
  if (!order) {
    return res.status(404).json({ 
      success: false, 
      message: '订单不存在' 
    });
  }
  
  if (order.status !== 'ready') {
    return res.status(400).json({ 
      success: false, 
      message: '订单还未准备好' 
    });
  }
  
  order.status = 'served';
  
  const menuItem = menu.find(m => m.id === order.menuId);
  
  const user = users[0];
  if (user && menuItem) {
    user.balance += menuItem.price;
  }
  
  res.json({ 
    success: true, 
    message: '上菜成功',
    order,
    user: user ? { balance: user.balance } : null
  });
});

app.post('/api/restock', (req, res) => {
  const { ingredient, amount } = req.body;
  
  if (!ingredient || !amount || amount <= 0) {
    return res.status(400).json({ 
      success: false, 
      message: '参数错误' 
    });
  }
  
  if (!currentInventory.hasOwnProperty(ingredient)) {
    return res.status(400).json({ 
      success: false, 
      message: '不存在的食材' 
    });
  }
  
  const user = users[0];
  if (!user || user.balance < amount * 2) {
    return res.status(400).json({ 
      success: false, 
      message: '余额不足' 
    });
  }
  
  user.balance -= amount * 2;
  currentInventory[ingredient] += amount;
  
  res.json({ 
    success: true, 
    message: '补货成功',
    inventory: currentInventory,
    user: { balance: user.balance }
  });
});

app.listen(PORT, () => {
  console.log(`餐厅游戏服务器运行在 http://localhost:${PORT}`);
});
