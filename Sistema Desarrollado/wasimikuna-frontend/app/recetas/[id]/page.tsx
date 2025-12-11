"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ProtectedRoute } from "@/components/protected-route"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Plus, Trash2, ArrowLeft, Save } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { platosAPI, productosAPI, recetasAPI } from "@/lib/api"

interface Producto {
  productoId: number
  nombre: string
  unidadMedida: string
}

interface Ingrediente {
  producto: Producto
  cantidad: number
}

export default function EditorRecetaPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const isNew = params.id === "nuevo"

  const [nombre, setNombre] = useState("")
  const [region, setRegion] = useState("")
  const [aporteCalorico, setAporteCalorico] = useState("")
  const [aporteProteico, setAporteProteico] = useState("")

  const [productos, setProductos] = useState<Producto[]>([])
  const [selectedProductoId, setSelectedProductoId] = useState<string>("")
  const [cantidad, setCantidad] = useState("")
  const [ingredientes, setIngredientes] = useState<Ingrediente[]>([])

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadProductos()
    if (!isNew) {
      loadPlato()
    }
  }, [isNew, params.id])

  const loadProductos = async () => {
    try {
      const data = await productosAPI.getAll()
      setProductos(data)
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo cargar los productos",
        variant: "destructive",
      })
    }
  }

  const loadPlato = async () => {
    try {
      setLoading(true)
      const plato = await platosAPI.getById(Number(params.id))
      console.log("Plato loaded:", plato)
      setNombre(plato.nombre || "")
      setRegion(plato.regionOrigen || "")
      setAporteCalorico(plato.aporteCalorico ? plato.aporteCalorico.toString() : "")
      setAporteProteico(plato.aporteProteico ? plato.aporteProteico.toString() : "")

      const recetas = await recetasAPI.getByPlato(Number(params.id))
      console.log("Recetas loaded:", recetas)
      const loadedIngredientes = recetas.map((r: any) => ({
        producto: r.producto,
        cantidad: r.cantidadPorRacion,
      }))
      setIngredientes(loadedIngredientes)
    } catch (error) {
      console.error("Error loading plato:", error)
      toast({
        title: "Error",
        description: "No se pudo cargar el plato",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleAddIngrediente = () => {
    if (!selectedProductoId || !cantidad) {
      toast({
        title: "Error",
        description: "Selecciona un producto e ingresa la cantidad",
        variant: "destructive",
      })
      return
    }

    const producto = productos.find((p) => p.productoId === Number(selectedProductoId))
    if (!producto) return

    const exists = ingredientes.some((ing) => ing.producto.productoId === producto.productoId)
    if (exists) {
      toast({
        title: "Error",
        description: "Este producto ya está en la lista",
        variant: "destructive",
      })
      return
    }

    setIngredientes([...ingredientes, { producto, cantidad: Number.parseFloat(cantidad) }])
    setSelectedProductoId("")
    setCantidad("")
  }

  const handleRemoveIngrediente = (productoId: number) => {
    setIngredientes(ingredientes.filter((ing) => ing.producto.productoId !== productoId))
  }

  const handleSave = async () => {
    if (!nombre || !region || !aporteCalorico || !aporteProteico) {
      toast({
        title: "Error",
        description: "Completa todos los campos del plato",
        variant: "destructive",
      })
      return
    }

    if (ingredientes.length === 0) {
      toast({
        title: "Error",
        description: "Agrega al menos un ingrediente",
        variant: "destructive",
      })
      return
    }

    try {
      setSaving(true)

      const platoData = {
        nombre,
        regionOrigen: region,
        aporteCalorico: Number.parseFloat(aporteCalorico),
        aporteProteico: Number.parseFloat(aporteProteico),
      }

      let platoId: number
      if (isNew) {
        const newPlato = await platosAPI.create(platoData)
        platoId = newPlato.platoId
      } else {
        await platosAPI.update(Number(params.id), platoData)
        platoId = Number(params.id)
      }

      // Si es edición, eliminar recetas anteriores
      if (!isNew) {
        // Obtener las recetas actuales y eliminarlas
        const recetasActuales = await recetasAPI.getByPlato(platoId)
        for (const receta of recetasActuales) {
          await recetasAPI.delete(receta.recetaId)
        }
      }

      // Agregar las nuevas recetas
      for (const ingrediente of ingredientes) {
        await recetasAPI.create({
          plato: { platoId },
          producto: { productoId: ingrediente.producto.productoId },
          cantidadPorRacion: ingrediente.cantidad,
        })
      }

      toast({
        title: "Éxito",
        description: "Receta guardada correctamente",
      })

      router.push("/recetas")
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo guardar la receta",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <div className="text-center py-8">Cargando...</div>
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-6 max-w-4xl">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => router.push("/recetas")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-foreground">{isNew ? "Crear Nuevo Plato" : "Editar Plato"}</h1>
              <p className="text-muted-foreground mt-1">Define el plato y sus ingredientes</p>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Información del Plato</CardTitle>
              <CardDescription>Datos nutricionales y de origen</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="nombre">Nombre del Plato</Label>
                  <Input
                    id="nombre"
                    placeholder="Ej: Ceviche de pescado"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="region">Región</Label>
                  <Select value={region || ""} onValueChange={setRegion}>
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccionar región" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Costa">Costa</SelectItem>
                      <SelectItem value="Sierra">Sierra</SelectItem>
                      <SelectItem value="Selva">Selva</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="calorias">Aporte Calórico (kcal)</Label>
                  <Input
                    id="calorias"
                    type="number"
                    placeholder="350"
                    value={aporteCalorico}
                    onChange={(e) => setAporteCalorico(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="proteinas">Aporte Proteico (g)</Label>
                  <Input
                    id="proteinas"
                    type="number"
                    placeholder="25"
                    value={aporteProteico}
                    onChange={(e) => setAporteProteico(e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Ingredientes de la Receta</CardTitle>
              <CardDescription>Agrega los productos que componen este plato</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <div className="flex-1">
                  <Select value={selectedProductoId} onValueChange={setSelectedProductoId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Buscar producto..." />
                    </SelectTrigger>
                    <SelectContent>
                      {productos.map((producto) => (
                        <SelectItem key={producto.productoId} value={producto.productoId.toString()}>
                          {producto.nombre} ({producto.unidadMedida})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="w-32">
                  <Input
                    type="number"
                    placeholder="Cantidad"
                    value={cantidad}
                    onChange={(e) => setCantidad(e.target.value)}
                    step="0.01"
                  />
                </div>
                <Button onClick={handleAddIngrediente} type="button">
                  <Plus className="h-4 w-4 mr-2" />
                  Agregar
                </Button>
              </div>

              {ingredientes.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Producto</TableHead>
                      <TableHead>Cantidad</TableHead>
                      <TableHead>Unidad</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ingredientes.map((ingrediente) => (
                      <TableRow key={ingrediente.producto.productoId}>
                        <TableCell className="font-medium">{ingrediente.producto.nombre}</TableCell>
                        <TableCell>{ingrediente.cantidad}</TableCell>
                        <TableCell>{ingrediente.producto.unidadMedida}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveIngrediente(ingrediente.producto.productoId)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-muted-foreground border-2 border-dashed rounded-lg">
                  No hay ingredientes agregados
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => router.push("/recetas")}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              <Save className="h-4 w-4 mr-2" />
              {saving ? "Guardando..." : "Guardar Receta Completa"}
            </Button>
          </div>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
