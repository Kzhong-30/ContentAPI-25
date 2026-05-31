import { DataTypes, Model } from 'sequelize';
import sequelize from '../config/database';
import Category from './Category';

export type ArticleStatus = 'draft' | 'published' | 'archived';

class Article extends Model {
  public id!: number;
  public title!: string;
  public slug!: string;
  public content!: string;
  public summary!: string;
  public coverImage!: string;
  public categoryId!: number;
  public tags!: string[];
  public status!: ArticleStatus;
  public publishedAt!: Date | null;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

Article.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false
    },
    slug: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    summary: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    coverImage: {
      type: DataTypes.STRING,
      allowNull: true,
      field: 'cover_image'
    },
    categoryId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      field: 'category_id',
      references: {
        model: Category,
        key: 'id'
      }
    },
    tags: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: []
    },
    status: {
      type: DataTypes.ENUM('draft', 'published', 'archived'),
      allowNull: false,
      defaultValue: 'draft'
    },
    publishedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      field: 'published_at'
    }
  },
  {
    sequelize,
    modelName: 'Article',
    tableName: 'articles'
  }
);

Article.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });
Category.hasMany(Article, { foreignKey: 'categoryId', as: 'articles' });

export default Article;
