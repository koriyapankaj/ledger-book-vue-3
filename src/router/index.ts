import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '@/stores/auth';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      redirect: '/dashboard',
    },
    {
      path: '/login',
      name: 'Login',
      component: () => import('@/views/auth/LoginView.vue'),
      meta: { requiresGuest: true },
    },
    {
      path: '/register',
      name: 'Register',
      component: () => import('@/views/auth/RegisterView.vue'),
      meta: { requiresGuest: true },
    },
    {
      path: '/verify-email',
      name: 'VerifyEmail',
      component: () => import('@/views/auth/VerifyEmailView.vue'),
      meta: { requiresGuest: true },
    },
    // Open to everyone: a logged-in Google user sets a first password through the same link.
    {
      path: '/forgot-password',
      name: 'ForgotPassword',
      component: () => import('@/views/auth/ForgotPasswordView.vue'),
    },
    {
      path: '/reset-password',
      name: 'ResetPassword',
      component: () => import('@/views/auth/ResetPasswordView.vue'),
    },
    {
      path: '/dashboard',
      name: 'Dashboard',
      component: () => import('@/views/dashboard/DashboardView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/accounts',
      name: 'Accounts',
      component: () => import('@/views/accounts/AccountsView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/transactions',
      name: 'Transactions',
      component: () => import('@/views/transactions/TransactionsView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/monthly-bills',
      meta: { requiresAuth: true },
      // Nested, so that the menu item stays marked on both pages.
      children: [
        {
          path: '',
          name: 'MonthlyBills',
          component: () => import('@/views/bills/BillsView.vue'),
        },
        {
          path: ':id(\\d+)',
          name: 'MonthlyBill',
          component: () => import('@/views/bills/BillDetailView.vue'),
        },
      ],
    },
    {
      path: '/categories',
      name: 'Categories',
      component: () => import('@/views/categories/CategoriesView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/contacts',
      name: 'Contacts',
      component: () => import('@/views/contacts/ContactsView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/budgets',
      name: 'Budgets',
      component: () => import('@/views/budgets/BudgetsView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/profile',
      name: 'Profile',
      component: () => import('@/views/profile/ProfileView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'NotFound',
      component: () => import('@/views/NotFoundView.vue'),
    },
  ],
});

// Navigation guards
router.beforeEach((to) => {
  const authStore = useAuthStore();
  const requiresAuth = to.matched.some((record) => record.meta.requiresAuth);
  const requiresGuest = to.matched.some((record) => record.meta.requiresGuest);

  if (requiresAuth && !authStore.isAuthenticated) {
    return '/login';
  }

  if (requiresGuest && authStore.isAuthenticated) {
    return '/dashboard';
  }
});

export default router;