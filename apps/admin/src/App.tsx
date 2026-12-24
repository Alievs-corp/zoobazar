import type { ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Provider } from 'react-redux'
import { Toaster } from '@/components/ui/sonner'
import { store } from '@/store'
import AdminRoute from '@/routes/AdminRoute'
import PublicRoute from '@/routes/PublicRoute'
import AdminLayout from '@/components/layout/AdminLayout'
import LoginPage from '@/features/auth/LoginPage'
import DashboardPage from '@/pages/DashboardPage'
import ProductsPage from '@/features/products/ProductsPage'
import ProductFormPage from '@/features/products/ProductFormPage'
import ProductImportPage from '@/features/products/ProductImportPage'
import InventoryPage from '@/features/inventory/InventoryPage'
import OrdersPage from '@/features/orders/OrdersPage'
import OrderDetailPage from '@/features/orders/OrderDetailPage'
import ModulePage from '@/features/modules/ModulePage'
import { MODULES } from '@/features/modules/modules'
import CategoriesPage from '@/features/catalogue/CategoriesPage'
import BrandsPage from '@/features/catalogue/BrandsPage'
import ContentBuilderPage from '@/features/content/ContentBuilderPage'
import type { Section } from '@/utils/permissions'

function Guarded({ section, children }: { section: Section; children: ReactNode }) {
  return (
    <AdminRoute section={section}>
      <AdminLayout>{children}</AdminLayout>
    </AdminRoute>
  )
}

function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        }
      />
      <Route
        path="/"
        element={
          <Guarded section="dashboard">
            <DashboardPage />
          </Guarded>
        }
      />
      <Route
        path="/products"
        element={
          <Guarded section="products">
            <ProductsPage />
          </Guarded>
        }
      />
      <Route
        path="/products/import"
        element={
          <Guarded section="products">
            <ProductImportPage />
          </Guarded>
        }
      />
      <Route
        path="/products/new"
        element={
          <Guarded section="products">
            <ProductFormPage />
          </Guarded>
        }
      />
      <Route
        path="/products/:id"
        element={
          <Guarded section="products">
            <ProductFormPage />
          </Guarded>
        }
      />
      <Route
        path="/inventory"
        element={
          <Guarded section="inventory">
            <InventoryPage />
          </Guarded>
        }
      />
      <Route
        path="/categories"
        element={
          <Guarded section="categories">
            <CategoriesPage />
          </Guarded>
        }
      />
      <Route
        path="/brands"
        element={
          <Guarded section="brands">
            <BrandsPage />
          </Guarded>
        }
      />
      <Route
        path="/orders"
        element={
          <Guarded section="orders">
            <OrdersPage />
          </Guarded>
        }
      />
      <Route
        path="/orders/:id"
        element={
          <Guarded section="orders">
            <OrderDetailPage />
          </Guarded>
        }
      />
      <Route path="/content" element={<Navigate to="/content/home" replace />} />
      <Route
        path="/content/home"
        element={
          <Guarded section="content">
            <ContentBuilderPage key="home" scope="home" />
          </Guarded>
        }
      />
      <Route
        path="/content/announcement"
        element={
          <Guarded section="content">
            <ContentBuilderPage key="announcement" scope="announcement" />
          </Guarded>
        }
      />
      <Route
        path="/content/pages"
        element={
          <Guarded section="content">
            <ContentBuilderPage key="pages" scope="pages" />
          </Guarded>
        }
      />
      {MODULES.map((module) => (
        <Route
          key={module.key}
          path={module.path}
          element={
            <Guarded section={module.section}>
              <ModulePage module={module} />
            </Guarded>
          }
        />
      ))}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <Provider store={store}>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
      <Toaster />
    </Provider>
  )
}
