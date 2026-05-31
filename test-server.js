const express = require('express');
const bodyParser = require('body-parser');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = 3001;
const JWT_SECRET = 'test-secret-key';

app.use(bodyParser.json());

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

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required'
    });
  }
  try {
    const token = authHeader.split(' ')[1];
    jwt.verify(token, JWT_SECRET);
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: 'Invalid or expired token'
    });
  }
};

const optionalAuthenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const token = authHeader.split(' ')[1];
      jwt.verify(token, JWT_SECRET);
    } catch (error) {}
  }
  next();
};

app.post('/api/auth/token', (req, res) => {
  const token = jwt.sign({ id: 1, email: 'test@example.com', role: 'admin' }, JWT_SECRET, { expiresIn: '1d' });
  res.json({ success: true, data: { token } });
});

app.post('/api/articles', (req, res) => {
  const { title, content, summary, coverImage, categoryId, tags = [] } = req.body;
  
  if (!title || !content) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      errors: [
        !title ? { field: 'title', message: 'Title is required' } : null,
        !content ? { field: 'content', message: 'Content is required' } : null
      ].filter(Boolean)
    });
  }

  const slug = generateUniqueSlug(title);
  const article = {
    id: articleIdCounter++,
    title,
    slug,
    content,
    summary: summary || '',
    coverImage: coverImage || '',
    categoryId: categoryId || null,
    tags: tags,
    status: 'draft',
    publishedAt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  articles.push(article);
  res.status(201).json({ success: true, data: article });
});

app.put('/api/articles/:id', (req, res) => {
  const { id } = req.params;
  const article = articles.find(a => a.id === parseInt(id));
  
  if (!article) {
    return res.status(404).json({
      success: false,
      error: 'Article not found'
    });
  }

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
  const { 
    page = 1, 
    limit = 10, 
    status, 
    category, 
    tag, 
    search,
    sortBy = 'publishedAt',
    order = 'DESC'
  } = req.query;

  let filteredArticles = [...articles];

  if (status) {
    filteredArticles = filteredArticles.filter(a => a.status === status);
  }

  if (category) {
    filteredArticles = filteredArticles.filter(a => a.categoryId === parseInt(category));
  }

  if (tag) {
    filteredArticles = filteredArticles.filter(a => 
      a.tags && Array.isArray(a.tags) && a.tags.includes(tag)
    );
  }

  if (search) {
    const searchLower = search.toLowerCase();
    filteredArticles = filteredArticles.filter(a => 
      (a.title && a.title.toLowerCase().includes(searchLower)) ||
      (a.summary && a.summary.toLowerCase().includes(searchLower))
    );
  }

  filteredArticles.sort((a, b) => {
    const aVal = a[sortBy] || a.createdAt;
    const bVal = b[sortBy] || b.createdAt;
    return order === 'ASC' ? new Date(aVal) - new Date(bVal) : new Date(bVal) - new Date(aVal);
  });

  const total = filteredArticles.length;
  const totalPages = Math.ceil(total / limit);
  const startIndex = (page - 1) * limit;
  const paginatedArticles = filteredArticles.slice(startIndex, startIndex + parseInt(limit));

  res.json({
    success: true,
    data: paginatedArticles,
    pagination: {
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1
    }
  });
});

app.get('/api/articles/:slug', optionalAuthenticate, (req, res) => {
  const { slug } = req.params;
  const article = articles.find(a => a.slug === slug);
  
  if (!article) {
    return res.status(404).json({
      success: false,
      error: 'Article not found'
    });
  }

  if (article.status === 'draft') {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Draft articles require authentication'
      });
    }
  }

  res.json({ success: true, data: article });
});

app.delete('/api/articles/:id', (req, res) => {
  const { id } = req.params;
  const article = articles.find(a => a.id === parseInt(id));
  
  if (!article) {
    return res.status(404).json({
      success: false,
      error: 'Article not found'
    });
  }

  article.status = 'archived';
  article.updatedAt = new Date().toISOString();
  
  res.json({
    success: true,
    message: 'Article archived successfully'
  });
});

app.post('/api/articles/:id/publish', (req, res) => {
  const { id } = req.params;
  const article = articles.find(a => a.id === parseInt(id));
  
  if (!article) {
    return res.status(404).json({
      success: false,
      error: 'Article not found'
    });
  }

  article.status = 'published';
  article.publishedAt = new Date().toISOString();
  article.updatedAt = new Date().toISOString();
  
  res.json({ success: true, data: article });
});

app.post('/api/articles/:id/unpublish', (req, res) => {
  const { id } = req.params;
  const article = articles.find(a => a.id === parseInt(id));
  
  if (!article) {
    return res.status(404).json({
      success: false,
      error: 'Article not found'
    });
  }

  article.status = 'draft';
  article.publishedAt = null;
  article.updatedAt = new Date().toISOString();
  
  res.json({ success: true, data: article });
});

app.get('/api/categories', (req, res) => {
  const categoriesWithCount = categories.map(cat => ({
    ...cat,
    articleCount: articles.filter(a => a.categoryId === cat.id && a.status === 'published').length
  }));
  
  res.json({ success: true, data: categoriesWithCount });
});

app.post('/api/categories', (req, res) => {
  const { name, slug, description } = req.body;
  
  if (!name || !slug) {
    return res.status(400).json({
      success: false,
      error: 'Validation failed'
    });
  }

  if (categories.some(c => c.slug === slug)) {
    return res.status(400).json({
      success: false,
      error: 'Category with this slug already exists'
    });
  }

  const category = {
    id: categoryIdCounter++,
    name,
    slug,
    description: description || '',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  
  categories.push(category);
  res.status(201).json({ success: true, data: category });
});

app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Article management API is running (test server with in-memory storage)'
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: `Cannot find ${req.originalUrl} on this server`
  });
});

app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.statusCode || 500).json({
    success: false,
    error: err.isOperational ? err.message : 'Internal Server Error'
  });
});

app.listen(PORT, () => {
  console.log(`Test server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Use this server for API testing - data is stored in memory`);
});
