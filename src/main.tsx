import {createRoot} from 'react-dom/client'
import {useEffect, useRef, useState, type FormEvent, type ReactNode} from 'react'
import {
  Bike, Check, ChevronDown, Clock3, Coffee, Copy, Drumstick, LocateFixed,
  MapPin, MessageCircle, Minus, Plus, Search, ShoppingBag, Soup, Store, Utensils, X,
} from 'lucide-react'
import '@fontsource-variable/dm-sans'
import '@fontsource/fraunces/500.css'
import '@fontsource/fraunces/600.css'
import '@fontsource/fraunces/500-italic.css'
import {availability, categories, dishById, dishes, featuredIds, hours, mapUrl, money, normalized, original, whatsApp, type Category, type Dish} from './menu'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import './style.css'

type Line = { id: string; dishId: string; qty: number; choices: string[]; extras: string[]; note: string }
type Mode = 'table' | 'pickup' | 'delivery'
const modes = {
  table: {label: 'Comer aquí', message: 'Consumo en el establecimiento', icon: Utensils},
  pickup: {label: 'Recoger', message: 'Recoger en el restaurante', icon: Store},
  delivery: {label: 'A domicilio', message: 'Entrega a domicilio', icon: Bike},
}
const categoryIcons = {all: Utensils, day: Soup, breakfast: Coffee, carta: Drumstick, broth: Soup, antojitos: Utensils, drinks: Coffee}
const storageKey = 'cla_v2_cart'
const cartTTL = 24 * 60 * 60 * 1000
const business = {lat: 19.27681612979457, lng: -99.17129268331983}
function distanceKm(lat: number, lng: number) {
  const rad = (v: number) => v * Math.PI / 180
  const a = Math.sin(rad(lat - business.lat) / 2) ** 2 + Math.cos(rad(business.lat)) * Math.cos(rad(lat)) * Math.sin(rad(lng - business.lng) / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}
const featured = featuredIds.flatMap(id => dishById.get(id) ?? [])
const qtyLimit = 99

function readCart(): Line[] {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (!stored || !Number.isFinite(stored.savedAt) || Date.now() - stored.savedAt > cartTTL || Date.now() < stored.savedAt || !Array.isArray(stored.cart)) return []
    return stored.cart.filter((line: Line) => line && typeof line.id === 'string' && dishById.has(line.dishId)
      && !dishById.get(line.dishId)?.soldOut && Number.isInteger(line.qty) && line.qty > 0 && line.qty <= qtyLimit
      && Array.isArray(line.choices) && line.choices.every((choice: unknown) => typeof choice === 'string')
      && Array.isArray(line.extras) && line.extras.every((extra: unknown) => typeof extra === 'string')
      && typeof line.note === 'string')
  } catch {
    return []
  }
}

function linePrice(line: Line) {
  const item = dishById.get(line.dishId)
  const extras = item?.extras?.filter(extra => line.extras.includes(extra.label)) ?? []
  const customization = item?.choices?.reduce((sum, group, index) =>
    sum + (group.surcharges?.[line.choices[index]] ?? 0), 0) ?? 0
  return ((item?.price ?? 0) + customization + extras.reduce((sum, extra) => sum + extra.price, 0)) * line.qty
}

function Brand() {
  return <a className="brand" href="#inicio" aria-label="Cocina La Abundancia, inicio">
    <span className="brand-mark"><Soup size={25} strokeWidth={1.6}/></span>
    <span><span className="brand-small">COCINA</span><strong>La Abundancia</strong></span>
  </a>
}

function FoodPhoto({item, eager = false}: {item: Dish; eager?: boolean}) {
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const Icon = categoryIcons[item.category]
  return <div className={'food-photo ' + (item.image && !ready && !failed ? 'loading-photo' : '')}>
    {!item.image || failed ? <Icon size={28} strokeWidth={1.45} aria-hidden="true"/> :
      <img src={import.meta.env.BASE_URL + 'assets/' + item.image + '.webp'} alt={item.name} loading={eager ? 'eager' : 'lazy'}
        onLoad={() => setReady(true)} onError={() => setFailed(true)}/>}
  </div>
}

