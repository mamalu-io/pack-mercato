import React from 'react'
import { Container } from 'lucide-react'

export const metadata = {
  requireAuth: true,
  requireFeatures: ['container_load_optimizer.analyses.view'],
  pageTitle: 'Container load analyses',
  pageGroup: 'Logistics',
  pageOrder: 500,
  icon: React.createElement(Container, { className: 'size-4' }),
}
