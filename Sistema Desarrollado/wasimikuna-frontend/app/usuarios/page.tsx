"use client"

import { cn } from "@/lib/utils"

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
import { Plus, Pencil, Trash2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { usuariosAPI } from "@/lib/api"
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
import { ProtectedRoute } from "@/components/protected-route"

interface Usuario {
  usuarioId: number
  username: string
  email: string
  rol: {
    rolId: number
    nombre: string
    descripcion?: string
    nivelAcceso?: number
  }
  estado: number
}

export default function UsuariosPage() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<Usuario | null>(null)
  const [deletingUserId, setDeletingUserId] = useState<number | null>(null)
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    rol: "",
  })
  const { toast } = useToast()

  useEffect(() => {
    loadUsuarios()
  }, [])

  async function loadUsuarios() {
    try {
      const data = await usuariosAPI.getAll()
      setUsuarios(data)
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudieron cargar los usuarios",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  function openCreateDialog() {
    setEditingUser(null)
    setFormData({ username: "", email: "", password: "", rol: "" })
    setDialogOpen(true)
  }

  function openEditDialog(user: Usuario) {
    setEditingUser(user)
    setFormData({
      username: user.username,
      email: user.email,
      password: "",
      rol: typeof user.rol === "string" ? user.rol : user.rol.nombre,
    })
    setDialogOpen(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    
    // Validar campos requeridos
    if (!formData.username || !formData.email || !formData.rol) {
      toast({
        title: "Error",
        description: "Completa todos los campos obligatorios, incluyendo el rol",
        variant: "destructive",
      })
      return
    }

    if (!editingUser && !formData.password) {
      toast({
        title: "Error",
        description: "La contraseña es obligatoria para crear un usuario",
        variant: "destructive",
      })
      return
    }

    try {
      // Enviar el nombre del rol directamente, el backend lo resolverá
      const payload = {
        username: formData.username,
        email: formData.email,
        ...(formData.password && { password: formData.password }), // Solo incluir password si no está vacío
        rol: formData.rol, // Enviar el nombre del rol directamente
      }

      if (editingUser) {
        await usuariosAPI.update(editingUser.usuarioId, payload)
        toast({
          title: "Éxito",
          description: "Usuario actualizado correctamente",
        })
      } else {
        await usuariosAPI.create(payload)
        toast({
          title: "Éxito",
          description: "Usuario creado correctamente",
        })
      }
      setDialogOpen(false)
      loadUsuarios()
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo guardar el usuario",
        variant: "destructive",
      })
    }
  }

  async function handleDelete() {
    if (!deletingUserId) return
    try {
      await usuariosAPI.delete(deletingUserId)
      toast({
        title: "Éxito",
        description: "Usuario eliminado correctamente",
      })
      setDeleteDialogOpen(false)
      loadUsuarios()
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo eliminar el usuario",
        variant: "destructive",
      })
    }
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Gestión de Usuarios</h1>
              <p className="text-muted-foreground">Administra los usuarios del sistema</p>
            </div>
            <Button onClick={openCreateDialog}>
              <Plus className="h-4 w-4 mr-2" />
              Nuevo Usuario
            </Button>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Lista de Usuarios</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-center py-8 text-muted-foreground">Cargando...</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Username</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Rol</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {usuarios.map((usuario) => (
                      <TableRow key={usuario.usuarioId}>
                        <TableCell className="font-medium">{usuario.username}</TableCell>
                        <TableCell>{usuario.email}</TableCell>
                        <TableCell>{usuario.rol.nombre}</TableCell>
                        <TableCell>
                          <span
                            className={cn(
                              "px-2 py-1 rounded-full text-xs font-medium",
                              usuario.estado === 1 ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800",
                            )}
                          >
                            {usuario.estado === 1 ? "Activo" : "Inactivo"}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button variant="outline" size="sm" onClick={() => openEditDialog(usuario)}>
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setDeletingUserId(usuario.usuarioId)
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

        {/* Create/Edit Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingUser ? "Editar Usuario" : "Nuevo Usuario"}</DialogTitle>
              <DialogDescription>
                {editingUser ? "Modifica los datos del usuario" : "Completa los datos para crear un nuevo usuario"}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit}>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="username">Username</Label>
                  <Input
                    id="username"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Contraseña {editingUser && "(dejar vacío para no cambiar)"}</Label>
                  <Input
                    id="password"
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    required={!editingUser}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rol">Rol *</Label>
                  <Select value={formData.rol} onValueChange={(value) => setFormData({ ...formData, rol: value })}>
                    <SelectTrigger className={!formData.rol ? "border-red-500" : ""}>
                      <SelectValue placeholder="Selecciona un rol" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ADMIN_SYS">Administrador del Sistema</SelectItem>
                      <SelectItem value="MONITOR_CALIDAD">Monitor de Calidad</SelectItem>
                      <SelectItem value="OPERADOR_LOGISTICA">Operador de Logística</SelectItem>
                      <SelectItem value="NUTRICIONISTA">Nutricionista</SelectItem>
                      <SelectItem value="DIRECTOR_COLEGIO">Director de Colegio</SelectItem>
                      <SelectItem value="PROVEEDOR">Proveedor</SelectItem>
                      <SelectItem value="AUDITOR_OCI">Auditor OCI</SelectItem>
                    </SelectContent>
                  </Select>
                  {!formData.rol && <p className="text-sm text-red-500">El rol es obligatorio</p>}
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit">{editingUser ? "Actualizar" : "Crear"}</Button>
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
                Esta acción no se puede deshacer. El usuario será eliminado permanentemente.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete}>Eliminar</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
