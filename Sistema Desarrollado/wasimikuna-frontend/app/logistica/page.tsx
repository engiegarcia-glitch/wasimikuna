"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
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
import { Plus, Trash2, Pencil } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { ordenesAPI, detallesOrdenAPI, afiliadosAPI, productosAPI } from "@/lib/api"
import { ProtectedRoute } from "@/components/protected-route"

interface Orden {
  ordenCompraId: number
  nombreProveedor?: string
  fechaEmision: string
  fechaEntregaPrevista?: string
  estado: number
  total: number
  afiliado?: {
    afiliadoId: number
    razonSocial: string
  }
  detalles?: DetalleOrden[]
}

interface Afiliado {
  afiliadoId: number
  razonSocial: string
}

interface Producto {
  productoId: number
  nombre: string
  unidadMedida: string
}

interface DetalleOrden {
  detalleId?: number
  ordenCompraId?: number
  producto: { productoId: number; nombre?: string }
  cantidad: number
  precioUnitario: number
  subtotal?: number
}

export default function LogisticaPage() {
  const [ordenes, setOrdenes] = useState<Orden[]>([])
  const [afiliados, setAfiliados] = useState<Afiliado[]>([])
  const [productos, setProductos] = useState<Producto[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletingOrdenId, setDeletingOrdenId] = useState<number | null>(null)
  const [editingOrden, setEditingOrden] = useState<Orden | null>(null)
  const [selectedOrden, setSelectedOrden] = useState<Orden | null>(null)
  const [detallesDialogOpen, setDetallesDialogOpen] = useState(false)
  const [detallesCargados, setDetallesCargados] = useState<DetalleOrden[]>([])
  const [loadingDetalles, setLoadingDetalles] = useState(false)
  const [editingDetalleIndex, setEditingDetalleIndex] = useState<number | null>(null)
  const [estadoDialogOpen, setEstadoDialogOpen] = useState(false)
  const [estadoTemporal, setEstadoTemporal] = useState<number>(0)
  const [formData, setFormData] = useState({
    afiliadoId: "",
    fechaEntregaPrevista: "",
    estado: 0,
    detalles: [] as DetalleOrden[],
  })
  const [newDetalle, setNewDetalle] = useState({
    productoId: "",
    cantidad: "",
    precioUnitario: "",
  })
  const { toast } = useToast()

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      const [ordenesData, afiliadosData, productosData] = await Promise.all([
        ordenesAPI.getAll(),
        afiliadosAPI.getAll(),
        productosAPI.getAll(),
      ])
      setOrdenes(ordenesData)
      setAfiliados(afiliadosData)
      setProductos(productosData)
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudieron cargar los datos",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  function openCreateDialog() {
    setEditingOrden(null)
    setFormData({ afiliadoId: "", fechaEntregaPrevista: "", estado: 0, detalles: [] })
    setNewDetalle({ productoId: "", cantidad: "", precioUnitario: "" })
    setDialogOpen(true)
  }

  async function openEditDialog(orden: Orden) {
    // Si la orden no está en estado PENDIENTE, abrir diálogo de estado
    if (orden.estado !== 0) {
      setEditingOrden(orden)
      setEstadoTemporal(orden.estado)
      setEstadoDialogOpen(true)
      return
    }

    setEditingOrden(orden)
    setFormData({
      afiliadoId: orden.afiliado?.afiliadoId.toString() || "",
      fechaEntregaPrevista: orden.fechaEntregaPrevista || "",
      estado: orden.estado || 0,
      detalles: [],
    })
    setNewDetalle({ productoId: "", cantidad: "", precioUnitario: "" })
    setDialogOpen(true)

    // Cargar detalles desde la API para obtener datos completos
    try {
      const detallesData = await detallesOrdenAPI.getByOrden(orden.ordenCompraId)
      setFormData((prev) => ({
        ...prev,
        detalles: detallesData,
      }))
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudieron cargar los detalles de la orden",
        variant: "destructive",
      })
    }
  }

  async function handleEstadoUpdate() {
    if (!editingOrden) return

    try {
      await ordenesAPI.update(editingOrden.ordenCompraId, {
        afiliado: editingOrden.afiliado,
        fechaEntregaPrevista: editingOrden.fechaEntregaPrevista,
        estado: estadoTemporal,
      })

      toast({
        title: "Éxito",
        description: "Estado de la orden actualizado correctamente",
      })

      setEstadoDialogOpen(false)
      setEditingOrden(null)
      loadData()
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo actualizar el estado de la orden",
        variant: "destructive",
      })
    }
  }

  function addDetalle() {
    if (!newDetalle.productoId || !newDetalle.cantidad || !newDetalle.precioUnitario) {
      toast({
        title: "Error",
        description: "Completa todos los campos del producto",
        variant: "destructive",
      })
      return
    }

    setFormData({
      ...formData,
      detalles: [
        ...formData.detalles,
        {
          producto: { productoId: Number.parseInt(newDetalle.productoId) },
          cantidad: Number.parseFloat(newDetalle.cantidad),
          precioUnitario: Number.parseFloat(newDetalle.precioUnitario),
        },
      ],
    })
    setNewDetalle({ productoId: "", cantidad: "", precioUnitario: "" })
  }

  function removeDetalle(index: number) {
    setFormData({
      ...formData,
      detalles: formData.detalles.filter((_, i) => i !== index),
    })
  }

  function updateDetalle(index: number, cantidad: number, precioUnitario: number) {
    const newDetalles = [...formData.detalles]
    newDetalles[index] = {
      ...newDetalles[index],
      cantidad,
      precioUnitario,
    }
    setFormData({
      ...formData,
      detalles: newDetalles,
    })
    setEditingDetalleIndex(null)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!formData.afiliadoId || formData.detalles.length === 0) {
      toast({
        title: "Error",
        description: "Selecciona un proveedor y agrega al menos un producto",
        variant: "destructive",
      })
      return
    }

    try {
      const payload = {
        afiliado: { afiliadoId: Number.parseInt(formData.afiliadoId) },
        fechaEntregaPrevista: formData.fechaEntregaPrevista || new Date().toISOString().split('T')[0],
        estado: formData.estado,
        detalles: formData.detalles.map(detalle => ({
          producto: { productoId: detalle.producto.productoId },
          cantidad: detalle.cantidad,
          precioUnitario: detalle.precioUnitario,
        })),
      }

      if (editingOrden) {
        // Para editar, primero actualizar la orden básica
        await ordenesAPI.update(editingOrden.ordenCompraId, {
          afiliado: payload.afiliado,
          fechaEntregaPrevista: payload.fechaEntregaPrevista,
          estado: payload.estado,
        })
        
        // Luego eliminar los detalles antiguos
        if (editingOrden.detalles) {
          for (const detalle of editingOrden.detalles) {
            if (detalle.detalleId) {
              await detallesOrdenAPI.delete(detalle.detalleId)
            }
          }
        }
        
        // Finalmente agregar los nuevos detalles
        for (const detalle of formData.detalles) {
          await detallesOrdenAPI.create({
            ordenCompraId: editingOrden.ordenCompraId,
            producto: detalle.producto,
            cantidad: detalle.cantidad,
            precioUnitario: detalle.precioUnitario,
          })
        }
        
        toast({
          title: "Éxito",
          description: "Orden de compra actualizada correctamente",
        })
      } else {
        // Crear orden con todos los detalles en una transacción atómica
        await ordenesAPI.createWithDetails(payload)
        toast({
          title: "Éxito",
          description: "Orden de compra creada correctamente",
        })
      }

      setDialogOpen(false)
      loadData()
    } catch (error) {
      toast({
        title: "Error",
        description: editingOrden
          ? "No se pudo actualizar la orden de compra"
          : "No se pudo crear la orden de compra",
        variant: "destructive",
      })
    }

    setEditingOrden(null)
  }

  async function handleDelete(id: number) {
    try {
      await ordenesAPI.delete(id)
      toast({
        title: "Éxito",
        description: "Orden de compra eliminada correctamente",
      })
      setDeleteDialogOpen(false)
      loadData()
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo eliminar la orden de compra",
        variant: "destructive",
      })
    }
  }

  function getEstadoBadge(estado: number) {
    switch (estado) {
      case 0:
        return <Badge className="bg-amber-500">Pendiente</Badge>
      case 1:
        return <Badge className="bg-blue-500">Aprobada</Badge>
      case 2:
        return <Badge className="bg-purple-500">En Proceso</Badge>
      case 3:
        return <Badge className="bg-green-500">Completada</Badge>
      default:
        return <Badge>{estado}</Badge>
    }
  }

  function openDetallesDialog(orden: Orden) {
    setSelectedOrden(orden)
    setLoadingDetalles(true)
    setDetallesDialogOpen(true)
    
    // Cargar detalles desde la API
    detallesOrdenAPI
      .getByOrden(orden.ordenCompraId)
      .then((detalles) => {
        setDetallesCargados(detalles)
      })
      .catch((error) => {
        toast({
          title: "Error",
          description: "No se pudieron cargar los detalles de la orden",
          variant: "destructive",
        })
      })
      .finally(() => {
        setLoadingDetalles(false)
      })
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Logística</h1>
              <p className="text-muted-foreground">Gestiona las órdenes de compra</p>
            </div>
            <Button onClick={openCreateDialog}>
              <Plus className="h-4 w-4 mr-2" />
              Nueva Orden
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Órdenes de Compra</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-center py-8 text-muted-foreground">Cargando...</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Número de Orden</TableHead>
                      <TableHead>Proveedor</TableHead>
                      <TableHead>Fecha Emisión</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ordenes.map((orden) => (
                      <TableRow 
                        key={orden.ordenCompraId}
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => openDetallesDialog(orden)}
                      >
                        <TableCell className="font-medium">OC-{String(orden.ordenCompraId).padStart(6, '0')}</TableCell>
                        <TableCell>{orden.afiliado?.razonSocial}</TableCell>
                        <TableCell>{new Date(orden.fechaEmision).toLocaleDateString("es-PE")}</TableCell>
                        <TableCell>S/ {orden.total?.toFixed(2) || "0.00"}</TableCell>
                        <TableCell>{getEstadoBadge(orden.estado)}</TableCell>
                        <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openEditDialog(orden)}
                              title="Editar orden o actualizar estado"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setDeletingOrdenId(orden.ordenCompraId)
                                setDeleteDialogOpen(true)
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Create Order Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="w-screen max-w-[1800px] max-h-[95vh] overflow-y-auto flex flex-col">
            <DialogHeader className="flex-shrink-0">
              <DialogTitle>
                {editingOrden ? "Editar Orden de Compra" : "Nueva Orden de Compra"}
              </DialogTitle>
              <DialogDescription>
                {editingOrden
                  ? "Modifica los datos de la orden de compra"
                  : "Selecciona el proveedor y agrega los productos"}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
              <div className="space-y-4 py-4 overflow-y-auto flex-1">
                <div className="space-y-2">
                  <Label htmlFor="afiliado">Proveedor</Label>
                  <Select
                    value={formData.afiliadoId}
                    onValueChange={(value) => setFormData({ ...formData, afiliadoId: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona un proveedor" />
                    </SelectTrigger>
                    <SelectContent>
                      {afiliados.map((afiliado) => (
                        <SelectItem key={afiliado.afiliadoId} value={afiliado.afiliadoId.toString()}>
                          {afiliado.razonSocial}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="fechaEntrega">Fecha de Entrega Prevista</Label>
                  <Input
                    id="fechaEntrega"
                    type="date"
                    value={formData.fechaEntregaPrevista}
                    onChange={(e) => setFormData({ ...formData, fechaEntregaPrevista: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="estado">Estado</Label>
                  <Select
                    value={formData.estado.toString()}
                    onValueChange={(value) => setFormData({ ...formData, estado: parseInt(value) })}
                  >
                    <SelectTrigger id="estado">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">Pendiente</SelectItem>
                      <SelectItem value="1">Aprobada</SelectItem>
                      <SelectItem value="2">En Proceso</SelectItem>
                      <SelectItem value="3">Completada</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Productos</Label>
                  <Card>
                    <CardContent className="pt-6">
                      <div className="space-y-3 mb-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                          <div className="lg:col-span-2">
                            <Select
                              value={newDetalle.productoId}
                              onValueChange={(value) => setNewDetalle({ ...newDetalle, productoId: value })}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Selecciona un producto" />
                              </SelectTrigger>
                              <SelectContent>
                                {productos.map((producto) => (
                                  <SelectItem key={producto.productoId} value={producto.productoId.toString()}>
                                    {producto.nombre}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <Input
                            type="number"
                            placeholder="Cantidad"
                            value={newDetalle.cantidad}
                            onChange={(e) => setNewDetalle({ ...newDetalle, cantidad: e.target.value })}
                          />
                          <Input
                            type="number"
                            step="0.01"
                            placeholder="Precio Unitario"
                            value={newDetalle.precioUnitario}
                            onChange={(e) =>
                              setNewDetalle({
                                ...newDetalle,
                                precioUnitario: e.target.value,
                              })
                            }
                          />
                        </div>
                        <Button type="button" onClick={addDetalle} className="w-full">
                          Agregar Producto
                        </Button>
                      </div>

                      {formData.detalles.length > 0 && (
                        <div className="overflow-x-auto">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Producto</TableHead>
                              <TableHead>Cantidad</TableHead>
                              <TableHead>Precio</TableHead>
                              <TableHead>Subtotal</TableHead>
                              <TableHead></TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {formData.detalles.map((detalle, index) => {
                              const producto = detalle.producto?.productoId 
                                ? productos.find((p) => p.productoId === detalle.producto.productoId)
                                : null
                              const isEditing = editingDetalleIndex === index
                              
                              return (
                                <TableRow key={index}>
                                  <TableCell className="font-medium">
                                    {isEditing ? (
                                      <Select
                                        value={detalle.producto?.productoId?.toString() || ""}
                                        onValueChange={(value) => {
                                          const newDetalles = [...formData.detalles]
                                          newDetalles[index] = {
                                            ...newDetalles[index],
                                            producto: { productoId: Number.parseInt(value) },
                                          }
                                          setFormData({ ...formData, detalles: newDetalles })
                                        }}
                                      >
                                        <SelectTrigger className="w-48">
                                          <SelectValue placeholder="Selecciona un producto" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {productos.map((prod) => (
                                            <SelectItem key={prod.productoId} value={prod.productoId.toString()}>
                                              {prod.nombre}
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    ) : (
                                      <span onClick={() => setEditingDetalleIndex(index)} className="cursor-pointer hover:underline">
                                        {producto?.nombre || detalle.producto?.nombre || "Producto"}
                                      </span>
                                    )}
                                  </TableCell>
                                  <TableCell>
                                    {isEditing ? (
                                      <Input
                                        type="number"
                                        min="0"
                                        step="1"
                                        defaultValue={detalle.cantidad}
                                        onBlur={(e) => {
                                          const nuevaCantidad = Number.parseFloat(e.target.value) || detalle.cantidad
                                          updateDetalle(index, nuevaCantidad, detalle.precioUnitario)
                                        }}
                                        autoFocus
                                        className="w-20"
                                      />
                                    ) : (
                                      <span onClick={() => setEditingDetalleIndex(index)} className="cursor-pointer hover:underline">
                                        {detalle.cantidad}
                                      </span>
                                    )}
                                  </TableCell>
                                  <TableCell>
                                    {isEditing ? (
                                      <Input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        defaultValue={detalle.precioUnitario}
                                        onBlur={(e) => {
                                          const nuevoPrecio = Number.parseFloat(e.target.value) || detalle.precioUnitario
                                          updateDetalle(index, detalle.cantidad, nuevoPrecio)
                                        }}
                                        className="w-24"
                                      />
                                    ) : (
                                      <span onClick={() => setEditingDetalleIndex(index)} className="cursor-pointer hover:underline">
                                        S/ {detalle.precioUnitario?.toFixed(2) || "0.00"}
                                      </span>
                                    )}
                                  </TableCell>
                                  <TableCell className="font-semibold">S/ {(detalle.cantidad * detalle.precioUnitario).toFixed(2)}</TableCell>
                                  <TableCell>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => removeDetalle(index)}
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </TableCell>
                                </TableRow>
                              )
                            })}
                          </TableBody>
                        </Table>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              </div>
              <DialogFooter className="flex-shrink-0 border-t pt-4">
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit">
                  {editingOrden ? "Actualizar Orden" : "Crear Orden"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Estado Update Dialog for Non-PENDIENTE Orders */}
        <Dialog open={estadoDialogOpen} onOpenChange={setEstadoDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Actualizar Estado de Orden</DialogTitle>
              <DialogDescription>
                Esta orden no está en estado Pendiente. Solo puedes cambiar su estado.
              </DialogDescription>
            </DialogHeader>
            {editingOrden && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 bg-muted p-4 rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Orden</p>
                    <p className="text-base font-semibold">OC-{String(editingOrden.ordenCompraId).padStart(6, '0')}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Proveedor</p>
                    <p className="text-base font-semibold">{editingOrden.afiliado?.razonSocial}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Total</p>
                    <p className="text-base font-semibold">S/ {editingOrden.total?.toFixed(2) || "0.00"}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Estado Actual</p>
                    <p className="text-base">{getEstadoBadge(editingOrden.estado)}</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="estado-select">Nuevo Estado</Label>
                  <Select value={String(estadoTemporal)} onValueChange={(value) => setEstadoTemporal(Number.parseInt(value))}>
                    <SelectTrigger id="estado-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="0">Pendiente</SelectItem>
                      <SelectItem value="1">Aprobada</SelectItem>
                      <SelectItem value="2">En Proceso</SelectItem>
                      <SelectItem value="3">Completada</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEstadoDialogOpen(false)}>
                Cancelar
              </Button>
              <Button type="button" onClick={handleEstadoUpdate}>
                Actualizar Estado
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
              <AlertDialogDescription>
                Esta acción no se puede deshacer. Se eliminará la orden de compra permanentemente.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (deletingOrdenId) {
                    handleDelete(deletingOrdenId)
                  }
                }}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Eliminar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Order Details Dialog */}
        <Dialog open={detallesDialogOpen} onOpenChange={setDetallesDialogOpen}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>
                Detalles de Orden OC-{String(selectedOrden?.ordenCompraId).padStart(6, '0')}
              </DialogTitle>
            </DialogHeader>
            {selectedOrden && (
              <div className="space-y-4">
                {/* Order Info */}
                <div className="grid grid-cols-2 gap-4 bg-muted p-4 rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Proveedor</p>
                    <p className="text-base font-semibold">{selectedOrden.afiliado?.razonSocial}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Fecha Emisión</p>
                    <p className="text-base font-semibold">
                      {new Date(selectedOrden.fechaEmision).toLocaleDateString("es-PE")}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Fecha Entrega Prevista</p>
                    <p className="text-base font-semibold">
                      {selectedOrden.fechaEntregaPrevista 
                        ? new Date(selectedOrden.fechaEntregaPrevista).toLocaleDateString("es-PE")
                        : "No especificada"
                      }
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Estado</p>
                    <p className="text-base">{getEstadoBadge(selectedOrden.estado)}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Total</p>
                    <p className="text-base font-semibold">S/ {selectedOrden.total?.toFixed(2) || "0.00"}</p>
                  </div>
                </div>

                {/* Details Table */}
                <div>
                  <h3 className="text-sm font-semibold mb-3">Productos</h3>
                  {loadingDetalles ? (
                    <p className="text-center py-8 text-muted-foreground">Cargando detalles...</p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Producto</TableHead>
                          <TableHead className="text-right">Cantidad</TableHead>
                          <TableHead className="text-right">Precio Unitario</TableHead>
                          <TableHead className="text-right">Subtotal</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {detallesCargados && detallesCargados.length > 0 ? (
                          detallesCargados.map((detalle, index) => (
                            <TableRow key={index}>
                              <TableCell className="font-medium">
                                {detalle.producto?.nombre || "Producto sin nombre"}
                              </TableCell>
                              <TableCell className="text-right">{detalle.cantidad}</TableCell>
                              <TableCell className="text-right">
                                S/ {detalle.precioUnitario?.toFixed(2) || "0.00"}
                              </TableCell>
                              <TableCell className="text-right font-semibold">
                                S/ {(detalle.subtotal || detalle.cantidad * detalle.precioUnitario)?.toFixed(2) || "0.00"}
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell colSpan={4} className="text-center text-muted-foreground py-4">
                              No hay productos en esta orden
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  )}
                </div>

                {/* Total Section */}
                <div className="flex justify-end items-center gap-4 bg-muted p-4 rounded-lg">
                  <span className="text-sm font-medium">Total de la Orden:</span>
                  <span className="text-2xl font-bold">S/ {selectedOrden.total?.toFixed(2) || "0.00"}</span>
                </div>

                {/* State Transition Buttons */}
                <div className="flex gap-2 justify-start">
                  {selectedOrden.estado === 0 && (
                    <Button
                      onClick={async () => {
                        try {
                          await ordenesAPI.changeStatus(selectedOrden.ordenCompraId, 1)
                          toast({
                            title: "Éxito",
                            description: "Orden aprobada correctamente",
                          })
                          loadData()
                          setDetallesDialogOpen(false)
                        } catch (error) {
                          toast({
                            title: "Error",
                            description: "No se pudo aprobar la orden",
                            variant: "destructive",
                          })
                        }
                      }}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      Aprobar Orden
                    </Button>
                  )}
                  {selectedOrden.estado === 1 && (
                    <Button
                      onClick={async () => {
                        try {
                          await ordenesAPI.changeStatus(selectedOrden.ordenCompraId, 2)
                          toast({
                            title: "Éxito",
                            description: "Orden en proceso",
                          })
                          loadData()
                          setDetallesDialogOpen(false)
                        } catch (error) {
                          toast({
                            title: "Error",
                            description: "No se pudo procesar la orden",
                            variant: "destructive",
                          })
                        }
                      }}
                      className="bg-purple-600 hover:bg-purple-700"
                    >
                      Procesar Orden
                    </Button>
                  )}
                  {selectedOrden.estado === 2 && (
                    <Button
                      onClick={async () => {
                        try {
                          await ordenesAPI.changeStatus(selectedOrden.ordenCompraId, 3)
                          toast({
                            title: "Éxito",
                            description: "Orden completada",
                          })
                          loadData()
                          setDetallesDialogOpen(false)
                        } catch (error) {
                          toast({
                            title: "Error",
                            description: "No se pudo completar la orden",
                            variant: "destructive",
                          })
                        }
                      }}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      Completar Orden
                    </Button>
                  )}
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setDetallesDialogOpen(false)}>
                Cerrar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
