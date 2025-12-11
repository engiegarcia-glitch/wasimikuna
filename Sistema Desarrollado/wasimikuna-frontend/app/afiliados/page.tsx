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
import { Plus, Trash2, Pencil, Power } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { afiliadosAPI, usuariosAPI } from "@/lib/api"
import { ProtectedRoute } from "@/components/protected-route"

interface Usuario {
  usuarioId: number
  username: string
  email: string
  rol: string | { rolId: number; nombre: string; descripcion: string; nivelAcceso: number } | null
}

interface Afiliado {
  afiliadoId: number
  usuario?: Usuario
  tipo: string
  ruc: string
  razonSocial: string
  direccion?: string
  contactoNombre?: string
  contactoTelefono?: string
  estado: number
  calificacionSanitaria: number
  fechaCreacion?: string
}

export default function AfiliadosPage() {
  const [afiliados, setAfiliados] = useState<Afiliado[]>([])
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [usuariosFiltrados, setUsuariosFiltrados] = useState<Usuario[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletingAfiliadoId, setDeletingAfiliadoId] = useState<number | null>(null)
  const [editingAfiliado, setEditingAfiliado] = useState<Afiliado | null>(null)
  const [formData, setFormData] = useState({
    usuarioId: "",
    tipo: "",
    ruc: "",
    razonSocial: "",
    direccion: "",
    contactoNombre: "",
    contactoTelefono: "",
    calificacionSanitaria: "100",
  })
  const { toast } = useToast()

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      const [afiliadosData, usuariosData] = await Promise.all([
        afiliadosAPI.getAll(),
        usuariosAPI.getAll(),
      ])
      setAfiliados(afiliadosData)
      setUsuarios(usuariosData)
      
      // Obtener los IDs de usuarios ya con afiliación
      const usuariosConAfiliacion = new Set(
        afiliadosData
          .filter((aff: Afiliado) => aff.usuario?.usuarioId)
          .map((aff: Afiliado) => aff.usuario?.usuarioId)
      )
      
      // Filtrar: solo PROVEEDOR y sin afiliación
      const filtered = usuariosData.filter((u: Usuario) => {
        const rolNombre = typeof u.rol === 'string' ? u.rol : u.rol?.nombre
        return rolNombre === "PROVEEDOR" && !usuariosConAfiliacion.has(u.usuarioId)
      })
      setUsuariosFiltrados(filtered)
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
    setEditingAfiliado(null)
    // Recargar datos para asegurar que los usuarios nuevos aparezcan
    loadData()
    setFormData({
      usuarioId: "",
      tipo: "",
      ruc: "",
      razonSocial: "",
      direccion: "",
      contactoNombre: "",
      contactoTelefono: "",
      calificacionSanitaria: "100",
    })
    setDialogOpen(true)
  }

  function getUsuariosDisponibles(): Usuario[] {
    // Si estamos editando, incluir el usuario actual del afiliado en la lista
    let usuariosParaMostrar = usuariosFiltrados
    
    if (editingAfiliado?.usuario?.usuarioId) {
      // Si el usuario actual no está en la lista filtrada, agregarlo
      const usuarioActualExiste = usuariosFiltrados.some(
        u => u.usuarioId === editingAfiliado.usuario?.usuarioId
      )
      if (!usuarioActualExiste) {
        // Buscar el usuario en la lista completa y agregarlo
        const usuarioActual = usuarios.find(u => u.usuarioId === editingAfiliado.usuario?.usuarioId)
        if (usuarioActual) {
          usuariosParaMostrar = [usuarioActual, ...usuariosFiltrados]
        }
      }
    }
    
    return usuariosParaMostrar
  }

  function openEditDialog(afiliado: Afiliado) {
    setEditingAfiliado(afiliado)
    setFormData({
      usuarioId: afiliado.usuario?.usuarioId.toString() || "",
      tipo: afiliado.tipo || "",
      ruc: afiliado.ruc,
      razonSocial: afiliado.razonSocial,
      direccion: afiliado.direccion || "",
      contactoNombre: afiliado.contactoNombre || "",
      contactoTelefono: afiliado.contactoTelefono || "",
      calificacionSanitaria: afiliado.calificacionSanitaria.toString(),
    })
    setDialogOpen(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!formData.usuarioId || !formData.tipo || !formData.ruc || !formData.razonSocial) {
      toast({
        title: "Error",
        description: "Completa todos los campos obligatorios",
        variant: "destructive",
      })
      return
    }

    try {
      const payload = {
        usuario: { usuarioId: Number.parseInt(formData.usuarioId) },
        tipo: formData.tipo,
        ruc: formData.ruc,
        razonSocial: formData.razonSocial,
        direccion: formData.direccion,
        contactoNombre: formData.contactoNombre,
        contactoTelefono: formData.contactoTelefono,
        calificacionSanitaria: Number.parseInt(formData.calificacionSanitaria),
      }

      if (editingAfiliado) {
        await afiliadosAPI.update(editingAfiliado.afiliadoId, payload)
        toast({
          title: "Éxito",
          description: "Afiliado actualizado correctamente",
        })
      } else {
        await afiliadosAPI.create(payload)
        toast({
          title: "Éxito",
          description: "Afiliado creado correctamente",
        })
      }

      setDialogOpen(false)
      loadData()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || (editingAfiliado ? "No se pudo actualizar el afiliado" : "No se pudo crear el afiliado"),
        variant: "destructive",
      })
    }
  }

  async function handleDelete(id: number) {
    try {
      await afiliadosAPI.delete(id)
      toast({
        title: "Éxito",
        description: "Afiliado eliminado correctamente",
      })
      setDeleteDialogOpen(false)
      loadData()
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo eliminar el afiliado",
        variant: "destructive",
      })
    }
  }

  async function handleToggleEstado(id: number) {
    try {
      await afiliadosAPI.toggleEstado(id)
      toast({
        title: "Éxito",
        description: "Estado del afiliado actualizado",
      })
      loadData()
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo cambiar el estado",
        variant: "destructive",
      })
    }
  }

  function getEstadoBadge(estado: number) {
    return estado === 1 ? (
      <Badge className="bg-green-500">Activo</Badge>
    ) : (
      <Badge className="bg-red-500">Inactivo</Badge>
    )
  }

  function getTipoBadge(tipo: string) {
    const tipoMap: Record<string, string> = {
      DISTRIBUIDOR: "bg-blue-500",
      PROVEEDOR_LOCAL: "bg-purple-500",
      AGRICULTOR: "bg-amber-500",
    }
    return <Badge className={tipoMap[tipo] || "bg-gray-500"}>{tipo}</Badge>
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Afiliados</h1>
              <p className="text-muted-foreground">Gestiona los proveedores y afiliados</p>
            </div>
            <Button onClick={openCreateDialog}>
              <Plus className="h-4 w-4 mr-2" />
              Nuevo Afiliado
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Lista de Afiliados</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-center py-8 text-muted-foreground">Cargando...</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>RUC</TableHead>
                      <TableHead>Razón Social</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Usuario</TableHead>
                      <TableHead>Contacto</TableHead>
                      <TableHead className="text-center">Calificación</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {afiliados.map((afiliado) => (
                      <TableRow key={afiliado.afiliadoId}>
                        <TableCell className="font-medium">{afiliado.ruc}</TableCell>
                        <TableCell>{afiliado.razonSocial}</TableCell>
                        <TableCell>{getTipoBadge(afiliado.tipo)}</TableCell>
                        <TableCell>{afiliado.usuario?.username}</TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <p>{afiliado.contactoNombre}</p>
                            <p className="text-muted-foreground">{afiliado.contactoTelefono}</p>
                          </div>
                        </TableCell>
                        <TableCell className="text-center">{afiliado.calificacionSanitaria}%</TableCell>
                        <TableCell>{getEstadoBadge(afiliado.estado)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openEditDialog(afiliado)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleToggleEstado(afiliado.afiliadoId)}
                              title={afiliado.estado === 1 ? "Desactivar" : "Activar"}
                            >
                              <Power className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setDeletingAfiliadoId(afiliado.afiliadoId)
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

        {/* Create/Edit Afiliado Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingAfiliado ? "Editar Afiliado" : "Nuevo Afiliado"}
              </DialogTitle>
              <DialogDescription>
                {editingAfiliado
                  ? "Modifica los datos del afiliado"
                  : "Crea un nuevo afiliado proveedor"}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit}>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="usuario">Usuario *</Label>
                  <Select
                    value={formData.usuarioId}
                    onValueChange={(value) => setFormData({ ...formData, usuarioId: value })}
                    disabled={getUsuariosDisponibles().length === 0}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={getUsuariosDisponibles().length === 0 ? "No hay usuarios disponibles" : "Selecciona un usuario"} />
                    </SelectTrigger>
                    <SelectContent>
                      {getUsuariosDisponibles().length === 0 ? (
                        <div className="px-2 py-1.5 text-sm text-muted-foreground">
                          No hay usuarios disponibles
                        </div>
                      ) : (
                        getUsuariosDisponibles().map((usuario) => (
                          <SelectItem key={usuario.usuarioId} value={usuario.usuarioId.toString()}>
                            {usuario.username} ({usuario.email})
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="tipo">Tipo de Afiliado *</Label>
                    <Select
                      value={formData.tipo}
                      onValueChange={(value) => setFormData({ ...formData, tipo: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecciona un tipo" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="DISTRIBUIDOR">Distribuidor</SelectItem>
                        <SelectItem value="PROVEEDOR_LOCAL">Proveedor Local</SelectItem>
                        <SelectItem value="AGRICULTOR">Agricultor</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="ruc">RUC *</Label>
                    <Input
                      id="ruc"
                      value={formData.ruc}
                      onChange={(e) => setFormData({ ...formData, ruc: e.target.value })}
                      placeholder="11223344556"
                      maxLength={11}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="razonSocial">Razón Social *</Label>
                  <Input
                    id="razonSocial"
                    value={formData.razonSocial}
                    onChange={(e) => setFormData({ ...formData, razonSocial: e.target.value })}
                    placeholder="Nombre de la empresa"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="direccion">Dirección</Label>
                  <Input
                    id="direccion"
                    value={formData.direccion}
                    onChange={(e) => setFormData({ ...formData, direccion: e.target.value })}
                    placeholder="Dirección completa"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="contactoNombre">Nombre Contacto</Label>
                    <Input
                      id="contactoNombre"
                      value={formData.contactoNombre}
                      onChange={(e) => setFormData({ ...formData, contactoNombre: e.target.value })}
                      placeholder="Nombre de contacto"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="contactoTelefono">Teléfono Contacto</Label>
                    <Input
                      id="contactoTelefono"
                      value={formData.contactoTelefono}
                      onChange={(e) => setFormData({ ...formData, contactoTelefono: e.target.value })}
                      placeholder="999999999"
                      maxLength={9}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="calificacionSanitaria">Calificación Sanitaria</Label>
                  <Input
                    id="calificacionSanitaria"
                    type="number"
                    min="0"
                    max="100"
                    value={formData.calificacionSanitaria}
                    onChange={(e) => setFormData({ ...formData, calificacionSanitaria: e.target.value })}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit">
                  {editingAfiliado ? "Actualizar" : "Crear"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
              <AlertDialogDescription>
                Esta acción no se puede deshacer. Se eliminará el afiliado permanentemente.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (deletingAfiliadoId) {
                    handleDelete(deletingAfiliadoId)
                  }
                }}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Eliminar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
