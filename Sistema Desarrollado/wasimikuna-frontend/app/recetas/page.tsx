"use client"

import { useEffect, useState } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Plus } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { platosAPI } from "@/lib/api"
import Link from "next/link"

interface Plato {
  platoId: number
  nombre: string
  regionOrigen?: string
  aporteCalorico?: number
  aporteProteico?: number
  aporteHierro?: number
  recetaTexto?: string
}

export default function RecetasPage() {
  const [platos, setPlatos] = useState<Plato[]>([])
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()

  useEffect(() => {
    loadPlatos()
  }, [])

  const loadPlatos = async () => {
    try {
      setLoading(true)
      const data = await platosAPI.getAll()
      setPlatos(data)
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo cargar los platos",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Gestión de Menús y Recetas</h1>
              <p className="text-muted-foreground mt-1">Administra los platos y sus ingredientes</p>
            </div>
            <Link href="/recetas/nuevo">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Nuevo Plato
              </Button>
            </Link>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Listado de Platos</CardTitle>
              <CardDescription>Platos registrados en el sistema</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-8 text-muted-foreground">Cargando...</div>
              ) : platos.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">No hay platos registrados</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nombre</TableHead>
                      <TableHead>Región</TableHead>
                      <TableHead>Calorías (kcal)</TableHead>
                      <TableHead>Proteínas (g)</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {platos.map((plato) => (
                      <TableRow key={plato.platoId}>
                        <TableCell className="font-medium">{plato.nombre}</TableCell>
                        <TableCell>{plato.regionOrigen || "-"}</TableCell>
                        <TableCell>{plato.aporteCalorico ? `${plato.aporteCalorico} kcal` : "-"}</TableCell>
                        <TableCell>{plato.aporteProteico ? `${plato.aporteProteico} g` : "-"}</TableCell>
                        <TableCell className="text-right">
                          <Link href={`/recetas/${plato.platoId}`}>
                            <Button variant="outline" size="sm">
                              Editar Receta
                            </Button>
                          </Link>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
