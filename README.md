# Visualizador Interactivo 3D de K-Means

Este proyecto es una aplicación web interactiva en 3D diseñada para simular y explicar de manera visual y didáctica el funcionamiento del algoritmo de agrupamiento (clustering) **K-Means** en un espacio tridimensional. 

Desarrollada con **React**, **Three.js** (WebGL) y una interfaz de usuario moderna con estilo **Glassmorphism**, la herramienta permite comprender la matemática espacial y el comportamiento de optimización del algoritmo en tiempo real.

---

## ¿Qué es el Algoritmo K-Means?

**K-Means** es uno de los algoritmos de aprendizaje no supervisado (unsupervised learning) más populares y sencillos en el campo del Machine Learning. Su objetivo principal es particionar un conjunto de $N$ observaciones en $K$ grupos (clústeres) distintos, de modo que cada punto de datos pertenezca al grupo con el centroide (media geométrica) más cercano.

### ¿Cómo funciona el algoritmo paso a paso?

El proceso de optimización sigue un ciclo iterativo que busca minimizar la inercia global o **WCSS** (Suma de los Cuadrados de las Distancias Intraclúster):

1. **Inicialización**:
   - Se seleccionan $K$ puntos iniciales en el espacio para que actúen como "centroides".
   - *Selección Aleatoria*: Se eligen $K$ puntos al azar del conjunto de datos.
   - *K-Means++*: Se eligen centroides de forma probabilística buscando que comiencen lo más alejados posible entre sí. Esto mejora la velocidad de convergencia y evita quedar atrapados en mínimos locales desfavorables.

2. **Fase de Asignación (Paso E - Expectación)**:
   - Se calcula la distancia euclidiana tridimensional desde cada punto de datos $P(x, y, z)$ hacia todos los centroides $C_j(x, y, z)$:
     $$d(P, C_j) = \sqrt{(P_x - C_{jx})^2 + (P_y - C_{jy})^2 + (P_z - C_{jz})^2}$$
   - Cada punto es asignado al clúster de su centroide más cercano.
   - Se actualiza el **WCSS** global sumando el cuadrado de estas distancias mínimas.

3. **Fase de Actualización (Paso M - Maximización)**:
   - Para cada clúster, se calcula el nuevo centroide hallando la media aritmética (el promedio de las coordenadas) de todos los puntos asignados a dicho grupo:
     $$C_j = \frac{1}{|S_j|} \sum_{P_i \in S_j} P_i$$
   - Si los centroides cambian de posición con respecto a la iteración anterior, el ciclo regresa a la **Fase de Asignación**.
   - Si los centroides no se mueven (o el cambio es menor a un umbral establecido), el algoritmo ha **convergido** y finaliza la agrupación.

---

## Características de la Aplicación

- **Gráfico 3D Interactivo**: Visualización fluida con WebGL. Puedes arrastrar con el ratón para rotar el plano 3D, usar la rueda para hacer zoom, y hacer clic derecho para desplazarte.
- **Movimiento Suave (Lerp)**: En lugar de dar saltos bruscos, los centroides se deslizan suavemente hacia sus nuevas posiciones a través del espacio 3D durante la fase de actualización, facilitando el seguimiento visual de la optimización.
- **Generadores de Datos Especiales**:
  - *Blobs Gaussianos*: Distribución estándar en nubes de datos esféricas.
  - *Esferas Concéntricas*: Muestra las limitaciones del K-Means lineal (ya que el algoritmo tiene dificultades con datos concéntricos no linealmente separables).
  - *Doble Hélice 3D*: Estructuras espirales entrelazadas.
  - *Ruido Uniforme*: Datos aleatorios homogéneos distribuidos en un cubo.
- **Enlaces Voronoi**: Líneas translúcidas de colores que se pueden activar para ver de qué forma cada punto conecta con su centroide correspondiente.
- **Gráfico SVG de Inercia**: Un gráfico en tiempo real que dibuja la curva de optimización de la inercia (WCSS) conforme avanzan las iteraciones.
- **Puntos Iniciales Monocromáticos**: Todos los puntos inician de color blanco para simular que no tienen etiquetas y cambian de color gradualmente en cuanto el algoritmo empieza a agruparlos.

---

## ¿Cómo usar y ejecutar este repositorio?

### Requisitos Previos

Asegúrate de tener instalado [Node.js](https://nodejs.org/) (versión 18 o superior) y `npm` en tu sistema.

### Instalación

1. **Clonar el repositorio**:
   ```bash
   git clone https://github.com/gabykap29/k-means.git
   cd k-means
   ```

2. **Instalar dependencias**:
   ```bash
   npm install
   ```

### Comandos de Desarrollo

- **Ejecutar el servidor local**:
  ```bash
  npm run dev
  ```
  Esto levantará el servidor de desarrollo Vite. Abre [http://localhost:5173](http://localhost:5173) en tu navegador para interactuar con la aplicación.

- **Compilar para producción**:
  ```bash
  npm run build
  ```
  Este comando optimiza y empaqueta la aplicación en la carpeta `dist/` para producción.

- **Previsualizar la compilación de producción**:
  ```bash
  npm run preview
  ```

---

## Tecnologías Utilizadas

- **Vite** + **React** (Interfaz Reactiva)
- **Three.js** (WebGL para Gráficos 3D)
- **Lucide React** (Paquete de Iconografía moderna)
- **Vanilla CSS** (Diseño y animaciones responsivas)

---

## Visualización y Repositorio Oficial

Esta aplicación proporciona una interfaz visual interactiva en tiempo real para simular la convergencia geométrica en 3D. Puedes clonar, auditar y contribuir al desarrollo de este simulador desde su repositorio oficial en GitHub:

🔗 **Repositorio GitHub**: [https://github.com/gabykap29/k-means.git](https://github.com/gabykap29/k-means.git)
