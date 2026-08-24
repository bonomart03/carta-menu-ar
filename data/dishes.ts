export type Dish = {
  id: string;
  nombre: string;
  categoria: string;
  precio: number;
  descripcion: string;
  tags: string[];
  kcal: number;
  foto: string;
  model: string;
  dims: { ancho: number; alto: number; fondo: number };
  oculto?: boolean;
};

export const RESTAURANTE = {
  nombre: "La Cocina de Bono",
  claim: "Mirá cada plato en tu mesa, a tamaño real, antes de pedir",
};

export const DISHES: Dish[] = [
  // ---------------- ENTRANTES ----------------
  {
    id: "fries",
    oculto: true,
    nombre: "Patatas Fritas",
    categoria: "Entrantes",
    precio: 5500,
    descripcion:
      "Patatas cortadas a mano, doble fritura y sal marina. Crujientes por fuera, tiernas por dentro.",
    tags: ["Para compartir"],
    kcal: 380,
    foto: "/fotos/fries.jpg",
    model: "/modelos/fries.glb",
    dims: { ancho: 6, alto: 12, fondo: 8 },
  },
  {
    id: "salad",
    oculto: true,
    nombre: "Ensalada de la Huerta",
    categoria: "Entrantes",
    precio: 10500,
    descripcion:
      "Mezcla de hojas frescas, tomate cherry, zanahoria, maíz y vinagreta de la casa.",
    tags: ["Vegetariano", "Ligero"],
    kcal: 260,
    foto: "/fotos/salad.jpg",
    model: "/modelos/salad.glb",
    dims: { ancho: 18, alto: 8, fondo: 18 },
  },
  {
    id: "avocado",
    nombre: "Aguacate Fresco",
    categoria: "Entrantes",
    precio: 6500,
    descripcion:
      "Medio aguacate maduro con un toque de sal, limón y aceite de oliva virgen extra.",
    tags: ["3D realista", "Vegano"],
    kcal: 240,
    foto: "/fotos/avocado.jpg",
    model: "/modelos/avocado.glb",
    dims: { ancho: 5, alto: 8, fondo: 4 },
  },
  {
    id: "samosa",
    nombre: "Samosas Caseras",
    categoria: "Entrantes",
    precio: 7000,
    descripcion:
      "Crujientes empanadillas rellenas de patata y guisantes especiados, con chutney de menta.",
    tags: ["3D realista", "Vegetariano", "Picante"],
    kcal: 320,
    foto: "/fotos/samosa.jpg",
    model: "/modelos/samosa.glb",
    dims: { ancho: 26, alto: 8, fondo: 26 },
  },

  // ---------------- PRINCIPALES ----------------
  {
    id: "burger",
    nombre: "Hamburguesa de la Casa",
    categoria: "Principales",
    precio: 15000,
    descripcion:
      "Doble carne de vacuno madurado, cheddar fundido, bacon crujiente y salsa secreta en pan brioche.",
    tags: ["3D realista", "Popular"],
    kcal: 890,
    foto: "/fotos/burger.jpg",
    model: "/modelos/burger.glb",
    dims: { ancho: 24, alto: 14, fondo: 24 },
  },
  {
    id: "pizza",
    nombre: "Pizza Margherita",
    categoria: "Principales",
    precio: 12000,
    descripcion:
      "Masa madre fermentada 48 h, tomate San Marzano, mozzarella fior di latte y albahaca fresca.",
    tags: ["3D realista", "Vegetariano"],
    kcal: 760,
    foto: "/fotos/pizza.jpg",
    model: "/modelos/pizza.glb",
    dims: { ancho: 31, alto: 2, fondo: 32 },
  },
  {
    id: "hotdog",
    oculto: true,
    nombre: "Perrito Clásico",
    categoria: "Principales",
    precio: 9000,
    descripcion:
      "Salchicha de ternera, pan artesano, mostaza, kétchup y cebolla crujiente.",
    tags: ["Para llevar"],
    kcal: 540,
    foto: "/fotos/hotdog.jpg",
    model: "/modelos/hotdog.glb",
    dims: { ancho: 6, alto: 5, fondo: 18 },
  },
  {
    id: "taco",
    oculto: true,
    nombre: "Taco de Carnitas",
    categoria: "Principales",
    precio: 7000,
    descripcion:
      "Tortilla de maíz, carnitas de cerdo, cebolla, cilantro y salsa verde picante.",
    tags: ["Picante"],
    kcal: 320,
    foto: "/fotos/taco.jpg",
    model: "/modelos/taco.glb",
    dims: { ancho: 4, alto: 5, fondo: 13 },
  },
  {
    id: "fish",
    nombre: "Pescado del Día",
    categoria: "Principales",
    precio: 19500,
    descripcion:
      "Pescado fresco de lonja a la plancha, con verduras salteadas de temporada.",
    tags: ["3D realista", "Sin gluten"],
    kcal: 430,
    foto: "/fotos/fish.jpg",
    model: "/modelos/fish.glb",
    dims: { ancho: 7, alto: 14, fondo: 32 },
  },
  {
    id: "sushi",
    nombre: "Sushi Variado",
    categoria: "Principales",
    precio: 18900,
    descripcion:
      "Selección de makis y uramakis de salmón y aguacate, con salsa de soja y wasabi.",
    tags: ["3D realista", "Pescado"],
    kcal: 520,
    foto: "/fotos/sushi.jpg",
    model: "/modelos/sushi.glb",
    dims: { ancho: 30, alto: 5, fondo: 16 },
  },
  {
    id: "pasta",
    nombre: "Pasta Napolitana",
    categoria: "Principales",
    precio: 13500,
    descripcion:
      "Penne al dente con salsa de tomate San Marzano, carne y parmesano recién rallado.",
    tags: ["3D realista"],
    kcal: 680,
    foto: "/fotos/pasta.jpg",
    model: "/modelos/pasta.glb",
    dims: { ancho: 24, alto: 10, fondo: 24 },
  },

  // ---------------- POSTRES ----------------
  {
    id: "donut",
    oculto: true,
    nombre: "Donut Glaseado",
    categoria: "Postres",
    precio: 4000,
    descripcion: "Masa esponjosa con glaseado de azúcar. Recién hecho cada mañana.",
    tags: ["Dulce"],
    kcal: 290,
    foto: "/fotos/donut.jpg",
    model: "/modelos/donut.glb",
    dims: { ancho: 9, alto: 10, fondo: 6 },
  },
  {
    id: "cupcake",
    oculto: true,
    nombre: "Cupcake de Vainilla",
    categoria: "Postres",
    precio: 3500,
    descripcion: "Bizcocho de vainilla con cobertura cremada y virutas de colores.",
    tags: ["Dulce"],
    kcal: 240,
    foto: "/fotos/cupcake.jpg",
    model: "/modelos/cupcake.glb",
    dims: { ancho: 6, alto: 7, fondo: 6 },
  },
  {
    id: "icecream",
    oculto: true,
    nombre: "Helado Triple",
    categoria: "Postres",
    precio: 5800,
    descripcion: "Tres bolas —vainilla, chocolate y fresa— con barquillo y sirope.",
    tags: ["Frío"],
    kcal: 410,
    foto: "/fotos/icecream.jpg",
    model: "/modelos/icecream.glb",
    dims: { ancho: 7, alto: 16, fondo: 8 },
  },

  // ---------------- BEBIDAS ----------------
  {
    id: "cafe",
    nombre: "Café con Leche",
    categoria: "Bebidas",
    precio: 2500,
    descripcion: "Café de tueste natural con leche cremada. Servido bien caliente.",
    tags: ["3D realista", "Caliente"],
    kcal: 120,
    foto: "/fotos/cafe.jpg",
    model: "/modelos/cafe.glb",
    dims: { ancho: 14, alto: 6, fondo: 14 },
  },
  {
    id: "lemonade",
    oculto: true,
    nombre: "Limonada Natural",
    categoria: "Bebidas",
    precio: 4000,
    descripcion: "Limón exprimido, un toque de menta y azúcar de caña. Muy refrescante.",
    tags: ["Refrescante"],
    kcal: 110,
    foto: "/fotos/lemonade.jpg",
    model: "/modelos/lemonade.glb",
    dims: { ancho: 8, alto: 15, fondo: 6 },
  },
];

export const VISIBLES = DISHES.filter((d) => !d.oculto);
export const CATEGORIAS = ["Todo", ...Array.from(new Set(VISIBLES.map((d) => d.categoria)))];
