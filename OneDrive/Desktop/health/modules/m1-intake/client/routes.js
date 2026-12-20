import { lazy } from 'react'
export default [
  { path: '/intake/chat', component: lazy(() => import('./pages/Chat.jsx')), roles: ['patient'] },
  { path: '/intake/form', component: lazy(() => import('./pages/Intake.jsx')), roles: ['patient'] },
  {
    path: '/intake/report',
    component: lazy(() => import('./pages/Report.jsx')),
    roles: ['patient'],
  },
  {
    path: '/intake/eligibility',
    component: lazy(() => import('./pages/Eligibility.jsx')),
    roles: ['patient'],
  },
  {
    path: '/intake/generic',
    component: lazy(() => import('./pages/Generic.jsx')),
    roles: ['patient'],
  },
  {
    path: '/intake/case/:caseId',
    component: lazy(() => import('./pages/Case.jsx')),
    roles: ['patient'],
  },
  {
    path: '/intake/emergency',
    component: lazy(() => import('./pages/Emergency.jsx')),
    roles: ['patient'],
  },
]
