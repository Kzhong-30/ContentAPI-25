# 文章管理 API 文档

## 基础 URL
`http://localhost:3000/api`

## 健康检查
`GET /health`

## 文章 API

### 创建文章
`POST /articles`

请求体：
```json
{
  "title": "文章标题",
  "content": "文章内容（HTML）",
  "summary": "文章摘要",
  "coverImage": "封面图片URL",
  "categoryId": 1,
  "tags": ["标签1", "标签2"]
}
```

### 更新文章
`PUT /articles/:id`

请求体（支持部分更新）：
```json
{
  "title": "新标题",
  "status": "published"
}
```

### 获取文章列表
`GET /articles`

查询参数：
- `page`: 页码（默认：1）
- `limit`: 每页数量（默认：10）
- `status`: 状态筛选（draft/published/archived）
- `category`: 分类ID
- `tag`: 标签筛选
- `search`: 搜索标题和摘要
- `sortBy`: 排序字段（publishedAt/createdAt/updatedAt）
- `order`: 排序方向（ASC/DESC）

### 通过 slug 获取文章详情
`GET /articles/:slug`

### 删除文章（软删除）
`DELETE /articles/:id`

### 发布文章
`POST /articles/:id/publish`

### 下架文章
`POST /articles/:id/unpublish`

## 分类 API

### 获取分类列表
`GET /categories`

返回包含每个分类下文章数量的列表。

### 创建分类
`POST /categories`

请求体：
```json
{
  "name": "分类名称",
  "slug": "category-slug",
  "description": "分类描述"
}
```
