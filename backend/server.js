const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = 3102;
const JWT_SECRET = 'dream-secret-key-2024';

const IMAGE_DICTIONARY = {
  '自然': ['海', '海洋', '大海', '海', '山', '山脉', '森林', '树', '树木', '花', '花朵', '草', '草地', '天空', '云', '云朵', '雨', '雪', '风', '雷', '闪电', '太阳', '月亮', '星星', '星空', '彩虹', '河流', '湖泊', '瀑布', '沙漠', '沙滩', '海边', '海底', '珊瑚', '鱼'],
  '飞行': ['飞', '飞行', '飞翔', '翅膀', '鸟', '飞机', '直升机', '降落伞', '热气球', '漂浮', '悬浮', '飘'],
  '人物': ['朋友', '老朋友', '家人', '父亲', '妈妈', '母亲', '爸爸', '兄弟', '姐妹', '老师', '同学', '陌生人', '爱人', '恋人', '孩子', '小孩', '老人'],
  '建筑': ['城市', '城堡', '房子', '房屋', '建筑', '楼', '高楼', '塔', '桥', '道路', '街道', '公园', '学校', '医院', '商店', '图书馆', '博物馆'],
  '动物': ['动物', '狗', '猫', '鸟', '鱼', '蝴蝶', '马', '狮子', '老虎', '大象', '蛇', '龙', '凤凰', '独角兽', '兔子', '老鼠', '虫子', '蜘蛛'],
  '空间': ['太空', '宇宙', '星球', '地球', '月球', '火星', '飞船', '火箭', '卫星', '空间站', '黑洞', '银河', '银河系'],
  '奇幻': ['魔法', '巫师', '仙女', '精灵', '妖怪', '鬼', '幽灵', '灵魂', '梦', '水晶', '宝石', '发光', '闪光', '奇迹', '超能力', '隐身'],
  '交通工具': ['车', '汽车', '火车', '地铁', '船', '轮船', '自行车', '摩托车', '电梯', '扶梯'],
  '食物': ['食物', '饭', '菜', '水果', '蛋糕', '糖果', '巧克力', '饮料', '水', '酒', '咖啡', '茶'],
  '场所': ['家', '学校', '公司', '办公室', '商店', '超市', '餐厅', '酒店', '机场', '车站', '医院', '公园', '游乐场', '电影院', '剧场']
};

const ALL_IMAGES = (() => {
  const result = {};
  for (const [category, words] of Object.entries(IMAGE_DICTIONARY)) {
    for (const word of words) {
      if (!result[word]) {
        result[word] = [];
      }
      result[word].push(category);
    }
  }
  return result;
})();

function extractImages(text) {
  const found = {};
  for (const [word, categories] of Object.entries(ALL_IMAGES)) {
    if (text.includes(word)) {
      for (const cat of categories) {
        if (!found[cat]) {
          found[cat] = new Set();
        }
        found[cat].add(word);
      }
    }
  }
  const result = [];
  for (const [category, words] of Object.entries(found)) {
    result.push(...Array.from(words));
  }
  return [...new Set(result)];
}

const DATA_DIR = path.join(__dirname, 'data');
const DREAMS_FILE = path.join(DATA_DIR, 'dreams.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

app.use(cors());
app.use(express.json());

const FRONTEND_DIR = path.join(__dirname, '..', 'frontend');
app.use(express.static(FRONTEND_DIR));

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readJSON(filePath) {
  if (!fs.existsSync(filePath)) {
    return [];
  }
  try {
    const data = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(data);
  } catch (e) {
    return [];
  }
}

function writeJSON(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

function initUsers() {
  const users = readJSON(USERS_FILE);
  if (users.length === 0) {
    const defaultUser = {
      id: 1,
      username: 'dreamer',
      password: bcrypt.hashSync('123456', 10)
    };
    writeJSON(USERS_FILE, [defaultUser]);
  }
}

function initDreams() {
  const dreams = readJSON(DREAMS_FILE);
  if (dreams.length === 0) {
    const sampleDreams = [
      {
        id: 1,
        userId: 1,
        content: '在一片紫色的云海中漂浮，远处有一座发光的水晶城堡，城堡的塔尖直插云霄。',
        lucidity: 5,
        date: '2026-06-01',
        images: ['云', '城堡', '水晶', '发光', '漂浮', '天空']
      },
      {
        id: 2,
        userId: 1,
        content: '梦见自己变成了一只鸟，在城市上空飞翔，下面的人群像蚂蚁一样小。',
        lucidity: 3,
        date: '2026-06-05',
        images: ['鸟', '城市', '飞', '飞翔', '动物']
      },
      {
        id: 3,
        userId: 1,
        content: '在海底漫步，周围是五颜六色的珊瑚和会发光的鱼，我可以在水中呼吸。',
        lucidity: 4,
        date: '2026-06-10',
        images: ['海', '海底', '珊瑚', '鱼', '发光', '海洋', '动物']
      },
      {
        id: 4,
        userId: 1,
        content: '梦见了很久没见的老朋友，我们在一片向日葵花田里聊天。',
        lucidity: 2,
        date: '2026-05-20',
        images: ['朋友', '老朋友', '花', '人物', '花朵']
      },
      {
        id: 5,
        userId: 1,
        content: '在太空里行走，地球就在脚下，星星近得伸手就能摸到。',
        lucidity: 5,
        date: '2026-05-15',
        images: ['太空', '地球', '星星', '空间', '宇宙', '星球']
      },
      {
        id: 6,
        userId: 1,
        content: '梦见自己在图书馆里，每本书打开都会飞出不同颜色的蝴蝶。',
        lucidity: 4,
        date: '2026-06-12',
        images: ['图书馆', '蝴蝶', '飞', '建筑', '动物', '飞翔']
      }
    ];
    writeJSON(DREAMS_FILE, sampleDreams);
  }
}

function ensureDreamImages(dream) {
  if (!dream.images || !Array.isArray(dream.images)) {
    dream.images = extractImages(dream.content);
  }
  return dream;
}

function migrateDreamsImages() {
  const dreams = readJSON(DREAMS_FILE);
  let changed = false;
  for (const dream of dreams) {
    if (!dream.images || !Array.isArray(dream.images)) {
      dream.images = extractImages(dream.content);
      changed = true;
    }
  }
  if (changed) {
    writeJSON(DREAMS_FILE, dreams);
    console.log('已为历史梦境补全意象词字段');
  }
}

initUsers();
initDreams();
migrateDreamsImages();

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: '未登录' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'token无效' });
    }
    req.user = user;
    next();
  });
}

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const users = readJSON(USERS_FILE);
  const user = users.find(u => u.username === username);

  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: '用户名或密码错误' });
  }

  const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '24h' });
  res.json({ token, user: { id: user.id, username: user.username } });
});

