require('dotenv').config();
const express = require('express');
const rateLimit = require('express-rate-limit');
const sanitizeHtml = require('sanitize-html');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key';

let articles = [];
let categories = [];
let articleIdCounter = 1;
let categoryIdCounter = 1;

const slugify = (title) => {
  return title.toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
};

const generateUniqueSlug = (title) => {
  let slug = slugify(title);
  let count = 1;
  while (articles.some(a => a.slug === slug)) {
    slug = `${slugify(title)}-${count}`;
    count++;
  }
  return slug;
};

const sanitizeObject = (obj) => {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === 'string') {
    return sanitizeHtml(obj, {
      allowedTags: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'p', 'a', 'ul', 'ol',
        'li', 'b', 'i', 'strong', 'em', 'strike', 'code', 'hr', 'br', 'div',
        'table', 'thead', 'caption', 'tbody', 'tr', 'th', 'td', 'pre', 'iframe',
        'img', 'span', 'figure', 'figcaption'],
      allowedAttributes: {
        a: ['href', 'name', 'target', 'title'],
        img: ['src', 'alt', 'title', 'width', 'height']
      }
    });
  }
  if (Array.isArray(obj)) return obj.map(item => sanitizeObject(item));
  if (typeof obj === 'object') {
    const sanitized = {};
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        sanitized[key] = sanitizeObject(obj[key]);
      }
    }
    return sanitized;
  }
  return obj;
};

const xssSanitizer = (req, res, next) => {
  if (req.body) req.body = sanitizeObject(req.body);
  if (req.query) req.query = sanitizeObject(req.query);
  if (req.params) req.params = sanitizeObject(req.params);
  next();
};

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: { success: false, error: 'Too many requests' }
});

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }
  try {
    const token = authHeader.split(' ')[1];
    jwt.verify(token, JWT_SECRET);
    next();
  } catch (error) {
    return res.status(401).json({ success: false, error: 'Invalid token' });
  }
};

const optionalAuthenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const token = authHeader.split(' ')[1];
      jwt.verify(token, JWT_SECRET);
      req.user = {};
    } catch (error) {}
  }
  next();
};

app.use(express.json({ limit: process.env.MAX_BODY_SIZE || '10mb' }));
app.use('/api/', apiLimiter);
app.use(xssSanitizer);

app.post('/api/auth/token', (req, res) => {
  const token = jwt.sign({ id: 1, email: 'test@example.com' }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ success: true, data: { token } });
});

app.post('/api/articles', (req, res) => {
  const { title, content, summary, coverImage, categoryId, tags } = req.body;
  if (!title || !content) {
    return res.status(400).json({ success: false, error: 'Title and content required' });
  }
  const slug = generateUniqueSlug(title);
  const article = {
    id: articleIdCounter++,
    title, slug, content, summary: summary || '',
    coverImage: coverImage || '', categoryId: categoryId || null,
    tags: tags || [], status: 'draft', publishedAt: null,
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
  };
  articles.push(article);
  res.status(201).json({ success: true, data: article });
});

app.put('/api/articles/:id', (req, res) => {
  const { id } = req.params;
  const article = articles.find(a => a.id === parseInt(id));
  if (!article) return res.status(404).json({ success: false, error: 'Not found' });
  
  const updateData = req.body;
  if (updateData.title && updateData.title !== article.title) {
    updateData.slug = generateUniqueSlug(updateData.title);
  }
  if (updateData.status === 'published' && article.status !== 'published') {
    updateData.publishedAt = new Date().toISOString();
  }
  if (updateData.status && updateData.status !== 'published' && article.status === 'published') {
    updateData.publishedAt = null;
  }
  Object.assign(article, updateData, { updatedAt: new Date().toISOString() });
  res.json({ success: true, data: article });
});

app.get('/api/articles', (req, res) => {
  const { page = 1, limit = 10, status, category, tag, search, sortBy = 'publishedAt', order = 'DESC' } = req.query;
  let filtered = [...articles];
  if (status) filtered = filtered.filter(a => a.status === status);
  if (category) filtered = filtered.filter(a => a.categoryId === parseInt(category));
  if (tag) filtered = filtered.filter(a => a.tags && Array.isArray(a.tags) && a.tags.includes(tag));
  if (search) {
    const s = search.toLowerCase();
    filtered = filtered.filter(a => 
      (a.title && a.title.toLowerCase().includes(s)) || 
      (a.summary && a.summary.toLowerCase().includes(s))
    );
  }
  filtered.sort((a, b) => {
    const aVal = a[sortBy] || a.createdAt;
    const bVal = b[sortBy] || b.createdAt;
    return order === 'ASC' ? new Date(aVal) - new Date(bVal) : new Date(bVal) - new Date(aVal);
  });
  const total = filtered.length;
  const offset = (page - 1) * limit;
  const paginated = filtered.slice(offset, offset + parseInt(limit));
  res.json({
    success: true, data: paginated,
    pagination: { total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(total / limit), hasNext: page < Math.ceil(total / limit), hasPrev: page > 1 }
  });
});

app.get('/api/articles/:slug', optionalAuthenticate, (req, res) => {
  const { slug } = req.params;
  const article = articles.find(a => a.slug === slug);
  if (!article) return res.status(404).json({ success: false, error: 'Not found' });
  if (article.status === 'draft' && !req.user) {
    return res.status(401).json({ success: false, error: 'Draft requires auth' });
  }
  res.json({ success: true, data: article });
});

app.delete('/api/articles/:id', (req, res) => {
  const { id } = req.params;
  const article = articles.find(a => a.id === parseInt(id));
  if (!article) return res.status(404).json({ success: false, error: 'Not found' });
  article.status = 'archived';
  article.updatedAt = new Date().toISOString();
  res.json({ success: true, message: 'Article archived' });
});

app.post('/api/articles/:id/publish', (req, res) => {
  const { id } = req.params;
  const article = articles.find(a => a.id === parseInt(id));
  if (!article) return res.status(404).json({ success: false, error: 'Not found' });
  article.status = 'published';
  article.publishedAt = new Date().toISOString();
  article.updatedAt = new Date().toISOString();
  res.json({ success: true, data: article });
});

app.post('/api/articles/:id/unpublish', (req, res) => {
  const { id } = req.params;
  const article = articles.find(a => a.id === parseInt(id));
  if (!article) return res.status(404).json({ success: false, error: 'Not found' });
  article.status = 'draft';
  article.publishedAt = null;
  article.updatedAt = new Date().toISOString();
  res.json({ success: true, data: article });
});

app.get('/api/categories', (req, res) => {
  const withCount = categories.map(c => ({ ...c, articleCount: articles.filter(a => a.categoryId === c.id && a.status === 'published').length }));
  res.json({ success: true, data: withCount });
});

app.post('/api/categories', (req, res) => {
  const { name, slug, description } = req.body;
  if (!name || !slug) return res.status(400).json({ success: false, error: 'Validation failed' });
  if (categories.some(c => c.slug === slug)) return res.status(400).json({ success: false, error: 'Slug exists' });
  const category = { id: categoryIdCounter++, name, slug, description: description || '', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  categories.push(category);
  res.status(201).json({ success: true, data: category });
});

app.get('/health', (req, res) => res.json({ success: true, message: 'Enhanced test server running with security features' }));

app.listen(PORT, () => {
  console.log(`Enhanced test server running on port ${PORT}`);
  console.log(`Security features enabled: Rate limiting, XSS sanitization, JWT auth, Body size limit`);
});
