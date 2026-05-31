export type ArticleStatus = 'draft' | 'published' | 'archived';

export interface CreateArticleRequest {
  title: string;
  content: string;
  summary?: string;
  coverImage?: string;
  categoryId?: number;
  tags?: string[];
}

export interface UpdateArticleRequest {
  title?: string;
  content?: string;
  summary?: string;
  coverImage?: string;
  categoryId?: number;
  tags?: string[];
  status?: ArticleStatus;
  slug?: string;
  publishedAt?: Date | null;
}

export interface GetArticlesQuery {
  page?: number;
  limit?: number;
  status?: ArticleStatus;
  category?: number;
  tag?: string;
  search?: string;
  sortBy?: 'publishedAt' | 'createdAt' | 'updatedAt';
  order?: 'ASC' | 'DESC';
}

export interface CreateCategoryRequest {
  name: string;
  slug: string;
  description?: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  errors?: Array<{ field: string; message: string }>;
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface JwtPayload {
  id: number;
  email: string;
  role: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}
