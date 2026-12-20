import { lazy } from 'react'
export default [
  { path: '/discover', component: lazy(() => import('./pages/Discover.jsx')), roles: ['patient'] },
  {
    path: '/discover/facility/:id',
    component: lazy(() => import('./pages/Facility.jsx')),
    roles: ['patient'],
  },
  {
    path: '/discover/compare',
    component: lazy(() => import('./pages/Compare.jsx')),
    roles: ['patient'],
  },
  {
    path: '/discover/recommend',
    component: lazy(() => import('./pages/Recommend.jsx')),
    roles: ['patient'],
  },
]
