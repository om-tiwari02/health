import { lazy } from 'react'
export default [
  { path: '/care/plans', component: lazy(() => import('./pages/Plans.jsx')), roles: ['patient'] },
  {
    path: '/care/plans/:planId',
    component: lazy(() => import('./pages/Plan.jsx')),
    roles: ['patient'],
  },
  {
    path: '/care/booking/:bookingId',
    component: lazy(() => import('./pages/Booking.jsx')),
    roles: ['patient'],
  },
  {
    path: '/care/reminders',
    component: lazy(() => import('./pages/Reminders.jsx')),
    roles: ['patient'],
  },
  {
    path: '/care/profile',
    component: lazy(() => import('./pages/Profile.jsx')),
    roles: ['patient'],
  },
  {
    path: '/care/admin/slots',
    component: lazy(() => import('./pages/Slots.jsx')),
    roles: ['hospital_admin'],
  },
  {
    path: '/care/admin/rates',
    component: lazy(() => import('./pages/Rates.jsx')),
    roles: ['hospital_admin'],
  },
  {
    path: '/care/admin/bookings',
    component: lazy(() => import('./pages/Bookings.jsx')),
    roles: ['hospital_admin'],
  },
]
