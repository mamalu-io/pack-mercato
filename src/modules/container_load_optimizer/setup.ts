import type { ModuleSetupConfig } from '@open-mercato/shared/modules/setup'

export const setup: ModuleSetupConfig = {
  defaultRoleFeatures: {
    superadmin: ['container_load_optimizer.*'],
    admin: ['container_load_optimizer.*'],
    employee: ['container_load_optimizer.*'],
  },
}

export default setup
