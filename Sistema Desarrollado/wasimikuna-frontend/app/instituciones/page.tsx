"use client"

import type React from "react"
import { useEffect, useState } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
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
import { Plus, Pencil, Trash2, Power } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { institucionesAPI, usuariosAPI } from "@/lib/api"
import { ProtectedRoute } from "@/components/protected-route"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/auth-context"
import { UbigeoSelector } from "@/components/ubigeo-selector"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface Usuario {
  usuarioId: number
  username: string
  email: string
  rol: {
    rolId: number
    nombre: string
    descripcion?: string
    nivelAcceso?: number
  } | string | null
  estado: string | null
  fotoNombre: string | null
  fotoMimeType: string | null
  intentosFallidos: number | null
  ultimoAcceso: string | null
  fechaCreacion: string | null
}

interface Institucion {
  institucionId: number
  usuario?: Usuario
  codigoModular: string
  nombre: string
  direccion: string
  provincia: string
  distrito: string
  departamento: string
  ubigeo: string | null
  anexo: string | null
  fechaRegistro: string
  estadoActivo: number
}

export default function InstitucionesPage() {
  const { user } = useAuth()
  const [instituciones, setInstituciones] = useState<Institucion[]>([])
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingUsuarios, setLoadingUsuarios] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false)
  const [selectedInstitucion, setSelectedInstitucion] = useState<Institucion | null>(null)
  const [editingInstitucion, setEditingInstitucion] = useState<Institucion | null>(null)
  const [deletingInstitucionId, setDeletingInstitucionId] = useState<number | null>(null)
  const [selectedUsuarioId, setSelectedUsuarioId] = useState<string>("")
  const [formData, setFormData] = useState({
    codigoModular: "",
    nombre: "",
    direccion: "",
    provincia: "",
    distrito: "",
    departamento: "",
    estadoActivo: 1,
  })
  const { toast } = useToast()

  useEffect(() => {
    loadInstituciones()
  }, [])

  async function loadInstituciones() {
    try {
      setLoading(true)
      const data = await institucionesAPI.getAll()
      setInstituciones(data)
      // Recargar usuarios disponibles cuando se cargan instituciones
      await loadUsuarios()
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudieron cargar las instituciones",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  async function loadUsuarios() {
    try {
      setLoadingUsuarios(true)
      const allUsuarios = await usuariosAPI.getAll()
      const institucionesData = await institucionesAPI.getAll()
      
      // Obtener los IDs de usuarios ya asignados
      const usuariosAsignados = new Set(
        institucionesData
          .filter((inst: Institucion) => inst.usuario?.usuarioId)
          .map((inst: Institucion) => inst.usuario?.usuarioId)
      )
      
      // Filtrar: solo DIRECTOR_COLEGIO y no asignados
      const usuariosFiltrados = allUsuarios.filter((u: Usuario) => {
        let rolNombre: string | null = null
        if (typeof u.rol === "string") {
          rolNombre = u.rol
        } else if (u.rol && typeof u.rol === "object" && "nombre" in u.rol) {
          rolNombre = u.rol.nombre
        }
        return rolNombre === "DIRECTOR_COLEGIO" && !usuariosAsignados.has(u.usuarioId)
      })
      
      setUsuarios(usuariosFiltrados)
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudieron cargar los usuarios",
        variant: "destructive",
      })
    } finally {
      setLoadingUsuarios(false)
    }
  }

  async function openCreateDialog() {
    // Recargar usuarios disponibles antes de abrir el diálogo
    await loadUsuarios()
    
    setEditingInstitucion(null)
    setSelectedUsuarioId("")
    setFormData({
      codigoModular: "",
      nombre: "",
      direccion: "",
      provincia: "",
      distrito: "",
      departamento: "",
      estadoActivo: 1,
    })
    setDialogOpen(true)
  }

  function openDetailsDialog(institucion: Institucion) {
    setSelectedInstitucion(institucion)
    setDetailsDialogOpen(true)
  }

  async function openEditDialog(institucion: Institucion) {
    // Recargar usuarios disponibles antes de abrir el diálogo
    await loadUsuarios()
    
    setEditingInstitucion(institucion)
    setSelectedUsuarioId(institucion.usuario?.usuarioId?.toString() || "")
    setFormData({
      codigoModular: institucion.codigoModular,
      nombre: institucion.nombre,
      direccion: institucion.direccion,
      provincia: institucion.provincia,
      distrito: institucion.distrito,
      departamento: institucion.departamento,
      estadoActivo: institucion.estadoActivo,
    })
    setDialogOpen(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!selectedUsuarioId) {
      toast({
        title: "Error",
        description: "Debes seleccionar un usuario",
        variant: "destructive",
      })
      return
    }
    try {
      const payloadData = {
        ...formData,
        usuario: {
          usuarioId: Number(selectedUsuarioId),
        },
      }
      if (editingInstitucion) {
        await institucionesAPI.update(editingInstitucion.institucionId, payloadData)
        toast({
          title: "Éxito",
          description: "Institución actualizada correctamente",
        })
      } else {
        await institucionesAPI.create(payloadData)
        toast({
          title: "Éxito",
          description: "Institución creada correctamente",
        })
      }
      setDialogOpen(false)
      loadInstituciones()
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo guardar la institución",
        variant: "destructive",
      })
    }
  }

  async function handleDelete(id: number) {
    try {
      await institucionesAPI.delete(id)
      toast({
        title: "Éxito",
        description: "Institución eliminada correctamente",
      })
      setDeleteDialogOpen(false)
      loadInstituciones()
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo eliminar la institución",
        variant: "destructive",
      })
    }
  }

  async function toggleEstado(id: number) {
    try {
      await institucionesAPI.toggleEstado(id)
      toast({
        title: "Éxito",
        description: "Estado actualizado correctamente",
      })
      loadInstituciones()
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo actualizar el estado",
        variant: "destructive",
      })
    }
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold">Gestión Institucional</h1>
              <p className="text-muted-foreground">Administra las instituciones educativas</p>
            </div>
            <Button onClick={openCreateDialog}>
              <Plus className="h-4 w-4 mr-2" />
              Nueva Institución
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Instituciones Educativas</CardTitle>
              <CardDescription>Lista de todas las instituciones registradas en el sistema</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-center py-8 text-muted-foreground">Cargando...</p>
              ) : instituciones.length === 0 ? (
                <p className="text-center py-8 text-muted-foreground">No hay instituciones registradas</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Código Modular</TableHead>
                        <TableHead>Nombre</TableHead>
                        <TableHead>Departamento</TableHead>
                        <TableHead>Provincia</TableHead>
                        <TableHead>Distrito</TableHead>
                        <TableHead>Estado</TableHead>
                        <TableHead className="text-right">Acciones</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {instituciones.map((institucion) => (
                        <TableRow 
                          key={institucion.institucionId}
                          className="cursor-pointer hover:bg-muted/50 transition-colors"
                          onClick={() => openDetailsDialog(institucion)}
                        >
                          <TableCell className="font-medium">{institucion.codigoModular}</TableCell>
                          <TableCell>{institucion.nombre}</TableCell>
                          <TableCell>{institucion.departamento}</TableCell>
                          <TableCell>{institucion.provincia}</TableCell>
                          <TableCell>{institucion.distrito}</TableCell>
                          <TableCell>
                            <Badge variant={institucion.estadoActivo === 1 ? "default" : "secondary"}>
                              {institucion.estadoActivo === 1 ? "Activo" : "Inactivo"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openEditDialog(institucion)}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => toggleEstado(institucion.institucionId)}
                              >
                                <Power className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setDeletingInstitucionId(institucion.institucionId)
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
                </div>
              )}
            </CardContent>
          </Card>

          {/* Dialog para crear/editar */}
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>{editingInstitucion ? "Editar Institución" : "Nueva Institución"}</DialogTitle>
                <DialogDescription>
                  {editingInstitucion
                    ? "Modifica los datos de la institución"
                    : "Completa los datos para crear una nueva institución"}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="usuario">Usuario Responsable</Label>
                  <Select value={selectedUsuarioId} onValueChange={setSelectedUsuarioId} disabled={usuarios.length === 0}>
                    <SelectTrigger>
                      <SelectValue placeholder={usuarios.length === 0 ? "No hay usuarios disponibles" : "Seleccionar usuario..."} />
                    </SelectTrigger>
                    <SelectContent>
                      {usuarios.length === 0 ? (
                        <div className="px-2 py-1.5 text-sm text-muted-foreground">
                          No hay usuarios disponibles
                        </div>
                      ) : (
                        usuarios.map((usuario) => (
                          <SelectItem key={usuario.usuarioId} value={usuario.usuarioId.toString()}>
                            {usuario.username} ({usuario.email})
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4 w-full">
                  <div className="space-y-2 min-w-0">
                    <Label htmlFor="codigoModular">Código Modular</Label>
                    <Input
                      id="codigoModular"
                      maxLength={7}
                      value={formData.codigoModular}
                      onChange={(e) => setFormData({ ...formData, codigoModular: e.target.value.slice(0, 7) })}
                      className="w-full"
                      required
                    />
                  </div>
                  <div className="space-y-2 min-w-0">
                    <Label htmlFor="nombre">Nombre</Label>
                    <Input
                      id="nombre"
                      value={formData.nombre}
                      onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                      className="w-full"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="direccion">Dirección</Label>
                  <Textarea
                    id="direccion"
                    value={formData.direccion}
                    onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                    rows={2}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Ubicación Geográfica</Label>
                  <UbigeoSelector
                    departamento={formData.departamento}
                    provincia={formData.provincia}
                    distrito={formData.distrito}
                    onDepartamentoChange={(value) => setFormData({ ...formData, departamento: value })}
                    onProvinciaChange={(value) => setFormData({ ...formData, provincia: value })}
                    onDistritoChange={(value) => setFormData({ ...formData, distrito: value })}
                  />
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button type="submit">{editingInstitucion ? "Actualizar" : "Crear"}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          {/* Dialog de confirmación para eliminar */}
          <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
                <AlertDialogDescription>
                  Esta acción no se puede deshacer. Se eliminará la institución permanentemente.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    if (deletingInstitucionId) {
                      handleDelete(deletingInstitucionId)
                    }
                  }}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Eliminar
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          {/* Dialog para ver detalles */}
          <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Detalles de la Institución</DialogTitle>
                <DialogDescription>Información completa de la institución educativa</DialogDescription>
              </DialogHeader>
              {selectedInstitucion && (
                <div className="space-y-6">
                  {/* Información General */}
                  <div className="space-y-4">
                    <h3 className="font-semibold text-lg">Información General</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <p className="text-sm text-muted-foreground">Código Modular</p>
                        <p className="font-medium">{selectedInstitucion.codigoModular}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm text-muted-foreground">Estado</p>
                        <Badge variant={selectedInstitucion.estadoActivo === 1 ? "default" : "secondary"}>
                          {selectedInstitucion.estadoActivo === 1 ? "Activo" : "Inactivo"}
                        </Badge>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">Nombre de la Institución</p>
                      <p className="font-medium text-base">{selectedInstitucion.nombre}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">Dirección</p>
                      <p className="font-medium">{selectedInstitucion.direccion}</p>
                    </div>
                  </div>

                  {/* Ubicación Geográfica */}
                  <div className="space-y-4">
                    <h3 className="font-semibold text-lg">Ubicación Geográfica</h3>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="space-y-1">
                        <p className="text-sm text-muted-foreground">Departamento</p>
                        <p className="font-medium">{selectedInstitucion.departamento}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm text-muted-foreground">Provincia</p>
                        <p className="font-medium">{selectedInstitucion.provincia}</p>
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm text-muted-foreground">Distrito</p>
                        <p className="font-medium">{selectedInstitucion.distrito}</p>
                      </div>
                    </div>
                    {selectedInstitucion.ubigeo && (
                      <div className="space-y-1">
                        <p className="text-sm text-muted-foreground">UBIGEO</p>
                        <p className="font-medium">{selectedInstitucion.ubigeo}</p>
                      </div>
                    )}
                    {selectedInstitucion.anexo && (
                      <div className="space-y-1">
                        <p className="text-sm text-muted-foreground">Anexo</p>
                        <p className="font-medium">{selectedInstitucion.anexo}</p>
                      </div>
                    )}
                  </div>

                  {/* Información de Registro */}
                  <div className="space-y-4">
                    <h3 className="font-semibold text-lg">Información de Registro</h3>
                    <div className="space-y-1">
                      <p className="text-sm text-muted-foreground">Fecha de Registro</p>
                      <p className="font-medium">
                        {selectedInstitucion.fechaRegistro
                          ? new Date(selectedInstitucion.fechaRegistro).toLocaleDateString("es-ES")
                          : "No disponible"}
                      </p>
                    </div>
                  </div>

                  {/* Información del Director */}
                  {selectedInstitucion.usuario && (
                    <div className="space-y-4 border-t pt-4">
                      <h3 className="font-semibold text-lg">Director</h3>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <p className="text-sm text-muted-foreground">Usuario</p>
                          <p className="font-medium">{selectedInstitucion.usuario.username}</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm text-muted-foreground">Correo Electrónico</p>
                          <p className="font-medium text-sm">{selectedInstitucion.usuario.email}</p>
                        </div>
                      </div>
                      {selectedInstitucion.usuario.rol && (
                        <div className="space-y-1">
                          <p className="text-sm text-muted-foreground">Rol</p>
                          <p className="font-medium">
                            {typeof selectedInstitucion.usuario.rol === "string"
                              ? selectedInstitucion.usuario.rol
                              : selectedInstitucion.usuario.rol.nombre}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDetailsDialogOpen(false)}>
                  Cerrar
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
