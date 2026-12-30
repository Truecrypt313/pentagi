import { Outlet } from 'react-router-dom';

import { MainSidebar } from '@/robotics/sidebar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';

function MainLayout() {
    return (
        <SidebarProvider>
            <MainSidebar />
            <SidebarInset>
                <Outlet />
            </SidebarInset>
        </SidebarProvider>
    );
}

export default MainLayout;
