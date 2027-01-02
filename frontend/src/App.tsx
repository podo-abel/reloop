import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import { ShopProvider } from './shop/ShopContext'
import RequireAuth from './auth/RequireAuth'
import MaintenanceGate from './components/MaintenanceGate'
import PublicLayout from './components/PublicLayout'
import HomePage from './pages/HomePage'
import ExplorePage from './pages/ExplorePage'
import ListingPage from './pages/ListingPage'
import MyListingsPage from './pages/MyListingsPage'
import MessagesPage from './pages/MessagesPage'
import SignInPage from './pages/SignInPage'
import SignUpPage from './pages/SignUpPage'
import CartPage from './pages/CartPage'
import ChangePasswordPage from './pages/ChangePasswordPage'
import CheckoutReturnPage from './pages/CheckoutReturnPage'
import OrdersPage from './pages/OrdersPage'
import PayoutPage from './pages/PayoutPage'
import CompleteProfilePage from './pages/CompleteProfilePage'
import ProfilePage from './pages/ProfilePage'
import InfoPage from './pages/InfoPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import SavedPage from './pages/SavedPage'
import SellerPage from './pages/SellerPage'
import SellPage from './pages/SellPage'
import WorkerOverviewPage from './pages/WorkerOverviewPage'
import WorkerReviewPage from './pages/WorkerReviewPage'
import WorkerReportsPage from './pages/WorkerReportsPage'
import WorkerReportPage from './pages/WorkerReportPage'
import AdminOverviewPage from './pages/AdminOverviewPage'
import AdminOrdersPage from './pages/AdminOrdersPage'
import AdminProductPage from './pages/AdminProductPage'
import AdminProductsPage from './pages/AdminProductsPage'
import AdminStatisticsPage from './pages/AdminStatisticsPage'
import AdminSystemPage from './pages/AdminSystemPage'
import AdminUsersPage from './pages/AdminUsersPage'
import AdminCategoriesPage from './pages/AdminCategoriesPage'
import AdminActivityPage from './pages/AdminActivityPage'
import NotFoundPage from './pages/NotFoundPage'

export default function App() {
  return (
    <AuthProvider>
      <ShopProvider>
        <BrowserRouter>
          <MaintenanceGate>
            <Routes>
              {/* Public pages with the marketplace header and footer */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/explore" element={<ExplorePage />} />
                <Route path="/listings/:id" element={<ListingPage />} />
                <Route path="/sellers/:id" element={<SellerPage />} />

                {/* Customers only. Visitors are sent to sign in first. */}
                <Route
                  path="/cart"
                  element={
                    <RequireAuth roles={['customer']}>
                      <CartPage />
                    </RequireAuth>
                  }
                />
                {/* Chapa sends the buyer here after paying, with ?tx_ref=... */}
                <Route
                  path="/checkout/return"
                  element={
                    <RequireAuth roles={['customer']}>
                      <CheckoutReturnPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/orders"
                  element={
                    <RequireAuth roles={['customer']}>
                      <OrdersPage />
                    </RequireAuth>
                  }
                />
                {/* Where a seller receives online payments. */}
                <Route
                  path="/payout"
                  element={
                    <RequireAuth roles={['customer']}>
                      <PayoutPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/saved"
                  element={
                    <RequireAuth roles={['customer']}>
                      <SavedPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/sell"
                  element={
                    <RequireAuth roles={['customer']}>
                      <SellPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/my-listings"
                  element={
                    <RequireAuth roles={['customer']}>
                      <MyListingsPage />
                    </RequireAuth>
                  }
                />
                {/* The same form as "Sell an item", filled in with the listing's details. */}
                <Route
                  path="/my-listings/:id/edit"
                  element={
                    <RequireAuth roles={['customer']}>
                      <SellPage />
                    </RequireAuth>
                  }
                />

                {/* The chat list. With an id, that chat is open next to the list. */}
                <Route
                  path="/messages"
                  element={
                    <RequireAuth roles={['customer']}>
                      <MessagesPage />
                    </RequireAuth>
                  }
                />
                <Route
                  path="/messages/:id"
                  element={
                    <RequireAuth roles={['customer']}>
                      <MessagesPage />
                    </RequireAuth>
                  }
                />

                <Route
                  path="/profile"
                  element={
                    <RequireAuth roles={['customer']}>
                      <ProfilePage />
                    </RequireAuth>
                  }
                />

                {/* Text pages from the footer. */}
                <Route path="/about" element={<InfoPage name="about" />} />
                <Route path="/how-we-check" element={<InfoPage name="howWeCheck" />} />
                <Route path="/selling" element={<InfoPage name="selling" />} />
                <Route path="/safety" element={<InfoPage name="safety" />} />
                <Route path="/contact" element={<InfoPage name="contact" />} />
                <Route path="/terms" element={<InfoPage name="terms" />} />
                <Route path="/privacy" element={<InfoPage name="privacy" />} />

                <Route path="*" element={<NotFoundPage />} />
              </Route>

              <Route path="/sign-in" element={<SignInPage />} />
              <Route path="/sign-up" element={<SignUpPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route
                path="/complete-profile"
                element={
                  <RequireAuth roles={['customer']}>
                    <CompleteProfilePage />
                  </RequireAuth>
                }
              />

              {/* New staff come here first, to replace their starting password. */}
              <Route
                path="/change-password"
                element={
                  <RequireAuth>
                    <ChangePasswordPage />
                  </RequireAuth>
                }
              />

              {/* Staff dashboards. Laravel checks the role again on every request. */}
              <Route
                path="/worker"
                element={
                  <RequireAuth roles={['worker']}>
                    <WorkerOverviewPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/worker/listings/:id"
                element={
                  <RequireAuth roles={['worker']}>
                    <WorkerReviewPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/worker/reports"
                element={
                  <RequireAuth roles={['worker']}>
                    <WorkerReportsPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/worker/reports/:id"
                element={
                  <RequireAuth roles={['worker']}>
                    <WorkerReportPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin"
                element={
                  <RequireAuth roles={['admin']}>
                    <AdminOverviewPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <RequireAuth roles={['admin']}>
                    <AdminUsersPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin/products"
                element={
                  <RequireAuth roles={['admin']}>
                    <AdminProductsPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin/products/:id"
                element={
                  <RequireAuth roles={['admin']}>
                    <AdminProductPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin/orders"
                element={
                  <RequireAuth roles={['admin']}>
                    <AdminOrdersPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin/statistics"
                element={
                  <RequireAuth roles={['admin']}>
                    <AdminStatisticsPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin/categories"
                element={
                  <RequireAuth roles={['admin']}>
                    <AdminCategoriesPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin/activity"
                element={
                  <RequireAuth roles={['admin']}>
                    <AdminActivityPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/admin/system"
                element={
                  <RequireAuth roles={['admin']}>
                    <AdminSystemPage />
                  </RequireAuth>
                }
              />
            </Routes>
          </MaintenanceGate>
        </BrowserRouter>
      </ShopProvider>
    </AuthProvider>
  )
}
