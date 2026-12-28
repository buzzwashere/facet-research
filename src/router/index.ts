import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'

declare module 'vue-router' {
  interface RouteMeta {
    title: string
    /** Set on pages whose URL query holds the current search. */
    search?: boolean
    /** Set on pages that show the plain search field at the top. */
    searchField?: boolean
    /** Set on pages without a visible title, so screen readers still get a heading. */
    hiddenTitle?: boolean
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView, meta: { title: 'Overview' } },
    {
      path: '/sidebar',
      name: 'sidebar',
      component: () => import('@/views/SidebarView.vue'),
      meta: { title: 'Sidebar', search: true, searchField: true, hiddenTitle: true },
    },
    {
      path: '/toolbar',
      name: 'toolbar',
      component: () => import('@/views/ToolbarView.vue'),
      meta: { title: 'Toolbar', search: true, searchField: true, hiddenTitle: true },
    },
    {
      path: '/tray',
      name: 'tray',
      component: () => import('@/views/TrayView.vue'),
      meta: { title: 'Filter tray', search: true, searchField: true, hiddenTitle: true },
    },
    {
      path: '/search-box',
      name: 'search-box',
      component: () => import('@/views/SearchBoxView.vue'),
      meta: { title: 'Search box', search: true, hiddenTitle: true },
    },
    {
      path: '/category',
      name: 'category',
      component: () => import('@/views/CategoryView.vue'),
      meta: { title: 'Category', search: true, searchField: true },
    },
    {
      path: '/query-builder',
      name: 'query-builder',
      component: () => import('@/views/QueryBuilderView.vue'),
      meta: { title: 'Query builder' },
    },
    {
      // The question is in the path, so Back returns to the one before.
      path: '/guided/:step?',
      name: 'guided',
      component: () => import('@/views/GuidedView.vue'),
      meta: { title: 'Guided questions', search: true },
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  // Filtering changes only the query, and should not move the page.
  scrollBehavior: (to, from, saved) => saved ?? (to.path === from.path ? false : { top: 0 }),
})

router.afterEach((to) => {
  document.title = `${to.meta.title} | Facet Research`
})

export default router