function Stepper({qty, onChange, label, min = 1}: {qty: number; onChange: (qty: number) => void; label: string; min?: number}) {
  return <div className="stepper" aria-label={label}>
    <button type="button" aria-label={'Reducir cantidad de ' + label} disabled={qty <= min} onClick={() => onChange(qty - 1)}><Minus size={15}/></button>
    <span>{qty}</span>
    <button type="button" aria-label={'Aumentar cantidad de ' + label} disabled={qty >= qtyLimit} onClick={() => onChange(qty + 1)}><Plus size={15}/></button>
  </div>
}

function Sheet({title, close, children, className = ''}: {title: string; close: () => void; children: ReactNode; className?: string}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = dialog.current
    node?.showModal()
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      node?.close()
      document.body.style.overflow = previous
    }
  }, [])
  return <dialog ref={dialog} className={'sheet ' + className} aria-labelledby="sheet-title"
    onCancel={event => {event.preventDefault(); close()}}
    onClick={event => {if (event.target === event.currentTarget) close()}}>
    <section className="sheet-inner">
      <header className="sheet-header"><h2 id="sheet-title">{title}</h2>
        <button className="icon-button" type="button" aria-label="Cerrar" onClick={close}><X size={21}/></button>
      </header>
      {children}
    </section>
  </dialog>
}

function Configure({item, edit, close, save, inHours}: {item: Dish; edit?: Line; close: () => void; save: (line: Line) => void; inHours: boolean}) {
  const [qty, setQty] = useState(edit?.qty ?? 1)
  const [choices, setChoices] = useState(() => item.choices?.map((group, index) =>
    group.options.includes(edit?.choices[index] ?? '') ? edit!.choices[index] : group.options[0]
  ) ?? [])
  const [extras, setExtras] = useState(edit?.extras ?? [])
  const [note, setNote] = useState(edit?.note ?? '')
  const groups = item.choices ?? []
  const visible = groups.map(group => {
    const condition = group.when
    if (!condition) return true
    const dependency = groups.findIndex(candidate => candidate.label === condition.group)
    return condition.options.includes(choices[dependency])
  })
  const line = {id: edit?.id ?? '', dishId: item.id, qty, choices: choices.map((choice, index) => visible[index] ? choice : ''), extras, note: note.trim()}

  return <Sheet title={edit ? 'Editar platillo' : 'Personaliza tu platillo'} close={close}>
    <form onSubmit={event => {event.preventDefault(); save(line)}}>
      <div className="configure-intro">
        <FoodPhoto item={item} eager/>
        <div><h3>{item.name}</h3><p>{item.description}</p><strong>{money(item.price)}</strong></div>
      </div>
      {!inHours && <p className="notice"><Clock3 size={17}/><span>Fuera de horario para este platillo. Consulta su disponibilidad antes de pedir.</span></p>}
      {groups.map((group, index) => visible[index] && <label className="field" key={group.label}>{group.label}
        <span className="select-field"><select required value={choices[index] ?? ''} onChange={event => {
          setChoices(current => current.map((choice, position) => position === index ? event.target.value : choice))
        }}>{group.options.map(option => {
          const surcharge = group.surcharges?.[option]
          return <option key={option} value={option}>{option}{surcharge ? ' (+' + money(surcharge) + ')' : ''}</option>
        })}</select><ChevronDown size={17}/></span>
      </label>)}
      {item.extras && <fieldset className="extras"><legend>Extras</legend>{item.extras.map(extra => <label key={extra.label}>
        <input type="checkbox" checked={extras.includes(extra.label)} onChange={event => {
          setExtras(current => event.target.checked ? [...current, extra.label] : current.filter(label => label !== extra.label))
        }}/>
        <span>{extra.label}{extra.demo && <small> · Ejemplo</small>}</span><strong>+{money(extra.price)}</strong>
      </label>)}</fieldset>}
      <label className="field">Nota para la cocina <span className="optional">Opcional</span>
        <textarea value={note} onChange={event => setNote(event.target.value)} rows={2} maxLength={200} placeholder="Ej. Sin cebolla"/>
      </label>
      <div className="sheet-actions split-actions">
        <Stepper qty={qty} label={item.name} onChange={setQty}/>
        <button className="primary" type="submit"><span>{edit ? 'Guardar cambios' : 'Agregar al pedido'}</span><strong>{money(linePrice(line))}</strong></button>
      </div>
    </form>
  </Sheet>
}

