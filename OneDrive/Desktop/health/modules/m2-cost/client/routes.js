import { lazy } from 'react'
export default [
  {
    path: '/cost/estimate',
    component: lazy(() => import('./pages/Estimate.jsx')),
    roles: ['patient'],
  },
  {
    path: '/cost/result/:estimateId',
    component: lazy(() => import('./pages/Result.jsx')),
    roles: ['patient'],
  },
  {
    path: '/cost/optimized/:estimateId',
    component: lazy(() => import('./pages/Optimized.jsx')),
    roles: ['patient'],
  },
  { path: '/cost/audit', component: lazy(() => import('./pages/Audit.jsx')), roles: ['patient'] },
  {
    path: '/cost/audit/:auditId',
    component: lazy(() => import('./pages/Review.jsx')),
    roles: ['patient'],
  },
]
