export const original = 'https://cocinalaabundancia.com/'
export const mapUrl = 'https://maps.app.goo.gl/yn5CUeJiMqTZsL9v9'
export const whatsApp = 'https://wa.me/525573342834'

export const categories = [
  {id: 'all', name: 'Todo'},
  {id: 'day', name: 'Comida corrida'},
  {id: 'breakfast', name: 'Desayunos'},
  {id: 'carta', name: 'A la carta'},
  {id: 'broth', name: 'Pozole, pancita y birria'},
  {id: 'antojitos', name: 'Antojitos'},
  {id: 'drinks', name: 'Bebidas'},
] as const

export type Category = typeof categories[number]['id']
export type ItemCategory = Exclude<Category, 'all'>
export type Choice = {
  label: string
  options: string[]
  surcharges?: Record<string, number>
  when?: { group: string; options: string[] }
}
type Extra = { label: string; price: number; demo?: boolean }

export type Dish = {
  id: string
  name: string
  price: number
  category: ItemCategory
  description: string
  image?: string
  choices?: Choice[]
  extras?: Extra[]
  demo?: boolean
  soldOut?: boolean
}

const breakfastChoices: Choice[] = [
  {label: 'Bebida incluida', options: ['Café', 'Té', 'Jugo']},
  {label: 'Complemento incluido', options: ['Fruta', 'Jugo', 'Jugo y fruta']},
  {label: 'Fruta', options: ['Con granola', 'Con miel', 'Con yogur'],
    when: {group: 'Complemento incluido', options: ['Fruta', 'Jugo y fruta']}},
]
const chocolate = [{label: 'Chocolate caliente', price: 10}]
const filling = {label: 'Relleno', options: ['Tinga', 'Chicharrón', 'Champiñones', 'Pancita', 'Papas con rajas', 'Papas con longaniza', 'Picadillo', 'Queso']}
const typeChoice = (options: Record<string, number>): Choice[] => [{label: 'Tipo', options: Object.keys(options), surcharges: options}]
const breakfast = (id: string, name: string, description: string, image?: string, choices = breakfastChoices): Dish => ({
  id, name, description, image, choices, extras: chocolate, price: 80, category: 'breakfast',
})
const dish = (id: string, name: string, price: number, category: ItemCategory, description: string, image?: string): Dish => ({
  id, name, price, category, description, image,
})

