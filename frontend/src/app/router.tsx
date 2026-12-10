import { createBrowserRouter, Navigate } from 'react-router'

import { AppLayout } from '@/app/layouts/AppLayout'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { ArticleListPage } from '@/features/articles/pages/ArticleListPage'
import { ArticleDetailPage } from '@/features/articles/pages/ArticleDetailPage'
import { ArticleCreatePage } from '@/features/articles/pages/ArticleCreatePage'
import { ArticleEditPage } from '@/features/articles/pages/ArticleEditPage'
import { CategoryListPage } from '@/features/categories/pages/CategoryListPage'
import { TagListPage } from '@/features/tags/pages/TagListPage'
import { SettingsPage } from '@/features/settings/pages/SettingsPage'
import { NotFoundPage } from '@/shared/pages/NotFoundPage'

export const router = createBrowserRouter([
  {
    path: '/login',
    Component: LoginPage,
  },
  {
    path: '/',
    Component: AppLayout,
    children: [
      {
        index: true,
        element: <Navigate to="/articles" replace />,
      },
      {
        path: 'articles',
        Component: ArticleListPage,
      },
      {
        path: 'articles/new',
        Component: ArticleCreatePage,
      },
      {
        path: 'articles/:articleId',
        Component: ArticleDetailPage,
      },
      {
        path: 'articles/:articleId/edit',
        Component: ArticleEditPage,
      },
      {
        path: 'categories',
        Component: CategoryListPage,
      },
      {
        path: 'tags',
        Component: TagListPage,
      },
      {
        path: 'settings',
        Component: SettingsPage,
      },
      {
        path: '*',
        Component: NotFoundPage,
      },
    ],
  },
])
