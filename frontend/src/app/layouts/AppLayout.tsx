import { Outlet } from 'react-router'

import { AppHeader } from './AppHeader'
import { AppSidebar } from './AppSidebar'

import {
  SidebarInset,
  SidebarProvider,
} from '@/shared/ui/sidebar'

export function AppLayout() {
  return (
    <SidebarProvider>
      <AppSidebar />

      <SidebarInset>
        <AppHeader />

        <div className="flex-1 p-4 md:p-6">
          <Outlet />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}