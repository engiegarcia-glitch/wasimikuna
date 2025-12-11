"use client"

import { useEffect, useState } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { School, Package, ClipboardList, Users, TrendingUp } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { usuariosAPI, institucionesAPI, productosAPI, ordenesAPI, recepcionesAPI, afiliadosAPI } from "@/lib/api"
import { ProtectedRoute } from "@/components/protected-route"
import { Skeleton } from "@/components/ui/skeleton"

interface KPICard {
  title: string
  value: number | string
  icon: React.ReactNode
  color: string
  loading: boolean
}

export default function HomePage() {
  const [stats, setStats] = useState({
    usuarios: 0,
    instituciones: 0,
    productos: 0,
    ordenes: 0,
    recepciones: 0,
    afiliados: 0,
  })
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()

  useEffect(() => {
    async function loadStats() {
      try {
        const [usuarios, instituciones, productos, ordenes, recepciones, afiliados] = await Promise.all([
          usuariosAPI.getAll(),
          institucionesAPI.getAll(),
          productosAPI.getAll(),
          ordenesAPI.getAll(),
          recepcionesAPI.getAll(),
          afiliadosAPI.getAll(),
        ])

        setStats({
          usuarios: usuarios?.length || 0,
          instituciones: instituciones?.length || 0,
          productos: productos?.length || 0,
          ordenes: ordenes?.length || 0,
          recepciones: recepciones?.length || 0,
          afiliados: afiliados?.length || 0,
        })
      } catch (error) {
        console.error("Error loading stats:", error)
        toast({
          title: "Error",
          description: "No se pudieron cargar las estadísticas",
          variant: "destructive",
        })
      } finally {
        setLoading(false)
      }
    }

    loadStats()
  }, [toast])

  const kpiCards: KPICard[] = [
    {
      title: "Instituciones",
      value: stats.instituciones,
      icon: <School className="h-8 w-8" />,
      color: "bg-blue-50 border-blue-200",
      loading,
    },
    {
      title: "Afiliados/Proveedores",
      value: stats.afiliados,
      icon: <Users className="h-8 w-8" />,
      color: "bg-green-50 border-green-200",
      loading,
    },
    {
      title: "Productos",
      value: stats.productos,
      icon: <Package className="h-8 w-8" />,
      color: "bg-amber-50 border-amber-200",
      loading,
    },
    {
      title: "Órdenes de Compra",
      value: stats.ordenes,
      icon: <ClipboardList className="h-8 w-8" />,
      color: "bg-pink-50 border-pink-200",
      loading,
    },
  ]

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-8">
          {/* Header */}
          <div className="space-y-2">
            <h1 className="text-4xl font-bold text-slate-900">Bienvenido a Wasimikuna</h1>
            <p className="text-lg text-slate-600">Sistema Nacional de Alimentación Escolar del Perú</p>
          </div>

          {/* KPI Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {kpiCards.map((card, index) => (
              <Card key={index} className={`border-2 ${card.color} hover:shadow-lg transition-shadow`}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium text-slate-600">{card.title}</CardTitle>
                  <div className="text-slate-700">{card.icon}</div>
                </CardHeader>
                <CardContent>
                  {card.loading ? (
                    <Skeleton className="h-8 w-16" />
                  ) : (
                    <div className="text-3xl font-bold text-slate-900">{card.value}</div>
                  )}
                  <p className="text-xs text-slate-500 mt-2">Total registrado</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Activity Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Actividad Reciente
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-4 border-b">
                  <div>
                    <p className="font-medium">Recepciones</p>
                    <p className="text-sm text-slate-500">{stats.recepciones} entregas registradas</p>
                  </div>
                  <span className="text-2xl font-bold text-green-600">{stats.recepciones}</span>
                </div>
                <div className="text-center py-6 text-slate-500">
                  <p>Los datos se actualizan en tiempo real</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
