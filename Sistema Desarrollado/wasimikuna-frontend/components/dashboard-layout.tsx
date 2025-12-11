"use client"

import type React from "react"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import Image from "next/image"
import { cn } from "@/lib/utils"
import { Home, School, Package, ClipboardList, Utensils, Users, Menu, X, LogOut, ChefHat, Building2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/contexts/auth-context"

const menuItems = [
  {
    href: "/",
    label: "Inicio",
    icon: Home,
    roles: ["ADMIN_SYS", "DIRECTOR_COLEGIO", "MONITOR_CALIDAD", "OPERADOR_LOGISTICA"],
  },
  { href: "/instituciones", label: "Gestión Institucional", icon: School, roles: ["ADMIN_SYS", "MONITOR_CALIDAD"] },
  { href: "/afiliados", label: "Afiliados", icon: Building2, roles: ["ADMIN_SYS", "OPERADOR_LOGISTICA"] },
  { href: "/logistica", label: "Logística", icon: Package, roles: ["ADMIN_SYS", "OPERADOR_LOGISTICA"] },
  { href: "/operaciones", label: "Operaciones", icon: ClipboardList, roles: ["ADMIN_SYS", "OPERADOR_LOGISTICA"] },
  { href: "/nutricion", label: "Nutrición", icon: Utensils, roles: ["ADMIN_SYS", "NUTRICIONISTA"] },
  { href: "/recetas", label: "Menús y Recetas", icon: ChefHat, roles: ["ADMIN_SYS", "NUTRICIONISTA"] },
  { href: "/usuarios", label: "Calidad y Usuarios", icon: Users, roles: ["ADMIN_SYS"] },
]

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { user, logout } = useAuth()

  const visibleMenuItems = menuItems.filter((item) => user?.rol?.nombre && item.roles.includes(user.rol.nombre))

  return (
    <div className="flex h-screen bg-background">
      {/* Mobile menu button */}
      <Button
        variant="ghost"
        size="icon"
        className="fixed top-4 left-4 z-50 lg:hidden"
        onClick={() => setSidebarOpen(!sidebarOpen)}
      >
        {sidebarOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </Button>

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-64 bg-sidebar border-r border-sidebar-border transform transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static",
          sidebarOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex flex-col h-full">
          <div className="p-6 border-b border-sidebar-border">
            <Link href="/" className="block mb-4 flex justify-center hover:opacity-80 transition-opacity">
              <Image
                src="/logo.jpg"
                alt="Wasimikuna Logo"
                width={120}
                height={60}
                className="h-auto w-auto max-w-full"
              />
            </Link>
            {user && (
              <div className="mt-4 pt-4 border-t border-sidebar-border">
                <p className="text-sm font-medium text-sidebar-foreground">
                  {user.username}
                </p>
                <p className="text-xs text-sidebar-foreground/60">{user.rol.nombre.replace(/_/g, " ")}</p>
              </div>
            )}
          </div>
          <nav className="flex-1 p-4 space-y-1">
            {visibleMenuItems.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-lg transition-colors",
                    isActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground",
                  )}
                >
                  <Icon className="h-5 w-5" />
                  {item.label}
                </Link>
              )
            })}
          </nav>
          <div className="p-4 border-t border-sidebar-border">
            <Button
              variant="ghost"
              className="w-full justify-start text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
              onClick={logout}
            >
              <LogOut className="h-5 w-5 mr-3" />
              Cerrar Sesión
            </Button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <div className="container mx-auto p-6 lg:p-8">{children}</div>
      </main>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}
    </div>
  )
}
