# 项目结构

```
article-management-api/
├── src/
│   ├── app.ts                      # 服务器入口文件
│   ├── config/
│   │   └── database.ts             # 数据库配置
│   ├── models/
│   │   ├── index.ts                # 模型导出
│   │   ├── Article.ts              # 文章模型
│   │   └── Category.ts             # 分类模型
│   ├── controllers/
│   │   ├── articleController.ts    # 文章控制器
│   │   └── categoryController.ts   # 分类控制器
│   ├── routes/
│   │   ├── index.ts                # 路由聚合
│   │   ├── articles.ts             # 文章路由
│   │   └── categories.ts           # 分类路由
│   ├── validation/
│   │   └── schemas.ts              # Joi 验证 schema
│   └── middleware/
│       └── validate.ts             # 验证中间件
├── package.json                    # 项目依赖配置
├── tsconfig.json                   # TypeScript 配置
├── API_DOCS.md                     # API 文档
├── SETUP_WINDOWS.md                # Windows 安装说明
└── PROJECT_STRUCTURE.md            # 项目结构说明
```

## 已实现功能

### Article 模型字段
- id: 主键
- title: 文章标题
- slug: URL友好标识（自动生成）
- content: 富文本HTML内容
- summary: 文章摘要
- coverImage: 封面图片URL
- categoryId: 分类ID
- tags: JSON数组标签
- status: 状态（draft/published/archived）
- publishedAt: 发布时间
- createdAt: 创建时间
- updatedAt: 更新时间

### Category 模型字段
- id: 主键
- name: 分类名称
- slug: 分类slug
- description: 分类描述
- createdAt: 创建时间
- updatedAt: 更新时间

### API 端点
- POST /api/articles - 创建文章
- PUT /api/articles/:id - 更新文章
- GET /api/articles - 文章列表（分页、筛选、搜索、排序）
- GET /api/articles/:slug - 通过slug获取文章详情
- DELETE /api/articles/:id - 软删除文章
- POST /api/articles/:id/publish - 发布文章
- POST /api/articles/:id/unpublish - 下架文章
- GET /api/categories - 分类列表（包含文章数量）
- POST /api/categories - 创建分类

### 核心特性
- 自动生成唯一 slug
- 状态从 draft 改为 published 时自动设置 publishedAt
- 软删除（status 改为 archived）
- Joi 请求参数验证
- 分页支持
- 按状态、分类、标签筛选
- 关键词搜索（标题和摘要）
- 按发布时间等字段排序
- Article 与 Category 的关联关系