app.get('/api/dreams', authenticateToken, (req, res) => {
  const dreams = readJSON(DREAMS_FILE)
    .filter(d => d.userId === req.user.id)
    .map(ensureDreamImages);
  res.json(dreams.sort((a, b) => new Date(b.date) - new Date(a.date)));
});

app.post('/api/dreams', authenticateToken, (req, res) => {
  const { content, lucidity, date } = req.body;
  if (!content || !lucidity || !date) {
    return res.status(400).json({ error: '内容、清醒度和日期必填' });
  }

  const images = extractImages(content);

  const dreams = readJSON(DREAMS_FILE);
  const newDream = {
    id: dreams.length > 0 ? Math.max(...dreams.map(d => d.id)) + 1 : 1,
    userId: req.user.id,
    content,
    lucidity: parseInt(lucidity),
    date,
    images
  };

  dreams.push(newDream);
  writeJSON(DREAMS_FILE, dreams);
  res.status(201).json(newDream);
});

app.get('/api/dreams/random', authenticateToken, (req, res) => {
  const userDreams = readJSON(DREAMS_FILE)
    .filter(d => d.userId === req.user.id)
    .map(ensureDreamImages);
  if (userDreams.length === 0) {
    return res.status(404).json({ error: '还没有梦境记录' });
  }
  const randomDream = userDreams[Math.floor(Math.random() * userDreams.length)];
  res.json(randomDream);
});

app.get('/api/stats/monthly', authenticateToken, (req, res) => {
  const { month, year } = req.query;
  const now = new Date();
  const targetYear = year ? parseInt(year) : now.getFullYear();
  const targetMonth = month ? parseInt(month) : now.getMonth() + 1;

  const userDreams = readJSON(DREAMS_FILE).filter(d => {
    if (d.userId !== req.user.id) return false;
    const dDate = new Date(d.date);
    return dDate.getFullYear() === targetYear && (dDate.getMonth() + 1) === targetMonth;
  });

  const count = userDreams.length;
  const avgLucidity = count > 0
    ? (userDreams.reduce((sum, d) => sum + d.lucidity, 0) / count).toFixed(1)
    : 0;

  res.json({
    year: targetYear,
    month: targetMonth,
    count,
    avgLucidity: parseFloat(avgLucidity)
  });
});

app.get('/api/images/stats', authenticateToken, (req, res) => {
  const userDreams = readJSON(DREAMS_FILE)
    .filter(d => d.userId === req.user.id)
    .map(ensureDreamImages);
  const imageCount = {};

  for (const dream of userDreams) {
    for (const img of dream.images) {
      imageCount[img] = (imageCount[img] || 0) + 1;
    }
  }

  const sortedImages = Object.entries(imageCount)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  res.json(sortedImages);
});

app.get('/api/dreams/by-image/:image', authenticateToken, (req, res) => {
  const image = decodeURIComponent(req.params.image);
  const userDreams = readJSON(DREAMS_FILE)
    .filter(d => d.userId === req.user.id)
    .map(ensureDreamImages)
    .filter(d => d.images.includes(image));
  res.json(userDreams.sort((a, b) => new Date(b.date) - new Date(a.date)));
});

app.listen(PORT, () => {
  console.log(`梦境收集系统后端运行在 http://localhost:${PORT}`);
  console.log('默认账号: dreamer / 123456');
});