function DeliveryMap({coordinates, onSelect}: {coordinates: string; onSelect: (lat: number, lng: number) => void}) {
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const pin = useRef<L.CircleMarker | null>(null)
  const select = useRef(onSelect)
  select.current = onSelect
  useEffect(() => {
    if (!container.current) return
    const instance = L.map(container.current, {scrollWheelZoom: false}).setView([business.lat, business.lng], 15)
    map.current = instance
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19, attribution: '&copy; OpenStreetMap'}).addTo(instance)
    instance.on('click', event => select.current(event.latlng.lat, event.latlng.lng))
    return () => {instance.remove(); map.current = null; pin.current = null}
  }, [])
  useEffect(() => {
    if (!map.current) return
    if (!coordinates) {pin.current?.remove(); pin.current = null; return}
    const parts = coordinates.split(',').map(Number)
    if (parts.length !== 2 || !parts.every(Number.isFinite)) return
    const point: L.LatLngExpression = [parts[0], parts[1]]
    if (pin.current) pin.current.setLatLng(point)
    else pin.current = L.circleMarker(point, {radius: 9, color: '#fff', weight: 3, fillColor: '#526b39', fillOpacity: 1}).addTo(map.current)
    map.current.setView(point, 16)
  }, [coordinates])
  return <div><p>Elige la ubicación de entrega tocando el mapa o usando tu ubicación.</p>
    <div ref={container} className="delivery-map" aria-label="Mapa de ubicación de entrega"/>
    <button type="button" className="text-button" onClick={() => {const center = map.current?.getCenter(); if (center) onSelect(center.lat, center.lng)}}>Usar el centro del mapa</button>
  </div>
}

