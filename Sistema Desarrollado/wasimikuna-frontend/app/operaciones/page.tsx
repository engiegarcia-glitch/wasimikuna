"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { recepcionesAPI, enviosAPI } from "@/lib/api"
import { ProtectedRoute } from "@/components/protected-route"
import { Upload, X, FileText, Eye } from "lucide-react"

interface Recepcion {
  recepcionId: number
  estadoConformidad: string
  fechaRecepcion: string
  observacionesGenerales: string
  actaArchivo?: string
  actaNombreArchivo?: string
  actaMimeType?: string
  envio?: {
    envioId?: number
    ordenCompra?: {
      ordenCompraId: number
    }
  }
}

interface Envio {
  envioId: number
  ordenCompra?: {
    ordenCompraId: number
    afiliado?: {
      razonSocial: string
    }
  }
  institucion?: {
    nombre: string
  }
}

export default function OperacionesPage() {
  const [recepciones, setRecepciones] = useState<Recepcion[]>([])
  const [envios, setEnvios] = useState<Envio[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const { toast } = useToast()

  const [formData, setFormData] = useState({
    estadoConformidad: "",
    fechaRecepcion: "",
    observacionesGenerales: "",
    envioId: "",
  })

  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [filePreview, setFilePreview] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [selectedRecepcion, setSelectedRecepcion] = useState<Recepcion | null>(null)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [isEditMode, setIsEditMode] = useState(false)
  const [editFormData, setEditFormData] = useState<Partial<Recepcion> | null>(null)
  const [editFile, setEditFile] = useState<File | null>(null)
  const [editFilePreview, setEditFilePreview] = useState<string | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      const [recepcionesData, enviosData] = await Promise.all([
        recepcionesAPI.getAll(),
        enviosAPI.getAll(),
      ])
      setRecepciones(recepcionesData)
      setEnvios(enviosData)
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      processFile(file)
    }
  }

  const processFile = (file: File) => {
    // Validate file type
    const validTypes = ["image/jpeg", "image/jpg", "image/png", "application/pdf"]
    if (!validTypes.includes(file.type)) {
      toast({
        title: "Error",
        description: "Solo se aceptan archivos PDF, JPG o PNG",
        variant: "destructive",
      })
      return
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "Error",
        description: "El archivo no debe superar los 5MB",
        variant: "destructive",
      })
      return
    }

    setSelectedFile(file)

    // Create preview for images
    if (file.type.startsWith("image/")) {
      const reader = new FileReader()
      reader.onloadend = () => {
        setFilePreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    } else {
      setFilePreview(null)
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) {
      processFile(file)
    }
  }

  const removeFile = () => {
    setSelectedFile(null)
    setFilePreview(null)
  }

  const openDetailModal = (recepcion: Recepcion) => {
    setSelectedRecepcion(recepcion)
    setEditFormData({
      estadoConformidad: recepcion.estadoConformidad,
      observacionesGenerales: recepcion.observacionesGenerales,
    })
    setIsEditMode(false)
    setShowDetailModal(true)
  }

  const viewFile = (recepcion: Recepcion) => {
    if (!recepcion.actaArchivo) {
      toast({
        title: "Aviso",
        description: "No hay archivo disponible para esta recepción",
      })
      return
    }

    try {
      // Decodificar base64 a bytes
      const byteCharacters = atob(recepcion.actaArchivo)
      const byteNumbers = new Array(byteCharacters.length)
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i)
      }
      const byteArray = new Uint8Array(byteNumbers)
      
      // Crear blob con el tipo MIME correcto
      const mimeType = recepcion.actaMimeType || "application/octet-stream"
      const blob = new Blob([byteArray], { type: mimeType })
      
      // Crear URL y abrir en nueva ventana
      const url = URL.createObjectURL(blob)
      
      // Abrir en nueva ventana
      const newWindow = window.open()
      if (newWindow) {
        if (mimeType.startsWith("image/") || mimeType === "application/pdf") {
          newWindow.location.href = url
        } else {
          // Para otros tipos, descargar
          const a = document.createElement("a")
          a.href = url
          a.download = recepcion.actaNombreArchivo || "archivo"
          newWindow.document.body.appendChild(a)
          a.click()
          newWindow.close()
        }
      } else {
        // Si no se puede abrir ventana, descargar directamente
        const a = document.createElement("a")
        a.href = url
        a.download = recepcion.actaNombreArchivo || "archivo"
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
      }
      
      // Limpiar URL después de 30 segundos
      setTimeout(() => URL.revokeObjectURL(url), 30000)
    } catch (error) {
      console.error("Error al visualizar archivo:", error)
      toast({
        title: "Error",
        description: "No se pudo procesar el archivo",
        variant: "destructive",
      })
    }
  }

  const startEdit = () => {
    setIsEditMode(true)
  }

  const cancelEdit = () => {
    setIsEditMode(false)
  }

  const handleEditFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      processEditFile(file)
    }
  }

  const processEditFile = (file: File) => {
    const validTypes = ["image/jpeg", "image/jpg", "image/png", "application/pdf"]
    if (!validTypes.includes(file.type)) {
      toast({
        title: "Error",
        description: "Solo se aceptan archivos PDF, JPG o PNG",
        variant: "destructive",
      })
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "Error",
        description: "El archivo no debe superar los 5MB",
        variant: "destructive",
      })
      return
    }

    setEditFile(file)

    if (file.type.startsWith("image/")) {
      const reader = new FileReader()
      reader.onloadend = () => {
        setEditFilePreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    } else {
      setEditFilePreview(null)
    }
  }

  const removeEditFile = () => {
    setEditFile(null)
    setEditFilePreview(null)
  }

  async function handleSaveEdit() {
    if (!selectedRecepcion || !editFormData) return

    try {
      // Primero, actualizar el estado y observaciones (sin archivo)
      const updatePayload = {
        recepcionId: selectedRecepcion.recepcionId,
        envio: selectedRecepcion.envio,
        comiteMiembro: null,
        fechaRecepcion: selectedRecepcion.fechaRecepcion,
        estadoConformidad: editFormData.estadoConformidad,
        observacionesGenerales: editFormData.observacionesGenerales,
      }

      await recepcionesAPI.update(selectedRecepcion.recepcionId, updatePayload)

      // Si hay un nuevo archivo, actualizarlo en una llamada separada
      if (editFile) {
        const actaArchivo = await convertFileToBase64(editFile)
        const archivePayload = {
          actaArchivo,
          actaMimeType: editFile.type,
          actaNombreArchivo: editFile.name.substring(0, 100),
        }
        await recepcionesAPI.updateArchivo(selectedRecepcion.recepcionId, archivePayload)
      }

      toast({
        title: "Éxito",
        description: "Recepción actualizada correctamente",
      })

      setIsEditMode(false)
      setEditFile(null)
      setEditFilePreview(null)
      loadData()
      setShowDetailModal(false)
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo actualizar la recepción",
        variant: "destructive",
      })
    }
  }

  const convertFileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.readAsDataURL(file)
      reader.onload = () => {
        const base64String = (reader.result as string).split(",")[1]
        resolve(base64String)
      }
      reader.onerror = (error) => reject(error)
    })
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!formData.envioId) {
      toast({
        title: "Error",
        description: "Debe seleccionar un envío",
        variant: "destructive",
      })
      return
    }

    if (!formData.estadoConformidad) {
      toast({
        title: "Error",
        description: "Debe seleccionar un estado de conformidad",
        variant: "destructive",
      })
      return
    }

    try {
      // Paso 1: Crear la recepción sin archivo primero
      const createPayload = {
        estadoConformidad: formData.estadoConformidad,
        fechaRecepcion: formData.fechaRecepcion,
        observacionesGenerales: formData.observacionesGenerales,
        envio: {
          envioId: Number.parseInt(formData.envioId),
        },
      }

      const recepcionCreada = await recepcionesAPI.create(createPayload)

      // Paso 2: Si hay archivo, actualizarlo en una llamada separada
      if (selectedFile) {
        const actaArchivo = await convertFileToBase64(selectedFile)
        const updatePayload = {
          actaArchivo,
          actaNombreArchivo: selectedFile.name.substring(0, 100),
          actaMimeType: selectedFile.type,
        }
        await recepcionesAPI.updateArchivo(recepcionCreada.recepcionId, updatePayload)
      }

      toast({
        title: "Éxito",
        description: "Recepción registrada correctamente",
      })

      // Reset form
      setFormData({
        estadoConformidad: "",
        fechaRecepcion: "",
        observacionesGenerales: "",
        envioId: "",
      })
      setSelectedFile(null)
      setFilePreview(null)
      setShowForm(false)
      loadData()
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo registrar la recepción",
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
              <h1 className="text-3xl font-bold">Operaciones</h1>
              <p className="text-muted-foreground">Gestiona las recepciones de productos</p>
            </div>
            <Button onClick={() => setShowForm(!showForm)}>{showForm ? "Cancelar" : "Nueva Recepción"}</Button>
          </div>

          {showForm && (
            <Card>
              <CardHeader>
                <CardTitle>Registrar Nueva Recepción</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="estadoConformidad">Estado de Conformidad</Label>
                      <Select
                        value={formData.estadoConformidad}
                        onValueChange={(value) => setFormData({ ...formData, estadoConformidad: value })}
                      >
                        <SelectTrigger id="estadoConformidad">
                          <SelectValue placeholder="Selecciona un estado" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="CONFORME">Conforme</SelectItem>
                          <SelectItem value="OBSERVADO">Observado</SelectItem>
                          <SelectItem value="RECHAZADO">Rechazado</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="fechaRecepcion">Fecha de Recepción</Label>
                      <Input
                        id="fechaRecepcion"
                        type="date"
                        value={formData.fechaRecepcion}
                        onChange={(e) => setFormData({ ...formData, fechaRecepcion: e.target.value })}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="envioId">Envío</Label>
                      {envios.length === 0 ? (
                        <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-md">
                          <p className="text-sm text-yellow-800">
                            No hay envíos disponibles. Primero debes crear órdenes de compra y luego crear envíos para ellas.
                          </p>
                        </div>
                      ) : (
                        <Select
                          value={formData.envioId}
                          onValueChange={(value) => setFormData({ ...formData, envioId: value })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Seleccionar envío" />
                          </SelectTrigger>
                          <SelectContent>
                            {envios.map((envio) => (
                              <SelectItem key={envio.envioId} value={envio.envioId.toString()}>
                                Envío #{envio.envioId} - Orden #{envio.ordenCompra?.ordenCompraId} - {envio.ordenCompra?.afiliado?.razonSocial || "Sin proveedor"}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="observacionesGenerales">Observaciones Generales</Label>
                    <Textarea
                      id="observacionesGenerales"
                      value={formData.observacionesGenerales}
                      onChange={(e) => setFormData({ ...formData, observacionesGenerales: e.target.value })}
                      rows={3}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Acta de Conformidad</Label>
                    <div
                      className={`relative border-2 border-dashed rounded-lg p-6 transition-colors ${
                        isDragging
                          ? "border-primary bg-primary/5"
                          : "border-muted-foreground/25 hover:border-muted-foreground/50"
                      }`}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                    >
                      {!selectedFile ? (
                        <div className="flex flex-col items-center justify-center gap-2 text-center">
                          <Upload className="h-10 w-10 text-muted-foreground" />
                          <div className="space-y-1">
                            <p className="text-sm font-medium">Subir Foto del Acta (PDF/JPG)</p>
                            <p className="text-xs text-muted-foreground">
                              Arrastra y suelta o haz clic para seleccionar
                            </p>
                            <p className="text-xs text-muted-foreground">Máximo 5MB</p>
                          </div>
                          <Input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            onChange={handleFileChange}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          />
                        </div>
                      ) : (
                        <div className="flex items-center gap-4">
                          {filePreview ? (
                            <img
                              src={filePreview || "/placeholder.svg"}
                              alt="Preview"
                              className="h-20 w-20 rounded object-cover border"
                            />
                          ) : (
                            <div className="h-20 w-20 rounded border flex items-center justify-center bg-muted">
                              <FileText className="h-8 w-8 text-muted-foreground" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate">{selectedFile.name}</p>
                            <p className="text-xs text-muted-foreground">{(selectedFile.size / 1024).toFixed(2)} KB</p>
                          </div>
                          <Button type="button" variant="ghost" size="icon" onClick={removeFile} className="shrink-0">
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2 justify-end">
                    <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                      Cancelar
                    </Button>
                    <Button type="submit">Guardar Recepción</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Recepciones Registradas</CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-center py-8 text-muted-foreground">Cargando...</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Estado de Conformidad</TableHead>
                      <TableHead>Orden de Compra</TableHead>
                      <TableHead>Fecha Recepción</TableHead>
                      <TableHead>Observaciones</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recepciones.map((recepcion) => (
                      <TableRow key={recepcion.recepcionId}>
                        <TableCell className="font-medium">{recepcion.estadoConformidad}</TableCell>
                        <TableCell>{recepcion.envio?.ordenCompra?.ordenCompraId || "N/A"}</TableCell>
                        <TableCell>{new Date(recepcion.fechaRecepcion).toLocaleDateString("es-PE")}</TableCell>
                        <TableCell>{recepcion.observacionesGenerales}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="outline" size="sm" onClick={() => openDetailModal(recepcion)}>
                            <Eye className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {/* MODAL: DETALLES DE RECEPCIÓN */}
          <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
            <DialogContent className="w-[95vw] max-w-[1200px] max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{isEditMode ? "Editar Recepción" : "Detalles de Recepción"}</DialogTitle>
                <DialogDescription>
                  {isEditMode ? "Modifica los datos de la recepción" : "Información completa de la operación de recepción"}
                </DialogDescription>
              </DialogHeader>
              {selectedRecepcion && editFormData && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-sm font-semibold">ID de Recepción</Label>
                      <p className="text-sm">{selectedRecepcion.recepcionId}</p>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm font-semibold">Orden de Compra</Label>
                      <p className="text-sm">#{selectedRecepcion.envio?.ordenCompra?.ordenCompraId || "N/A"}</p>
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm font-semibold">Fecha de Recepción</Label>
                      <p className="text-sm">{new Date(selectedRecepcion.fechaRecepcion).toLocaleDateString("es-PE")}</p>
                    </div>
                  </div>

                  {isEditMode ? (
                    <>
                      <div className="space-y-2">
                        <Label htmlFor="edit-estado" className="text-sm font-semibold">
                          Estado de Conformidad
                        </Label>
                        <Select
                          value={editFormData.estadoConformidad || ""}
                          onValueChange={(value) => handleEditChange("estadoConformidad", value)}
                        >
                          <SelectTrigger id="edit-estado">
                            <SelectValue placeholder="Selecciona un estado" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="CONFORME">Conforme</SelectItem>
                            <SelectItem value="OBSERVADO">Observado</SelectItem>
                            <SelectItem value="RECHAZADO">Rechazado</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="edit-observaciones" className="text-sm font-semibold">
                          Observaciones Generales
                        </Label>
                        <Textarea
                          id="edit-observaciones"
                          value={editFormData.observacionesGenerales || ""}
                          onChange={(e) => handleEditChange("observacionesGenerales", e.target.value)}
                          rows={4}
                          placeholder="Escribe las observaciones aquí"
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="space-y-2">
                        <Label className="text-sm font-semibold">Estado de Conformidad</Label>
                        <p className="text-sm font-medium">{selectedRecepcion.estadoConformidad}</p>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm font-semibold">Observaciones Generales</Label>
                        <p className="text-sm whitespace-pre-wrap bg-gray-50 p-3 rounded">
                          {selectedRecepcion.observacionesGenerales || "Sin observaciones"}
                        </p>
                      </div>
                    </>
                  )}

                  <div className="space-y-2">
                    <Label className="text-sm font-semibold">Acta de Conformidad</Label>
                    {isEditMode ? (
                      <div className="space-y-3">
                        {editFile || editFilePreview ? (
                          <div className="bg-green-50 p-4 rounded border border-green-200">
                            {editFilePreview && <img src={editFilePreview} alt="Preview" className="max-h-40 rounded mb-2" />}
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-sm font-medium">{editFile?.name}</p>
                                <p className="text-xs text-gray-500">{editFile?.type}</p>
                              </div>
                              <Button size="sm" variant="destructive" onClick={removeEditFile}>
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ) : selectedRecepcion.actaNombreArchivo ? (
                          <div className="bg-blue-50 p-3 rounded border border-blue-200">
                            <p className="text-sm font-medium">Archivo actual: {selectedRecepcion.actaNombreArchivo}</p>
                            <p className="text-xs text-gray-500 mb-3">{selectedRecepcion.actaMimeType}</p>
                            <Button size="sm" variant="outline" onClick={() => viewFile(selectedRecepcion)}>
                              <Eye className="h-4 w-4 mr-2" />
                              Ver actual
                            </Button>
                          </div>
                        ) : (
                          <p className="text-sm text-gray-500">No hay archivo actual</p>
                        )}

                        <div className="border-2 border-dashed rounded p-4 text-center cursor-pointer hover:bg-gray-50">
                          <input
                            type="file"
                            id="edit-file-input"
                            className="hidden"
                            onChange={handleEditFileChange}
                            accept=".pdf,.jpg,.jpeg,.png"
                          />
                          <label htmlFor="edit-file-input" className="cursor-pointer">
                            <Upload className="h-6 w-6 mx-auto mb-2 text-gray-400" />
                            <p className="text-sm font-medium">Haz clic para cambiar el archivo</p>
                            <p className="text-xs text-gray-500">PDF, JPG o PNG (máx. 5MB)</p>
                          </label>
                        </div>
                      </div>
                    ) : (
                      <>
                        {selectedRecepcion.actaNombreArchivo ? (
                          <div className="flex items-center justify-between bg-blue-50 p-3 rounded border border-blue-200">
                            <div className="flex items-center gap-2">
                              <FileText className="h-5 w-5 text-blue-600" />
                              <div>
                                <p className="text-sm font-medium">{selectedRecepcion.actaNombreArchivo}</p>
                                <p className="text-xs text-gray-500">{selectedRecepcion.actaMimeType || "Archivo"}</p>
                              </div>
                            </div>
                            <Button size="sm" onClick={() => viewFile(selectedRecepcion)}>
                              <Eye className="h-4 w-4 mr-2" />
                              Ver
                            </Button>
                          </div>
                        ) : (
                          <p className="text-sm text-gray-500">No hay archivo disponible</p>
                        )}
                      </>
                    )}
                  </div>

                  <div className="flex justify-end gap-2 pt-4">
                    {isEditMode ? (
                      <>
                        <Button variant="outline" onClick={cancelEdit}>
                          Cancelar
                        </Button>
                        <Button onClick={handleSaveEdit}>Guardar Cambios</Button>
                      </>
                    ) : (
                      <>
                        <Button variant="outline" onClick={() => setShowDetailModal(false)}>
                          Cerrar
                        </Button>
                        <Button onClick={startEdit}>Editar</Button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
