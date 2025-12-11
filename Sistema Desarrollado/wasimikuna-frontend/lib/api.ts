const API_BASE_URL = "http://localhost:8080/api"

export async function fetchAPI(endpoint: string, options?: RequestInit) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  })

  if (!response.ok) {
    throw new Error(`Error ${response.status}: ${response.statusText}`)
  }

  // Si la respuesta no tiene contenido, devolver null
  const contentLength = response.headers.get("content-length")
  if (response.status === 204 || contentLength === "0" || contentLength === null) {
    try {
      const text = await response.text()
      if (!text || text.trim() === "") {
        return null
      }
      return JSON.parse(text)
    } catch {
      return null
    }
  }

  return response.json()
}

export const usuariosAPI = {
  getAll: () => fetchAPI("/usuarios"),
  login: (username: string, password: string) => 
    fetchAPI("/usuarios/login", { 
      method: "POST", 
      body: JSON.stringify({ username, password }) 
    }),
  create: (data: any) => fetchAPI("/usuarios", { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: any) => fetchAPI(`/usuarios/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id: number) => fetchAPI(`/usuarios/${id}`, { method: "DELETE" }),
}

export const institucionesAPI = {
  getAll: () => fetchAPI("/instituciones"),
  create: (data: any) => fetchAPI("/instituciones", { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: any) => fetchAPI(`/instituciones/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id: number) => fetchAPI(`/instituciones/${id}`, { method: "DELETE" }),
  toggleEstado: (id: number) => fetchAPI(`/instituciones/${id}/toggle-estado`, { method: "PATCH" }),
}

export const productosAPI = {
  getAll: () => fetchAPI("/productos"),
  create: (data: any) => fetchAPI("/productos", { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: any) => fetchAPI(`/productos/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id: number) => fetchAPI(`/productos/${id}`, { method: "DELETE" }),
}

export const ordenesAPI = {
  getAll: () => fetchAPI("/ordenes-compra"),
  getById: (id: number) => fetchAPI(`/ordenes-compra/${id}`),
  getByAfiliado: (afiliadoId: number) => fetchAPI(`/ordenes-compra/afiliado/${afiliadoId}`),
  getByEstado: (estado: number) => fetchAPI(`/ordenes-compra/estado/${estado}`),
  create: (data: any) => fetchAPI("/ordenes-compra", { method: "POST", body: JSON.stringify(data) }),
  // Nuevo endpoint: crear orden con todos los detalles en una transacción atómica
  createWithDetails: (data: any) => fetchAPI("/ordenes-compra/con-detalles", { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: any) => fetchAPI(`/ordenes-compra/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  changeStatus: (id: number, estado: number) => fetchAPI(`/ordenes-compra/${id}/estado`, { method: "PATCH", body: JSON.stringify({ estado }) }),
  delete: (id: number) => fetchAPI(`/ordenes-compra/${id}`, { method: "DELETE" }),
}

export const detallesOrdenAPI = {
  getAll: () => fetchAPI("/detalles-orden"),
  getById: (id: number) => fetchAPI(`/detalles-orden/${id}`),
  getByOrden: (ordenCompraId: number) => fetchAPI(`/detalles-orden/orden/${ordenCompraId}`),
  getTotalOrden: (ordenCompraId: number) => fetchAPI(`/detalles-orden/orden/${ordenCompraId}/total`),
  create: (data: any) => fetchAPI("/detalles-orden", { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: any) => fetchAPI(`/detalles-orden/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  updateCantidad: (id: number, cantidad: number) => fetchAPI(`/detalles-orden/${id}/cantidad?cantidad=${cantidad}`, { method: "PATCH" }),
  delete: (id: number) => fetchAPI(`/detalles-orden/${id}`, { method: "DELETE" }),
}

export const recepcionesAPI = {
  getAll: () => fetchAPI("/recepciones"),
  create: (data: any) => fetchAPI("/recepciones", { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: any) => fetchAPI(`/recepciones/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  updateArchivo: (id: number, data: any) => fetchAPI(`/recepciones/${id}/archivo`, { method: "PUT", body: JSON.stringify(data) }),
}

export const afiliadosAPI = {
  getAll: () => fetchAPI("/afiliados"),
  create: (data: any) => fetchAPI("/afiliados", { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: any) => fetchAPI(`/afiliados/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id: number) => fetchAPI(`/afiliados/${id}`, { method: "DELETE" }),
  toggleEstado: (id: number) => fetchAPI(`/afiliados/${id}/toggle-estado`, { method: "PATCH" }),
}

export const platosAPI = {
  getAll: () => fetchAPI("/platos"),
  getById: (id: number) => fetchAPI(`/platos/${id}`),
  create: (data: any) => fetchAPI("/platos", { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: any) => fetchAPI(`/platos/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id: number) => fetchAPI(`/platos/${id}`, { method: "DELETE" }),
}

export const recetasAPI = {
  create: (data: any) => fetchAPI("/recetas", { method: "POST", body: JSON.stringify(data) }),
  getByPlato: (platoId: number) => fetchAPI(`/recetas/plato/${platoId}`),
  delete: (id: number) => fetchAPI(`/recetas/${id}`, { method: "DELETE" }),
}

export const enviosAPI = {
  getAll: () => fetchAPI("/envios"),
  create: (data: any) => fetchAPI("/envios", { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: any) => fetchAPI(`/envios/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  delete: (id: number) => fetchAPI(`/envios/${id}`, { method: "DELETE" }),
}