function App() {
  const [cart, setCart] = useState(readCart)
  const [now, setNow] = useState(() => new Date())
  const [category, setCategory] = useState<Category>('all')
  const [query, setQuery] = useState('')
  const [stock, setStock] = useState('all')
  const [showFull, setShowFull] = useState(false)
  const [view, setView] = useState<'cart' | 'checkout' | 'preview' | null>(null)
  const [configuration, setConfiguration] = useState<{item: Dish; line?: Line} | null>(null)
  const [toast, setToast] = useState('')
  const toastTimer = useRef<number | undefined>(undefined)
  const [mode, setMode] = useState<Mode>('pickup')
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [reference, setReference] = useState('')
  const [betweenStreets, setBetweenStreets] = useState('')
  const [pickupTime, setPickupTime] = useState('')
  const [coordinates, setCoordinates] = useState('')
  const [geoStatus, setGeoStatus] = useState('')
  const [orderNote, setOrderNote] = useState('')
  const [preview, setPreview] = useState('')
  const previewField = useRef<HTMLTextAreaElement>(null)
  const searchField = useRef<HTMLInputElement>(null)
  const cartPanel = useRef<HTMLElement>(null)

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 20000)
    return () => {window.clearInterval(timer); window.clearTimeout(toastTimer.current)}
  }, [])
  useEffect(() => {
    try {localStorage.setItem(storageKey, JSON.stringify({cart, savedAt: Date.now()}))} catch { /* Cart remains available in memory. */ }
  }, [cart])

  const status = availability(now)
  const quantity = cart.reduce((sum, line) => sum + line.qty, 0)
  const subtotal = cart.reduce((sum, line) => sum + linePrice(line), 0)
  const point = coordinates ? coordinates.split(',').map(Number) : []
  const km = point.length === 2 && point.every(Number.isFinite) ? distanceKm(point[0], point[1]) : null
  const shipping = mode === 'delivery' && km !== null ? Math.ceil(km) * 10 : 0
  const packaging = mode === 'table' ? 0 : cart.reduce((sum, line) => sum + (['pozole', 'pancita', 'birria'].includes(line.dishId) ? 5 : 10) * line.qty, 0)
  const shippingPending = mode === 'delivery' && km === null
  const total = subtotal + shipping + packaging
  const outside = cart.some(line => {
    const item = dishById.get(line.dishId)
    return item && !status[item.category]
  })

  const searching = query.trim() !== ''
  const browsingAll = category === 'all' && !searching && stock === 'all' && !showFull
  const match = normalized(query.trim())
  const results = browsingAll ? featured : dishes.filter(item =>
    (category === 'all' || category === item.category) &&
    normalized([item.name, item.description, categories.find(cat => cat.id === item.category)?.name].join(' ')).includes(match) &&
    (stock === 'all' || (stock === 'available' ? !item.soldOut && status[item.category] : item.soldOut || !status[item.category]))
  )

  function announce(message: string) {
    window.clearTimeout(toastTimer.current)
    setToast(message)
    toastTimer.current = window.setTimeout(() => setToast(''), 3000)
  }

  function pickCategory(value: Category) {
    setCategory(value)
    setShowFull(false)
  }

  function openCart() {
    if (window.matchMedia('(min-width: 980px)').matches) {
      cartPanel.current?.scrollIntoView({block: 'nearest', behavior: 'smooth'})
      cartPanel.current?.focus({preventScroll: true})
    } else {
      setView('cart')
    }
  }

  function saveLine(line: Line) {
    const editing = Boolean(line.id)
    const id = line.id || crypto.randomUUID()
    setCart(current => {
      if (editing) return current.map(entry => entry.id === line.id ? line : entry)
      const match = current.find(entry => entry.dishId === line.dishId && entry.note === line.note
        && JSON.stringify(entry.choices) === JSON.stringify(line.choices)
        && JSON.stringify(entry.extras) === JSON.stringify(line.extras) && entry.qty + line.qty <= qtyLimit)
      return match
        ? current.map(entry => entry.id === match.id ? {...entry, qty: entry.qty + line.qty} : entry)
        : [...current, {...line, id}]
    })
    setConfiguration(null)
    announce(editing ? 'Cambios guardados' : 'Agregado a tu pedido')
  }

  function updateQuantity(id: string, qty: number) {
    setCart(current => qty <= 0 ? current.filter(line => line.id !== id) : current.map(line => line.id === id ? {...line, qty} : line))
  }

  function locate() {
    if (!navigator.geolocation) {
      setGeoStatus('La ubicación no está disponible. Escribe tu dirección.')
      return
    }
    setGeoStatus('Buscando tu ubicación…')
    navigator.geolocation.getCurrentPosition(position => {
      setCoordinates(position.coords.latitude.toFixed(5) + ', ' + position.coords.longitude.toFixed(5))
      setGeoStatus('Ubicación añadida al borrador.')
    }, () => setGeoStatus('No se pudo obtener la ubicación. Escribe tu dirección.'), {timeout: 8000, maximumAge: 30000})
  }

  function buildPreview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!cart.length) return
    const message = [
      '*Pedido · Cocina La Abundancia*',
      'Modalidad: ' + modes[mode].message,
      'Nombre: ' + name.trim(),
    ]
    if (mode === 'pickup' && pickupTime) message.push('Hora estimada de recolección: ' + pickupTime)
    if (mode === 'delivery') {
      message.push('Dirección: ' + address.trim())
      if (betweenStreets.trim()) message.push('Entre calles: ' + betweenStreets.trim())
      if (reference.trim()) message.push('Referencias: ' + reference.trim())
      if (coordinates) message.push('Ubicación: https://maps.google.com/?q=' + encodeURIComponent(coordinates))
    }
    message.push('', '*Platillos*')
    for (const line of cart) {
      const item = dishById.get(line.dishId)
      message.push(line.qty + ' × ' + (item?.name ?? '') + ' · ' + money(linePrice(line)) + (item?.demo ? ' (ejemplo)' : ''))
      const choices = line.choices.map((choice, index) => {
        const surcharge = item?.choices?.[index]?.surcharges?.[choice]
        return surcharge ? choice + ' (+' + money(surcharge) + ' c/u)' : choice
      }).filter(Boolean)
      const details = [...choices, ...(item?.extras?.filter(extra => line.extras.includes(extra.label)).map(extra => extra.label + ' (+' + money(extra.price) + ' c/u' + (extra.demo ? ', ejemplo' : '') + ')') ?? [])]
      if (details.length) message.push('  ' + details.join(' · '))
      if (line.note) message.push('  Nota: ' + line.note)
    }
    if (orderNote.trim()) message.push('', 'Instrucciones: ' + orderNote.trim())
    message.push('', 'Subtotal: ' + money(subtotal), 'Empaque: ' + money(packaging), 'Envío: ' + (shippingPending ? 'Por confirmar' : mode === 'delivery' ? money(shipping) + ' (' + km!.toFixed(1) + ' km estimados)' : 'No aplica'), '*Total estimado: ' + money(total) + (shippingPending ? ' + envío por confirmar' : '') + '*', '', 'La disponibilidad y el envío se confirman por WhatsApp.')
    if (outside) message.push('Incluye platillos fuera de su horario de servicio.')
    setPreview(message.join('\n'))
    setView('preview')
  }

  function sendOrder() {
    const url = whatsApp + '?text=' + encodeURIComponent(preview)
    if (url.length > 2000) { announce('El pedido es demasiado largo. Reduce productos o envíalo en dos partes.'); return }
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  async function copyPreview() {
    try {
      await navigator.clipboard.writeText(preview)
      announce('Mensaje copiado')
    } catch {
      previewField.current?.select()
      announce('Texto seleccionado para copiar')
    }
  }

  function cartContents(inSheet = false) {
    return <>
      {cart.length ? <>
        <ul className="cart-lines">{cart.map(line => {
          const item = dishById.get(line.dishId)!
          const details = [...line.choices, ...line.extras, line.note].filter(Boolean).join(' · ')
          return <li className="cart-line" key={line.id}>
            <div className="line-heading"><h3>{item.name}</h3><strong>{money(linePrice(line))}</strong></div>
            {details && <p>{details}</p>}
            <div className="line-actions">
              <Stepper qty={line.qty} min={0} label={item.name} onChange={next => updateQuantity(line.id, next)}/>
              <button className="text-button" onClick={() => setConfiguration({item, line})} aria-label={'Editar ' + item.name}>Editar</button>
              <button className="text-button remove" onClick={() => updateQuantity(line.id, 0)} aria-label={'Quitar ' + item.name}>Quitar</button>
            </div>
          </li>
        })}</ul>
        <label className="field order-note">Instrucciones del pedido <span className="optional">Opcional</span>
          <textarea rows={2} maxLength={250} value={orderNote} onChange={event => setOrderNote(event.target.value)} placeholder="Ej. Separar las salsas"/>
        </label>
        <div className="cart-bottom"><div className="total-row"><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
          <button className="primary checkout-button" onClick={() => setView('checkout')}>Continuar pedido</button>
        </div>
      </> : <div className="cart-empty">
        <span className="empty-icon"><ShoppingBag size={26} strokeWidth={1.5}/></span>
        <strong>Tu pedido está vacío</strong><p>Agrega algo del menú para empezar.</p>
        {inSheet && <a className="primary" href="#menu" onClick={() => setView(null)}>Explorar menú</a>}
      </div>}
    </>
  }

  function card(item: Dish) {
    const label = categories.find(entry => entry.id === item.category)?.name
    return <article className={'dish-card' + (item.soldOut ? ' sold-out' : '')} key={item.id}>
      <div className="dish-image">
        <FoodPhoto item={item}/>
        <span className={'photo-label' + (item.soldOut ? ' unavailable' : '')}>{item.soldOut ? 'Agotado · Ejemplo' : item.demo ? 'Menú de ejemplo' : label}</span>
      </div>
      <div className="dish-info">
        <h3><button type="button" onClick={() => setConfiguration({item})} disabled={item.soldOut}>{item.name}</button></h3>
        <p>{item.description}</p>
        <div className="dish-bottom"><strong>{money(item.price)}</strong>
          {!item.soldOut && !status[item.category] && <span className="dish-status"><Clock3 size={13}/> Fuera de horario</span>}
          <button className="add-button" type="button" disabled={item.soldOut} aria-label={'Personalizar y agregar ' + item.name} onClick={() => setConfiguration({item})}><Plus size={21}/></button>
        </div>
      </div>
    </article>
  }

  const selected = categories.find(entry => entry.id === category)
  const checkoutMode = modes[mode].label

  return <>
    <a className="skip" href="#menu">Ir al menú</a>
    <header id="inicio" className="topbar">
      <div className="header-inner wrap">
        <Brand/>
        <nav aria-label="Navegación principal"><a href="#menu">Menú</a><a href="#horarios">Horarios</a><a href="#ubicacion">Ubicación</a></nav>
        <button className="header-cart" onClick={openCart}><ShoppingBag size={18}/> <span>Mi pedido</span><b>{quantity}</b></button>
      </div>
    </header>
    <main>
      <div className="wrap">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <div className="hero-location"><MapPin size={15}/> TLALPAN, CIUDAD DE MÉXICO</div>
            <h1 id="hero-title"><span>Como en</span> <em>casa.</em></h1>
            <p>Comida mexicana casera. Desayunos, guisos y antojitos para comer aquí, recoger o pedir a domicilio.</p>
            <div className="hero-actions"><a className="hero-cta" href="#menu"><Utensils size={17}/> Ver menú</a>
              <span className="opening"><i className={status.open ? 'open' : 'closed'}/>{status.open ? 'Abierto ahora' : 'Cerrado ahora'}</span></div>
          </div>
          <figure className="hero-photo"><img src={import.meta.env.BASE_URL + 'assets/hero.webp'} alt="Enchiladas verdes con crema, queso fresco y cebolla" fetchPriority="high"/></figure>
        </section>

        <section className="services" aria-label="Modalidades de pedido">
          {(Object.entries(modes) as [Mode, typeof modes[Mode]][]).map(([key, value]) => {
            const Icon = value.icon
            const captions = {table: 'En el restaurante', pickup: 'Pasa por tu pedido', delivery: 'Envío local en Tlalpan'}
            return <button className={'service' + (mode === key ? ' service-selected' : '')} key={key} aria-pressed={mode === key} onClick={() => {
              setMode(key)
              document.getElementById('menu')?.scrollIntoView({behavior: 'smooth'})
            }}><span className="service-icon"><Icon size={21} strokeWidth={1.65}/></span><span><strong>{value.label}</strong><small>{captions[key]}</small></span></button>
          })}
        </section>

        <div className="order-layout" id="menu">
          <section className="catalog" aria-labelledby="menu-title">
            <div className="menu-heading"><div><h2 id="menu-title">El menú</h2><p>Explora la carta y arma tu pedido.</p></div>
              <label className="search"><Search size={18}/><input type="search" ref={searchField} placeholder="Buscar platillo" aria-label="Buscar platillo" value={query}
                onChange={event => {setQuery(event.target.value); setCategory('all')}}/>
                {query && <button type="button" aria-label="Limpiar búsqueda" onClick={() => {setQuery(''); searchField.current?.focus()}}><X size={17}/></button>}
              </label></div>
            <div className="catalog-sticky">
              <div className="chips" aria-label="Categorías del menú">
                {categories.map(entry => <button type="button" key={entry.id} aria-pressed={category === entry.id} onClick={() => {
                  pickCategory(entry.id)
                  const catalog = document.getElementById('menu')
                  if (catalog && catalog.getBoundingClientRect().top < 0) catalog.scrollIntoView({behavior: 'smooth'})
                }}>{entry.name}</button>)}
              </div>
            </div>
            {browsingAll && <div className="daily">
              <span className="daily-icon"><Soup size={23} strokeWidth={1.55}/></span>
              <div><strong>Menú del día</strong><p>Consulta los platillos disponibles por WhatsApp.</p></div>
              <a href={whatsApp} target="_blank" rel="noreferrer">Consultar menú</a>
            </div>}
            <div className="results-heading">
              <h3>{searching ? 'Resultados' : browsingAll ? 'Los clásicos' : category === 'all' ? 'Todos los platillos' : selected?.name}</h3>
              <label className="availability-filter"><span className="sr-only">Filtrar por disponibilidad</span>
                <select value={stock} onChange={event => setStock(event.target.value)}>
                  <option value="all">Toda disponibilidad</option><option value="available">Disponibles ahora</option><option value="unavailable">No disponibles ahora</option>
                </select><ChevronDown size={15}/>
              </label>
            </div>
            {!searching && category !== 'all' && <p className="category-hours"><Clock3 size={15}/> {hours[category]}</p>}
            {category === 'day' && <p className="notice"><Soup size={17}/><span>Consulta el menú vigente por WhatsApp.</span></p>}
            {results.length ? <div className="dish-grid">{results.map(card)}</div> :
              <div className="no-results"><Search size={28}/><h3>No encontramos platillos</h3><p>Prueba otro nombre o ajusta los filtros.</p>
                <button className="secondary" onClick={() => {setQuery(''); setStock('all'); pickCategory('all')}}>Ver todo el menú</button></div>}
            {browsingAll && <button className="secondary full-catalog" onClick={() => setShowFull(true)}>Explorar todo el menú</button>}
          </section>
          <aside ref={cartPanel} tabIndex={-1} className="desktop-cart" aria-labelledby="cart-heading">
            <header><span><ShoppingBag size={20}/><h2 id="cart-heading">Mi pedido</h2></span><span className="cart-count">{quantity}</span></header>
            {cartContents()}
          </aside>
        </div>
      </div>
      <section className="info-section" id="horarios">
        <div className="wrap info-grid">
          <div id="ubicacion"><Brand/><h2>Visítanos en Tlalpan</h2><p>Cocina mexicana casera en un ambiente familiar. Paga con efectivo o transferencia. Para entregas locales, el restaurante confirma la cobertura y el costo por WhatsApp.</p>
            <a className="secondary info-link" href={mapUrl} target="_blank" rel="noreferrer"><MapPin size={17}/> Cómo llegar</a>
          </div>
          <div><h2>Horarios del menú</h2><dl>{categories.filter(entry => entry.id !== 'all').map(entry =>
            <div key={entry.id}><dt>{entry.name}</dt><dd>{hours[entry.id]}</dd></div>)}</dl></div>
        </div>
      </section>
    </main>
    <footer className="wrap footer">
      <span>Cocina La Abundancia · Fotos ilustrativas</span>
      <div><a href={original} target="_blank" rel="noreferrer">Sitio original</a>
        <a href={whatsApp} target="_blank" rel="noreferrer"><MessageCircle size={15}/> WhatsApp 55 7334 2834</a></div>
    </footer>
    <div className="mobile-cart"><button className="primary" onClick={openCart}>
      <span><ShoppingBag size={18}/> <b>{quantity}</b> Mi pedido</span><strong>{money(subtotal)}</strong>
    </button></div>
    <div className="toast" role="status" aria-live="polite">{toast && <span><Check size={16}/>{toast}</span>}</div>

    {configuration ? <Configure key={configuration.line?.id ?? configuration.item.id} item={configuration.item} edit={configuration.line}
      close={() => setConfiguration(null)} save={saveLine} inHours={status[configuration.item.category]}/> :
      view === 'cart' ? <Sheet title="Mi pedido" close={() => setView(null)}>{cartContents(true)}</Sheet> :
      view === 'checkout' ? <Sheet key="checkout" title="Completa tu pedido" close={() => setView(null)}>
        <form onSubmit={buildPreview}>
          <p className="sheet-description">Elige cómo quieres recibir tu pedido.</p>
          <fieldset className="mode-choices"><legend className="sr-only">Modalidad del pedido</legend>
            {(Object.entries(modes) as [Mode, typeof modes[Mode]][]).map(([key, value]) => {
              const Icon = value.icon
              return <label key={key}><input type="radio" name="mode" checked={mode === key} onChange={() => setMode(key)}/><span><Icon size={20}/>{value.label}</span></label>
            })}
          </fieldset>
          {outside && <p className="notice"><Clock3 size={17}/><span>Hay platillos fuera de horario. Su disponibilidad se confirma por WhatsApp.</span></p>}
          <label className="field">Nombre <input autoComplete="given-name" name="name" required pattern=".*\S.*" maxLength={70} value={name} onChange={event => setName(event.target.value)} placeholder="¿A nombre de quién?"/></label>
          {mode === 'pickup' && <label className="field">Hora estimada para recoger <span className="optional">Opcional</span><input type="time" value={pickupTime} onChange={event => setPickupTime(event.target.value)}/></label>}
          {mode === 'delivery' && <>
            <label className="field">Dirección <input autoComplete="street-address" name="address" required pattern=".*\S.*" maxLength={180} value={address} onChange={event => setAddress(event.target.value)} placeholder="Calle, número y colonia"/></label>
            <label className="field">Entre calles <span className="optional">Opcional</span><input maxLength={160} value={betweenStreets} onChange={event => setBetweenStreets(event.target.value)}/></label>
            <label className="field">Referencias <span className="optional">Opcional</span>
              <input name="reference" maxLength={160} value={reference} onChange={event => setReference(event.target.value)} placeholder="Ej. Portón negro, junto a la tienda"/></label>
            <div className="location-actions"><button type="button" className="secondary" onClick={locate} disabled={geoStatus === 'Buscando tu ubicación…'}><LocateFixed size={17}/> Usar mi ubicación</button>
              {coordinates && <button type="button" className="text-button" onClick={() => {setCoordinates(''); setGeoStatus('')}}>Quitar ubicación</button>}</div>
            <p className="location-status" role="status">{geoStatus}</p>
            <DeliveryMap coordinates={coordinates} onSelect={(lat, lng) => {setCoordinates(lat.toFixed(5) + ', ' + lng.toFixed(5)); setGeoStatus('Ubicación seleccionada en el mapa.')}}/>
            <p>El envío se estima a $10 por kilómetro en línea recta, redondeado hacia arriba. Se confirma por WhatsApp.</p>
          </>}
          <section className="checkout-summary" aria-label="Resumen del pedido">
            <h3>Resumen · {checkoutMode}</h3>
            {cart.map(line => <div className="summary-row" key={line.id}><span>{line.qty} × {dishById.get(line.dishId)?.name}</span><strong>{money(linePrice(line))}</strong></div>)}
            <div className="summary-row"><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
            <div className="summary-row"><span>Empaque</span><strong>{money(packaging)}</strong></div>
            <div className="summary-row"><span>Envío</span><strong>{shippingPending ? 'Por confirmar' : mode === 'delivery' ? money(shipping) : 'No aplica'}</strong></div>
            <div className="total-row"><span>Total estimado{shippingPending ? ' + envío por confirmar' : ''}</span><strong>{money(total)} MXN</strong></div>
            {(mode === 'delivery' || (mode === 'pickup' && cart.some(line => dishById.get(line.dishId)?.category === 'carta'))) &&
              <p>El restaurante confirma cargos de envío y recipiente, cuando correspondan, por WhatsApp.</p>}
          </section>
          <div className="sheet-actions flow-actions"><button type="button" className="secondary" onClick={() => {
            if (window.matchMedia('(min-width: 980px)').matches) {setView(null); window.requestAnimationFrame(openCart)}
            else setView('cart')
          }}>Editar pedido</button>
            <button type="submit" className="primary"><MessageCircle size={18}/> Previsualizar WhatsApp</button></div>
        </form>
      </Sheet> : view === 'preview' ? <Sheet key="preview" title="Vista previa de WhatsApp" close={() => setView(null)}>
        <p className="sheet-description">Revisa tu mensaje antes de abrir WhatsApp.</p>
        <label className="sr-only" htmlFor="draft">Mensaje del pedido</label>
        <textarea id="draft" ref={previewField} className="message-preview" value={preview} rows={Math.min(18, Math.max(8, preview.split('\n').length + 1))} readOnly/>
        <div className="sheet-actions flow-actions"><button className="secondary" onClick={() => setView('checkout')}>Volver al pedido</button>
          <button className="secondary" onClick={copyPreview}><Copy size={17}/> Copiar mensaje</button><button className="primary" onClick={sendOrder}><MessageCircle size={17}/> Abrir WhatsApp</button></div>
        <p className="copy-feedback" role="status">{toast}</p>
      </Sheet> : null}
  </>
}

createRoot(document.getElementById('root')!).render(<App/>)
