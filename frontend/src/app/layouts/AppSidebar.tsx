import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/shared/ui/sidebar";
import { FileText, Folder, IterationCcw, Plus, Settings, Tags } from "lucide-react";
import { NavLink, useLocation } from "react-router";

const navigationItems = [
    {
        title: "記事一覧",
        url: "/articles",
        icon: FileText,
    },
    {
        title: "カテゴリ管理",
        url: "/categories",
        icon: Folder,
    },
    {
        title: "タグ管理",
        url: "/tags",
        icon: Tags,
    },
    {
        title: "設定",
        url: "/settings",
        icon: Settings,
    },
]

export function AppSidebar(){
    const { pathname } = useLocation()
    const { isMobile, setOpenMobile } = useSidebar()

    function handleNavigation() {
        if (isMobile) {
            setOpenMobile(false)
        }
    }

    return (
        <Sidebar>
            <SidebarHeader className="p-4">
                <span className="text-xl font-bold">
                    StackNote
                </span>

                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            render={<NavLink to="/articles/new" end/>}
                            isActive={pathname === "/articles/new"}
                            onClick={handleNavigation}
                        >
                            <Plus />
                            <span>記事作成</span>
                        </SidebarMenuButton>
                    </SidebarMenuItem> 
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <SidebarGroup>
                    <SidebarGroupLabel>
                        メニュー
                    </SidebarGroupLabel>

                    <SidebarGroupContent>
                        <SidebarMenu>
                            {navigationItems.map((item) => {
                                const isActive =
                                (pathname === item.url ||
                                    pathname.startsWith(`${item.url}/`)) &&
                                pathname !== '/articles/new'

                                return (
                                    <SidebarMenuItem key={item.url}>
                                        <SidebarMenuButton
                                            render={
                                                <NavLink
                                                to={item.url}
                                                end
                                                />   
                                            }
                                            isActive={isActive}
                                            onClick={handleNavigation}
                                        >
                                            <item.icon />
                                            <span>{item.title}</span>
                                        </SidebarMenuButton>
                                    </SidebarMenuItem>
                                )
                            })}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>
        </Sidebar>
    )
}