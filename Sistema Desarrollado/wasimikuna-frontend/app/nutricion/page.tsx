"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Plus, Pencil, Trash2, X } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { productosAPI, platosAPI, recetasAPI } from "@/lib/api"
import { ProtectedRoute } from "@/components/protected-route"

interface Producto {
  productoId: number
  nombre: string
  unidadMedida: string
  categoria: string
  descripcion?: string
}

interface Plato {
  platoId: number
  nombre: string
  regionOrigen?: string
  aporteCalorico?: number
  aporteProteico?: number
  aporteHierro?: number
  recetaTexto?: string
}

interface RecetaItem {
  productoId: number
  productName: string
  cantidad: number
  unidad: string
}

const REGIONES = ["Costa", "Sierra", "Selva"]

export default function NutricionPage() {
  const [activeTab, setActiveTab] = useState("productos")
  const [productos, setProductos] = useState<Producto[]>([])
  const [platos, setPlatos] = useState<Plato[]>([])
  const [loading, setLoading] = useState(true)

  // Productos
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [editingProducto, setEditingProducto] = useState<Producto | null>(null)
  const [deletingProductoId, setDeletingProductoId] = useState<number | null>(null)
  const [formData, setFormData] = useState({
    nombre: "",
    descripcion: "",
    unidadMedida: "",
    categoria: "",
  })

  // Platos
  const [platoDialogOpen, setPlatoDialogOpen] = useState(false)
  const [editingPlato, setEditingPlato] = useState<Plato | null>(null)
  const [platoFormData, setPlatoFormData] = useState({
    nombre: "",
    regionOrigen: "",
    aporteCalorico: 0,
    aporteProteico: 0,
    aporteHierro: 0,
  })
  const [platosDeleteId, setPlatosDeleteId] = useState<number | null>(null)
  const [platoDeleteDialogOpen, setPlatoDeleteDialogOpen] = useState(false)

  // Recetas
  const [recetaItems, setRecetaItems] = useState<RecetaItem[]>([])
  const [selectedProducto, setSelectedProducto] = useState<string>("")
  const [selectedCantidad, setSelectedCantidad] = useState<string>("")

  const { toast } = useToast()

  useEffect(() => {
    loadAllData()
  }, [])

  async function loadAllData() {
    try {
      setLoading(true)
      const [productosData, platosData] = await Promise.all([
        productosAPI.getAll(),
        platosAPI.getAll(),
      ])
      setProductos(productosData || [])
      setPlatos(platosData || [])
    } catch (error) {
      console.error("Error loading data:", error)
      toast({
        title: "Error",
        description: "No se pudieron cargar los datos",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // ========== PRODUCTOS ==========
  function openProductoDialog() {
    setEditingProducto(null)
    setFormData({ nombre: "", descripcion: "", unidadMedida: "", categoria: "" })
    setDialogOpen(true)
  }

  function openEditProductoDialog(producto: Producto) {
    setEditingProducto(producto)
    setFormData({
      nombre: producto.nombre,
      descripcion: producto.descripcion || "",
      unidadMedida: producto.unidadMedida,
      categoria: producto.categoria,
    })
    setDialogOpen(true)
  }

  async function handleProductoSubmit(e: React.FormEvent) {
    e.preventDefault()
    try {
      if (editingProducto) {
        await productosAPI.update(editingProducto.productoId, formData)
        toast({ title: "Éxito", description: "Producto actualizado correctamente" })
      } else {
        await productosAPI.create(formData)
        toast({ title: "Éxito", description: "Producto creado correctamente" })
      }
      setDialogOpen(false)
      loadAllData()
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo guardar el producto",
        variant: "destructive",
      })
    }
  }

  async function handleDeleteProducto(id: number) {
    try {
      await productosAPI.delete(id)
      toast({ title: "Éxito", description: "Producto eliminado correctamente" })
      setDeleteDialogOpen(false)
      loadAllData()
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo eliminar el producto",
        variant: "destructive",
      })
    }
  }

  // ========== PLATOS ==========
  function openPlatoDialog() {
    setEditingPlato(null)
    setPlatoFormData({ nombre: "", regionOrigen: "", aporteCalorico: 0, aporteProteico: 0, aporteHierro: 0 })
    setRecetaItems([])
    setPlatoDialogOpen(true)
  }

  function openEditPlatoDialog(plato: Plato) {
    setEditingPlato(plato)
    setPlatoFormData({
      nombre: plato.nombre,
      regionOrigen: plato.regionOrigen || "",
      aporteCalorico: plato.aporteCalorico || 0,
      aporteProteico: plato.aporteProteico || 0,
      aporteHierro: plato.aporteHierro || 0,
    })
    setRecetaItems([])
    setPlatoDialogOpen(true)
  }

  async function handlePlatoSubmit(e: React.FormEvent) {
    e.preventDefault()
    try {
      let platoId: number

      if (editingPlato) {
        await platosAPI.update(editingPlato.platoId, platoFormData)
        platoId = editingPlato.platoId
        toast({ title: "Éxito", description: "Plato actualizado correctamente" })
      } else {
        const result = await platosAPI.create(platoFormData)
        platoId = result.platoId
        toast({ title: "Éxito", description: "Plato creado correctamente" })
      }

      if (recetaItems.length > 0) {
        for (const item of recetaItems) {
          await recetasAPI.create({
            plato: { platoId },
            producto: { productoId: item.productoId },
            cantidadPorRacion: item.cantidad,
          })
        }
        toast({ title: "Éxito", description: "Recetas agregadas correctamente" })
      }

      setPlatoDialogOpen(false)
      loadAllData()
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo guardar el plato",
        variant: "destructive",
      })
    }
  }

  function addRecetaItem() {
    if (!selectedProducto || !selectedCantidad) {
      toast({
        title: "Error",
        description: "Selecciona producto y cantidad",
        variant: "destructive",
      })
      return
    }

    const producto = productos.find((p) => p.productoId === parseInt(selectedProducto))
    if (!producto) return

    setRecetaItems([
      ...recetaItems,
      {
        productoId: producto.productoId,
        productName: producto.nombre,
        cantidad: parseFloat(selectedCantidad),
        unidad: producto.unidadMedida,
      },
    ])

    setSelectedProducto("")
    setSelectedCantidad("")
  }

  function removeRecetaItem(index: number) {
    setRecetaItems(recetaItems.filter((_, i) => i !== index))
  }

  async function handleDeletePlato(id: number) {
    try {
      await platosAPI.delete(id)
      toast({ title: "Éxito", description: "Plato eliminado correctamente" })
      setPlatoDeleteDialogOpen(false)
      loadAllData()
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo eliminar el plato",
        variant: "destructive",
      })
    }
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold">Gestión de Nutrición</h1>
            <p className="text-muted-foreground">Administra productos, platos y recetas</p>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="productos">Productos</TabsTrigger>
              <TabsTrigger value="platos">Platos y Recetas</TabsTrigger>
            </TabsList>

            {/* TAB: PRODUCTOS */}
            <TabsContent value="productos" className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold">Productos</h2>
                  <p className="text-muted-foreground">Lista de productos disponibles</p>
                </div>
                <Button onClick={openProductoDialog}>
                  <Plus className="h-4 w-4 mr-2" />
                  Nuevo Producto
                </Button>
              </div>

              <Card>
                <CardContent className="pt-6">
                  {loading ? (
                    <p className="text-center py-8">Cargando...</p>
                  ) : productos.length === 0 ? (
                    <p className="text-center py-8 text-muted-foreground">No hay productos</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Nombre</TableHead>
                            <TableHead>Categoría</TableHead>
                            <TableHead>Unidad</TableHead>
                            <TableHead>Descripción</TableHead>
                            <TableHead className="text-right">Acciones</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {productos.map((p) => (
                            <TableRow key={p.productoId}>
                              <TableCell className="font-medium">{p.nombre}</TableCell>
                              <TableCell>{p.categoria}</TableCell>
                              <TableCell>{p.unidadMedida}</TableCell>
                              <TableCell className="text-sm text-slate-500">{p.descripcion}</TableCell>
                              <TableCell className="text-right flex gap-2 justify-end">
                                <Button variant="outline" size="sm" onClick={() => openEditProductoDialog(p)}>
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setDeletingProductoId(p.productoId)
                                    setDeleteDialogOpen(true)
                                  }}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* TAB: PLATOS */}
            <TabsContent value="platos" className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold">Platos y Recetas</h2>
                  <p className="text-muted-foreground">Gestiona platos con sus ingredientes</p>
                </div>
                <Button onClick={openPlatoDialog}>
                  <Plus className="h-4 w-4 mr-2" />
                  Nuevo Plato
                </Button>
              </div>

              <Card>
                <CardContent className="pt-6">
                  {loading ? (
                    <p className="text-center py-8">Cargando...</p>
                  ) : platos.length === 0 ? (
                    <p className="text-center py-8 text-muted-foreground">No hay platos</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Nombre</TableHead>
                            <TableHead>Región</TableHead>
                            <TableHead>Calorías</TableHead>
                            <TableHead>Proteínas</TableHead>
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
                              <TableCell className="text-right flex gap-2 justify-end">
                                <Button variant="outline" size="sm" onClick={() => openEditPlatoDialog(plato)}>
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setPlatosDeleteId(plato.platoId)
                                    setPlatoDeleteDialogOpen(true)
                                  }}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* DIALOG: PRODUCTO */}
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>{editingProducto ? "Editar" : "Nuevo"} Producto</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleProductoSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Nombre</Label>
                    <Input
                      value={formData.nombre}
                      onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Categoría</Label>
                    <Select value={formData.categoria} onValueChange={(value) => setFormData({ ...formData, categoria: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecciona una categoría" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PERECIBLE">Perecible</SelectItem>
                        <SelectItem value="NO_PERECIBLE">No Perecible</SelectItem>
                        <SelectItem value="CARNE_FRESCA">Carne Fresca</SelectItem>
                        <SelectItem value="VERDURA">Verdura</SelectItem>
                        <SelectItem value="LACTEO">Lácteo</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Unidad de Medida</Label>
                  <Input
                    value={formData.unidadMedida}
                    onChange={(e) => setFormData({ ...formData, unidadMedida: e.target.value })}
                    placeholder="kg, L, unidad"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Descripción</Label>
                  <Textarea
                    value={formData.descripcion}
                    onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                    rows={2}
                  />
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit">{editingProducto ? "Actualizar" : "Crear"}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          {/* DIALOG: PLATO */}
          <Dialog open={platoDialogOpen} onOpenChange={setPlatoDialogOpen}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingPlato ? "Editar" : "Nuevo"} Plato</DialogTitle>
                <DialogDescription>Incluye ingredientes y sus cantidades</DialogDescription>
              </DialogHeader>
              <form onSubmit={handlePlatoSubmit} className="space-y-6">
                <div className="space-y-4 border-b pb-6">
                  <h3 className="font-semibold">Datos del Plato</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Nombre</Label>
                      <Input
                        value={platoFormData.nombre}
                        onChange={(e) => setPlatoFormData({ ...platoFormData, nombre: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Región</Label>
                      <Select value={platoFormData.regionOrigen} onValueChange={(v) => setPlatoFormData({ ...platoFormData, regionOrigen: v })}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {REGIONES.map((r) => (
                            <SelectItem key={r} value={r}>
                              {r}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Calorías (kcal)</Label>
                      <Input
                        type="number"
                        value={platoFormData.aporteCalorico}
                        onChange={(e) => setPlatoFormData({ ...platoFormData, aporteCalorico: parseFloat(e.target.value) })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Proteínas (g)</Label>
                      <Input
                        type="number"
                        value={platoFormData.aporteProteico}
                        onChange={(e) => setPlatoFormData({ ...platoFormData, aporteProteico: parseFloat(e.target.value) })}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Hierro (mg)</Label>
                    <Input
                      type="number"
                      value={platoFormData.aporteHierro}
                      onChange={(e) => setPlatoFormData({ ...platoFormData, aporteHierro: parseFloat(e.target.value) })}
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold">Ingredientes</h3>
                  <div className="space-y-3 bg-slate-50 p-4 rounded">
                    <div className="grid grid-cols-12 gap-2">
                      <div className="col-span-6">
                        <Label className="text-sm">Producto</Label>
                        <Select value={selectedProducto} onValueChange={setSelectedProducto}>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecciona" />
                          </SelectTrigger>
                          <SelectContent>
                            {productos.map((p) => (
                              <SelectItem key={p.productoId} value={p.productoId.toString()}>
                                {p.nombre}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="col-span-4">
                        <Label className="text-sm">Cantidad</Label>
                        <Input
                          type="number"
                          step="0.1"
                          value={selectedCantidad}
                          onChange={(e) => setSelectedCantidad(e.target.value)}
                          placeholder="0"
                        />
                      </div>
                      <div className="col-span-2 flex items-end">
                        <Button type="button" onClick={addRecetaItem} className="w-full">
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {recetaItems.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-medium">Agregados:</h4>
                      {recetaItems.map((item, i) => (
                        <div key={i} className="flex justify-between bg-blue-50 p-3 rounded border border-blue-200">
                          <div>
                            <p className="font-medium text-sm">{item.productName}</p>
                            <p className="text-xs text-slate-600">
                              {item.cantidad} {item.unidad}
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeRecetaItem(i)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setPlatoDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit">{editingPlato ? "Actualizar" : "Crear"}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          {/* DIALOGS: DELETE */}
          <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Eliminar producto</AlertDialogTitle>
                <AlertDialogDescription>Esta acción no se puede deshacer</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => deletingProductoId && handleDeleteProducto(deletingProductoId)}
                  className="bg-destructive"
                >
                  Eliminar
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <AlertDialog open={platoDeleteDialogOpen} onOpenChange={setPlatoDeleteDialogOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Eliminar plato</AlertDialogTitle>
                <AlertDialogDescription>Esta acción no se puede deshacer</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => platosDeleteId && handleDeletePlato(platosDeleteId)}
                  className="bg-destructive"
                >
                  Eliminar
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