export const dishes: Dish[] = [
  breakfast('chilaquiles', 'Chilaquiles con huevo o pollo', 'Totopos bañados en salsa, con bebida y complemento.', 'chilaquiles', [{label: 'Elige tu proteína', options: ['Huevo', 'Pollo']}, ...breakfastChoices]),
  breakfast('huevos', 'Huevos al gusto (3 pz)', 'Incluye bebida y complemento.', 'huevos'),
  breakfast('des-enchiladas', 'Enchiladas verdes de pollo (3 pz)', 'Con bebida y complemento de tu elección.', 'enchiladas'),
  breakfast('des-enmoladas', 'Enmoladas (3 pz)', 'Con mole, bebida y complemento.', 'enmoladas'),
  breakfast('hotcakes', 'Hot cakes (3 pz)', 'Incluye bebida y complemento.', 'hotcakes'),
  breakfast('molletes', 'Molletes (3 pz)', 'Pan con frijoles y queso gratinado.', 'molletes'),
  breakfast('des-tacos', 'Tacos dorados de pollo (3 pz)', 'Crujientes, con bebida y complemento.', 'tacos'),
  breakfast('pan', 'Pan francés', 'Incluye bebida y complemento.', 'pan'),
  breakfast('sandwich', 'Sándwich', 'Incluye bebida y complemento.', 'sandwich'),
  breakfast('cuernitos', 'Cuernitos', 'Incluye bebida y complemento.', 'cuernitos'),
  breakfast('sincronizadas', 'Sincronizadas', 'Incluye bebida y complemento.', 'sincronizadas'),
  breakfast('enfrijoladas', 'Enfrijoladas', 'Incluye bebida y complemento.', 'enfrijoladas'),
  dish('enchiladas', 'Enchiladas verdes', 110, 'carta', 'Especialidad casera.', 'enchiladas'),
  dish('ench-huevo', 'Enchiladas con huevo', 120, 'carta', 'Enchiladas acompañadas de huevo.', 'ench-huevo'),
  dish('ench-carne', 'Enchiladas con carne', 140, 'carta', 'Enchiladas acompañadas de carne.', 'ench-carne'),
  dish('enmoladas', 'Enmoladas', 110, 'carta', 'Tortillas bañadas en mole.', 'enmoladas'),
  dish('enm-huevo', 'Enmoladas con huevo', 120, 'carta', 'Enmoladas acompañadas de huevo.', 'enm-huevo'),
  dish('enm-carne', 'Enmoladas con carne', 140, 'carta', 'Enmoladas acompañadas de carne.', 'enm-carne'),
  dish('tacos', 'Tacos dorados', 110, 'carta', 'Tortillas doradas con crema, lechuga y queso.', 'tacos'),
  dish('milanesa', 'Milanesa', 110, 'carta', 'Milanesa empanizada y dorada.', 'milanesa'),
  dish('pechuga', 'Pechuga rellena', 140, 'carta', 'Pechuga con relleno, servida en rebanadas.', 'pechuga'),
  dish('carne', 'Carne asada', 110, 'carta', 'Carne dorada a la plancha.', 'carne'),
  dish('papas', 'Papas fritas', 45, 'carta', 'Papas doradas para acompañar.', 'papas'),
  dish('pozole', 'Pozole', 100, 'broth', 'Caldo con maíz cacahuazintle y guarniciones.', 'pozole'),
  dish('pancita', 'Pancita', 130, 'broth', 'Pancita en caldo rojo.', 'pancita'),
  dish('birria', 'Birria', 140, 'broth', 'Carne suave en su consomé.', 'birria'),
  {...dish('quesadilla', 'Quesadilla', 30, 'antojitos', 'Elige cómo prepararla y tu relleno.', 'quesadilla'),
    choices: [{label: 'Preparación', options: ['Al comal', 'Frita']}, filling], extras: [{label: 'Queso extra', price: 5}]},
  {...dish('gordita', 'Gordita', 35, 'antojitos', 'Antojito de masa de maíz.', 'gordita'), choices: typeChoice({'Sencilla': 0, 'Con queso': 10, 'Especial (chicharrón, pastor, suadero y queso)': 25})},
  {...dish('sope', 'Sope', 30, 'antojitos', 'Base de masa con frijoles y guarnición.', 'sope'), choices: typeChoice({'Sencillo': 0, 'Con guisado': 20, 'De pastor': 30, 'De suadero': 30, 'De bistec': 30, 'Especial (suadero, pastor y queso)': 40})},
  {...dish('huarache', 'Huarache', 60, 'antojitos', 'Masa de maíz al comal.', 'huarache'), choices: typeChoice({'Sencillo': 0, 'Con guisado': 20, 'De pastor': 40, 'De suadero': 40, 'De bistec': 60, 'Especial (suadero, pastor y queso)': 60})},
  dish('pambazo', 'Pambazo', 40, 'antojitos', 'Pan dorado y bañado en salsa de chile.', 'pambazo'),
  {...dish('tostada', 'Tostada', 35, 'antojitos', 'Tortilla crujiente con guarnición.', 'tostada'), choices: typeChoice({'Tinga': 0, 'Picadillo': 0, 'Pata': 0, 'Papas con longaniza': 0})},
  {...dish('taco', 'Taco', 50, 'antojitos', 'Taco de tortilla de maíz.', 'taco'), choices: typeChoice({'Suadero': 0, 'Pastor': 0, 'Bistec': 0})},
  {...dish('torta', 'Torta', 30, 'antojitos', 'Torta preparada al momento.', 'torta'), choices: typeChoice({'Jamón': 0, 'Pastor': 35, 'Suadero': 35, 'Bistec': 35, 'Milanesa': 35})},
  dish('refresco', 'Refresco', 25, 'drinks', 'Bebida embotellada.', 'refresco'),
  {...dish('cafe', 'Café o té', 25, 'drinks', 'Bebida caliente.', 'cafe'), choices: [{label: 'Bebida', options: ['Café', 'Té']}]},
  dish('agua-1l', 'Agua de sabor 1 L', 40, 'drinks', 'Un litro de agua fresca. Sabor sujeto a disponibilidad.', 'agua'),
  dish('agua-500', 'Agua de sabor ½ L', 20, 'drinks', 'Medio litro de agua fresca. Sabor sujeto a disponibilidad.', 'agua-500'),
]

export const featuredIds = ['enchiladas', 'chilaquiles', 'tacos', 'enmoladas', 'pozole', 'agua-1l']
export const dishById = new Map(dishes.map(item => [item.id, item]))

const daily = [0, 1, 2, 3, 4, 5, 6]
const weekdays = [1, 2, 3, 4, 5]
const schedule = {
  breakfast: {days: [1, 2, 3, 4, 5, 6], start: 540, end: 720, label: 'Lun–sáb · 9:00–12:00'},
  carta: {days: daily, start: 540, end: 1020, label: 'Todos los días · 9:00–17:00'},
  broth: {days: [5, 6], start: 600, end: 1320, label: 'Vie–sáb · 10:00–22:00'},
  antojitos: {days: [5, 6], start: 960, end: 1350, label: 'Vie–sáb · 16:00–22:30'},
}
export const hours = {
  day: 'Lunes a viernes · consulta el menú por WhatsApp', breakfast: schedule.breakfast.label,
  carta: schedule.carta.label, broth: schedule.broth.label, antojitos: schedule.antojitos.label,
  drinks: 'Durante el servicio',
}
const week = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const localTime = new Intl.DateTimeFormat('en-US', {timeZone: 'America/Mexico_City', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23'})
export function availability(now: Date) {
  const parts = Object.fromEntries(localTime.formatToParts(now).map(part => [part.type, part.value]))
  const day = week.indexOf(parts.weekday)
  const minutes = Number(parts.hour) * 60 + Number(parts.minute)
  const matches = (entry: typeof schedule.carta) => entry.days.includes(day) && minutes >= entry.start && minutes < entry.end
  const open = Object.values(schedule).some(matches)
  return {open, breakfast: matches(schedule.breakfast), carta: matches(schedule.carta),
    broth: matches(schedule.broth), antojitos: matches(schedule.antojitos), drinks: open,
    day: weekdays.includes(day) && matches(schedule.carta)}
}

export const money = (amount: number) => new Intl.NumberFormat('es-MX', {style: 'currency', currency: 'MXN', maximumFractionDigits: 0}).format(amount)
export const normalized = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
