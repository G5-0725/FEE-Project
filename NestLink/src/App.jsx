import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle, ArrowRight, Bell, Building2, CalendarDays, Check, ChevronRight,
  CircleAlert, Clock3, CreditCard, DoorOpen, Droplets, HeartHandshake, Home,
  Landmark, LogOut, MapPin, Menu, Moon, PackageOpen, PawPrint, Phone, Plus,
  Search, ShieldCheck, ShoppingBag, Sun, Trophy, Truck, Users, Wrench, X, Zap,
} from 'lucide-react';
import { api } from './api.js';

const heroImage = 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1600&q=85';
const heroSlides = [
  { image: heroImage, eyebrow: 'YOUR COMMUNITY, CONNECTED', title: 'Everything closer to home.', text: 'Notices, amenities and daily life in one thoughtful place.' },
  { image: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=85', eyebrow: 'SOCIETY SPACES', title: 'A better everyday starts at home.', text: 'Everything you need to stay organised, right where you live.' },
  { image: 'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1600&q=85', eyebrow: 'YOUR NEIGHBOURHOOD', title: 'A community that runs smoothly.', text: 'Keep up with amenities, maintenance, payments and plans.' },
];
const slots = ['08:00 AM - 09:00 AM', '10:00 AM - 11:00 AM', '04:00 PM - 05:00 PM', '06:00 PM - 07:00 PM'];

const navigation = [
  { id: 'dashboard', label: 'Dashboard', icon: Home },
  { id: 'maintenance', label: 'Maintenance', icon: Wrench },
  { id: 'status', label: 'Building status', icon: Building2 },
  { id: 'charging', label: 'EV charging', icon: Zap },
  { id: 'bills', label: 'Bills & utilities', icon: CreditCard },
  { id: 'amenities', label: 'Amenities', icon: Landmark },
  { id: 'events', label: 'Events', icon: CalendarDays },
  { id: 'notices', label: 'Notice board', icon: Bell },
  { id: 'services', label: 'Local services', icon: ShieldCheck },
  { id: 'nearby', label: 'Nearby places', icon: MapPin },
  { id: 'visitors', label: 'Visitors & deliveries', icon: Truck },
  { id: 'lostfound', label: 'Lost & found', icon: Search },
  { id: 'marketplace', label: 'Marketplace', icon: ShoppingBag },
  { id: 'help', label: 'Community help', icon: HeartHandshake },
  { id: 'pets', label: 'Pet community', icon: PawPrint },
  { id: 'safety', label: 'Safety reports', icon: AlertTriangle },
];
const dailyPages = ['dashboard', 'maintenance', 'status', 'charging', 'bills', 'amenities', 'events', 'notices'];

function formatDate(date) {
  if (!date) return '';
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${date.slice(0, 10)}T12:00:00`));
}

function shortDate(date) {
  return new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short' }).format(new Date(`${date.slice(0, 10)}T12:00:00`));
}

function toneFor(status) {
  return ({ Normal: 'success', Available: 'success', Paid: 'success', Completed: 'success', Resolved: 'success', Open: 'warning', Due: 'warning', Scheduled: 'warning', Urgent: 'danger', Outage: 'danger', Offline: 'danger', Charging: 'info', 'In Progress': 'info', Assigned: 'info', Acknowledged: 'info', Found: 'success', Lost: 'danger' }[status] || 'neutral');
}

function Button({ children, kind = 'primary', className = '', ...props }) {
  return <button className={`button button-${kind} ${className}`} {...props}>{children}</button>;
}

function Status({ children, tone }) {
  return <span className={`status ${tone || toneFor(children)}`}>{children}</span>;
}

function Field({ label, children }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}

function PageHeading({ title, description, action }) {
  return <div className="page-heading"><div><h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>;
}

function Modal({ title, children, onClose }) {
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><div className="modal" role="dialog" aria-modal="true"><div className="modal-head"><h2>{title}</h2><button className="icon-button" onClick={onClose} aria-label="Close"><X size={18} /></button></div>{children}</div></div>;
}

function useData(path, token, onError) {
  const [data, setData] = useState(null);
  const load = useCallback(async () => {
    try { setData(await api(path, {}, token)); } catch (error) { onError(error.message, 'error'); }
  }, [path, token, onError]);
  useEffect(() => { load(); }, [load]);
  return [data, load];
}

function Brand({ light = false }) {
  return <div className={`brand ${light ? 'brand-light' : ''}`}><span>N</span><b>NestLink</b></div>;
}

function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ fullName: '', email: '', password: '', phone: '', unitNumber: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  function switchMode(nextMode) { setMode(nextMode); setForm({ fullName: '', email: '', password: '', phone: '', unitNumber: '' }); setError(''); }

  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const body = mode === 'login' ? { email: form.email, password: form.password } : form;
      onAuthenticated(await api(mode === 'login' ? '/auth/login' : '/auth/register', { method: 'POST', body: JSON.stringify(body) }));
    } catch (requestError) { setError(requestError.message); } finally { setBusy(false); }
  }

  return <main className="auth-screen">
    <section className="auth-visual" style={{ backgroundImage: `linear-gradient(115deg, rgba(8, 48, 52, .9), rgba(11, 95, 91, .62)), url(${heroImage})` }}>
      <Brand light /><div className="auth-copy"><span className="kicker">NESTLINK</span><h1>Life in your society, beautifully in sync.</h1><p>Notices, payments, amenities and everything around your home.</p></div>
    </section>
    <section className="auth-side"><div className="auth-card"><div className="auth-mobile-brand"><Brand /></div><span className="kicker">WELCOME</span><h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2><p className="muted">{mode === 'login' ? 'Sign in to continue to NestLink.' : 'Join your community in a few seconds.'}</p>
      <div className="auth-tabs"><button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => switchMode('login')}>Sign in</button><button type="button" className={mode === 'register' ? 'active' : ''} onClick={() => switchMode('register')}>Create account</button></div>
      <form className="form-stack" onSubmit={submit}>
        {mode === 'register' && <><Field label="Full name"><input value={form.fullName} onChange={(event) => update('fullName', event.target.value)} required /></Field><div className="form-grid"><Field label="Flat number"><input value={form.unitNumber} onChange={(event) => update('unitNumber', event.target.value)} required /></Field><Field label="Phone"><input value={form.phone} onChange={(event) => update('phone', event.target.value)} /></Field></div></>}
        <Field label="Email"><input type="email" value={form.email} onChange={(event) => update('email', event.target.value)} required /></Field><Field label="Password"><input type="password" value={form.password} onChange={(event) => update('password', event.target.value)} required /></Field>
        {error && <p className="form-error"><CircleAlert size={15} /> {error}</p>}<Button type="submit" className="wide" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'} <ArrowRight size={17} /></Button>
      </form>
    </div></section>
  </main>;
}

function Sidebar({ user, page, setPage, theme, toggleTheme, onLogout, mobileOpen, closeMobile }) {
  return <>
    {mobileOpen && <button className="scrim" onClick={closeMobile} aria-label="Close navigation" />}
    <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}><Brand light /><div className="profile"><span>{user.full_name.split(' ').map((word) => word[0]).slice(0, 2).join('')}</span><div><b>{user.full_name}</b><small>Flat {user.unit_number}</small></div></div>
      <nav>{['Daily living', 'Community'].map((group) => <div className="nav-group" key={group}><p>{group}</p>{navigation.filter((item) => group === 'Daily living' ? dailyPages.includes(item.id) : !dailyPages.includes(item.id)).map(({ id, label, icon: Icon }) => <button key={id} className={page === id ? 'active' : ''} onClick={() => { setPage(id); closeMobile(); }}><Icon size={18} /><span>{label}</span></button>)}</div>)}</nav>
      <div className="sidebar-bottom"><button className="theme-button" onClick={toggleTheme}>{theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}<span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span></button><button className="signout" onClick={onLogout}><LogOut size={17} />Sign out</button></div>
    </aside>
  </>;
}

function Topbar({ page, user, onMenu, theme, toggleTheme, onLogout }) {
  const current = navigation.find((item) => item.id === page) || navigation[0];
  const Icon = current.icon;
  return <header className="topbar"><button className="menu-button" onClick={onMenu} aria-label="Open navigation"><Menu size={20} /></button><div className="top-title"><Icon size={19} /><b>{current.label}</b></div><div className="top-actions"><span className="user-pill">{user.full_name.split(' ')[0]} · {user.unit_number}</span><button className="icon-button" onClick={toggleTheme} aria-label="Toggle theme">{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}</button><button className="icon-button desktop-only" onClick={onLogout} aria-label="Sign out"><LogOut size={18} /></button></div></header>;
}

function PanelHead({ title, action, onAction }) { return <div className="panel-head"><h2>{title}</h2>{action && <button onClick={onAction}>{action} <ArrowRight size={14} /></button>}</div>; }
function Loading() { return <div className="loading"><span></span> Loading…</div>; }
function Metric({ icon: Icon, value, label }) { return <div className="metric"><span><Icon size={20} /></span><div><b>{value}</b><small>{label}</small></div></div>; }

function Poll({ poll, vote }) {
  if (!poll) return null;
  const total = poll.options.reduce((sum, option) => sum + Number(option.vote_count), 0);
  return <section className="panel poll"><PanelHead title="Community poll" /><h3>{poll.question}</h3>{poll.options.map((option) => { const percent = total ? Math.round((Number(option.vote_count) / total) * 100) : 0; const selected = Number(poll.chosen_option_id) === Number(option.id); return <button key={option.id} className={selected ? 'chosen' : ''} onClick={() => vote(option.id)}><i style={{ width: `${percent}%` }}></i><span>{option.option_text}</span><b>{percent}%</b></button>; })}<p>{total} votes</p></section>;
}

function Dashboard({ data, poll, go, rsvp, readNotice, vote }) {
  const [slide, setSlide] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setSlide((current) => (current + 1) % heroSlides.length), 5500);
    return () => window.clearInterval(timer);
  }, []);
  if (!data) return <Loading />;
  const stats = [['Open repairs', data.summary.openRequests, Wrench, 'maintenance'], ['Upcoming events', data.summary.upcomingEvents, CalendarDays, 'events'], ['Marketplace items', data.summary.marketplaceItems, ShoppingBag, 'marketplace'], ['Help requests', data.summary.openHelp, HeartHandshake, 'help']];
  const activeSlide = heroSlides[slide];
  return <><section className="hero hero-slider" style={{ backgroundImage: `linear-gradient(90deg, rgba(6, 48, 53, .93), rgba(8, 73, 75, .64), rgba(8, 73, 75, .10)), url(${activeSlide.image})` }}><div className="hero-content"><span className="kicker">{activeSlide.eyebrow}</span><h1>{slide === 0 ? `Good morning, ${data.user.full_name.split(' ')[0]}.` : activeSlide.title}</h1><p>{slide === 0 ? `Everything around Flat ${data.user.unit_number}, in one place.` : activeSlide.text}</p><Button kind="light" onClick={() => go(slide === 0 ? 'maintenance' : 'events')}>{slide === 0 ? 'Raise a request' : 'See what’s on'} <ArrowRight size={17} /></Button></div><div className="hero-dots" aria-label="Community highlights">{heroSlides.map((item, index) => <button key={item.eyebrow} aria-label={`Show slide ${index + 1}`} className={index === slide ? 'active' : ''} onClick={() => setSlide(index)} />)}</div></section>
    <section className="stats">{stats.map(([label, value, Icon, target]) => <button key={label} className="stat" onClick={() => go(target)}><span><Icon size={20} /></span><b>{value}</b><small>{label}</small><ChevronRight size={16} /></button>)}</section>
    <div className="dashboard-grid"><section className="panel"><PanelHead title="Notices" action="View all" onAction={() => go('notices')} /><div className="notice-list">{data.notices.map((notice) => <article className={`notice-item ${notice.is_read ? '' : 'new'}`} key={notice.id}><i></i><div><div><Status tone="soft">{notice.category}</Status><small>{notice.created_at.slice(0, 10)}</small></div><h3>{notice.title}</h3><p>{notice.body}</p>{!notice.is_read && <button onClick={() => readNotice(notice.id)}>Mark as read</button>}</div></article>)}</div></section>
      <div className="right-stack"><Poll poll={poll} vote={vote} /><section className="panel"><PanelHead title="Upcoming events" action="All events" onAction={() => go('events')} />{data.events.map((event) => <div className="mini-event" key={event.id}><div className="date-tile"><b>{shortDate(event.event_date).split(' ')[0]}</b><span>{shortDate(event.event_date).split(' ')[1]}</span></div><div><h3>{event.title}</h3><p>{event.start_time} · {event.venue}</p><small>{event.rsvp_count} going</small></div><Button kind={event.attending ? 'soft' : 'outline'} onClick={() => rsvp(event.id)}>{event.attending ? 'Going' : 'RSVP'}</Button></div>)}</section></div>
    </div>
  </>;
}

function NoticesPage({ token, flash }) {
  const [notices, load] = useData('/notices', token, flash); const [query, setQuery] = useState('');
  async function read(id) { await api(`/notices/${id}/read`, { method: 'POST' }, token); load(); }
  const visible = (notices || []).filter((notice) => `${notice.title} ${notice.body}`.toLowerCase().includes(query.toLowerCase()));
  return <><PageHeading title="Notice board" description="Updates from the society office." /><div className="searchbar"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search notices" /></div><section className="feed">{visible.map((notice) => <article className="panel notice-full" key={notice.id}><div><Status tone="soft">{notice.category}</Status><small>{notice.created_at.slice(0, 10)}</small></div><h2>{notice.title}</h2><p>{notice.body}</p><footer><span>{notice.author || 'Society office'}</span>{notice.is_read ? <Status>Read</Status> : <Button kind="soft" onClick={() => read(notice.id)}>Mark as read</Button>}</footer></article>)}</section></>;
}

function MaintenancePage({ token, flash }) {
  const [requests, load] = useData('/maintenance', token, flash); const [show, setShow] = useState(false);
  const [form, setForm] = useState({ category: 'Plumbing', title: '', description: '', location: '', priority: 'Normal' });
  async function submit(event) { event.preventDefault(); try { await api('/maintenance', { method: 'POST', body: JSON.stringify(form) }, token); setShow(false); setForm({ category: 'Plumbing', title: '', description: '', location: '', priority: 'Normal' }); load(); flash('Request submitted'); } catch (error) { flash(error.message, 'error'); } }
  return <><PageHeading title="Maintenance" description="Raise and track repair requests." action={<Button onClick={() => setShow(!show)}>{show ? <X size={16} /> : <Plus size={16} />}{show ? 'Close' : 'Raise request'}</Button>} />{show && <form className="panel form-panel" onSubmit={submit}><div className="form-grid"><Field label="Category"><select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{['Plumbing', 'Lift', 'Lighting', 'Cleaning', 'Security'].map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Priority"><select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}>{['Low', 'Normal', 'High'].map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Issue"><input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Lift not working" required /></Field><Field label="Location"><input value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} placeholder="Block B, third floor" required /></Field><Field label="Details"><textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} required /></Field></div><Button type="submit">Submit request</Button></form>}<section className="card-list">{(requests || []).map((request) => <article className="panel request" key={request.id}><span className="card-icon"><Wrench size={20} /></span><div className="request-copy"><div><small>{request.category} · {request.unit_number}</small><Status>{request.status}</Status></div><h2>{request.title}</h2><p>{request.description}</p><footer><MapPin size={14} /> {request.location}{request.assigned_to && <span>· Assigned to {request.assigned_to}</span>}</footer></div></article>)}</section></>;
}

function BuildingStatusPage({ token, flash }) {
  const [items] = useData('/building-status', token, flash); const [block, setBlock] = useState('All'); const active = (items || []).filter((item) => item.status !== 'Normal'); const shown = (items || []).filter((item) => block === 'All' || item.block_name === block);
  return <><PageHeading title="Building status" description="Live updates for lifts, water and power." /><div className="summary-line"><AlertTriangle size={18} /><span>{active.length ? `${active.length} active update${active.length > 1 ? 's' : ''}` : 'All systems are normal'}</span></div><div className="chips">{['All', 'A', 'B', 'C'].map((item) => <button key={item} className={block === item ? 'active' : ''} onClick={() => setBlock(item)}>{item === 'All' ? 'All blocks' : `Block ${item}`}</button>)}</div><div className="status-grid">{shown.map((item) => <article className="panel status-card" key={item.id}><div><span className="status-icon">{item.service_name === 'Water' ? <Droplets size={18} /> : item.service_name === 'Power' ? <Zap size={18} /> : <Building2 size={18} />}</span><Status>{item.status}</Status></div><small>Block {item.block_name} · {item.service_name}</small><h2>{item.status === 'Normal' ? `${item.service_name} operating normally` : item.status === 'Outage' ? `${item.service_name} update` : `${item.service_name} scheduled`}</h2><p>{item.details}</p></article>)}</div></>;
}

function ServicesPage({ token, flash }) {
  const [services, load] = useData('/services', token, flash); const [show, setShow] = useState(false); const [form, setForm] = useState({ name: '', category: 'Plumber', phone: '' });
  async function submit(event) { event.preventDefault(); try { await api('/services', { method: 'POST', body: JSON.stringify(form) }, token); setShow(false); setForm({ name: '', category: 'Plumber', phone: '' }); load(); flash('Service added'); } catch (error) { flash(error.message, 'error'); } }
  return <><PageHeading title="Local services" description="Useful recommendations from residents." action={<Button onClick={() => setShow(!show)}><Plus size={16} />Add service</Button>} />{show && <form className="panel quick-form" onSubmit={submit}><Field label="Name"><input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></Field><Field label="Category"><select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{['Plumber', 'Electrician', 'Maid', 'Tutor', 'Cook', 'Carpenter', 'Pet Sitter'].map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Phone"><input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} required /></Field><Button type="submit">Save</Button></form>}<div className="service-grid">{(services || []).map((service) => <article className="panel service" key={service.id}><span>{service.name.split(' ').map((word) => word[0]).slice(0, 2).join('')}</span><div><div><Status tone="soft">{service.category}</Status>{Number(service.is_verified) === 1 && <small className="verified"><ShieldCheck size={14} /> Verified</small>}</div><h2>{service.name}</h2><p><b className="star">★</b> {service.rating || 'New'} <small>{service.review_count ? `(${service.review_count} reviews)` : ''}</small></p><a href={`tel:${service.phone}`}><Phone size={14} /> {service.phone}</a></div></article>)}</div></>;
}

function NearbyPage({ token, flash }) {
  const [places, load] = useData('/places', token, flash); const [show, setShow] = useState(false); const [form, setForm] = useState({ name: '', category: 'Grocery', distance: '', address: '' });
  async function submit(event) { event.preventDefault(); try { await api('/places', { method: 'POST', body: JSON.stringify(form) }, token); setShow(false); setForm({ name: '', category: 'Grocery', distance: '', address: '' }); load(); flash('Place added'); } catch (error) { flash(error.message, 'error'); } }
  return <><PageHeading title="Nearby places" description="Handy spots around the community." action={<Button onClick={() => setShow(!show)}><Plus size={16} />Add place</Button>} />{show && <form className="panel form-panel" onSubmit={submit}><div className="form-grid"><Field label="Place name"><input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></Field><Field label="Category"><select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{['Grocery', 'Hospital', 'Park', 'Cafe', 'Pharmacy'].map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Distance"><input value={form.distance} onChange={(event) => setForm({ ...form, distance: event.target.value })} placeholder="0.8 km" required /></Field><Field label="Address"><input value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} required /></Field></div><Button type="submit">Save place</Button></form>}<div className="place-grid">{(places || []).map((place) => <article className="panel place" key={place.id}><span><MapPin size={20} /></span><div><Status tone="soft">{place.category}</Status><h2>{place.name}</h2><p>{place.address}</p><footer><b>{place.distance}</b>{Number(place.is_open) === 1 && <Status tone="success">Open</Status>}</footer></div></article>)}</div></>;
}

function ChargingPage({ token, flash }) {
  const [data, load] = useData('/charging', token, flash); const [station, setStation] = useState(null); const [units, setUnits] = useState(5); const [method, setMethod] = useState('UPI');
  async function queue(id) { try { await api(`/charging/${id}/queue`, { method: 'POST' }, token); load(); flash('You have joined the queue'); } catch (error) { flash(error.message, 'error'); } }
  async function reserve(event) { event.preventDefault(); try { const result = await api(`/charging/${station.id}/reserve`, { method: 'POST', body: JSON.stringify({ units, paymentMethod: method }) }, token); setStation(null); load(); flash(`Bay ${result.bayCode} reserved · ₹${result.amount}`); } catch (error) { flash(error.message, 'error'); } }
  if (!data) return <Loading />;
  const available = data.stations.filter((item) => item.status === 'Available').length; const waiting = data.stations.reduce((sum, item) => sum + Number(item.queue_count), 0);
  return <><PageHeading title="EV charging" description="Find a bay, join the queue or reserve a session." /><div className="metric-grid"><Metric icon={Zap} value={available} label="Bays available" /><Metric icon={Clock3} value={waiting} label="Residents in queue" /><Metric icon={CreditCard} value="₹18" label="Starting rate / kWh" /></div><div className="charging-grid">{data.stations.map((item) => <article className="panel charger" key={item.id}><div className="charger-top"><span><Zap size={20} /></span><Status>{item.status}</Status></div><h2>Bay {item.bay_code}</h2><p>{item.location}</p><div className="split"><span>{item.connector}</span><b>{item.output_kw} kW</b></div>{item.status === 'Charging' && <p className="session"><Clock3 size={14} /> Current session ends in {item.ends_in}</p>}<div className="queue"><div><b>Waiting queue</b><span>{item.queue_count} resident{Number(item.queue_count) === 1 ? '' : 's'}</span></div>{data.queue.filter((entry) => Number(entry.station_id) === Number(item.id)).length ? data.queue.filter((entry) => Number(entry.station_id) === Number(item.id)).map((entry, index) => <p key={entry.full_name}><i>{index + 1}</i>{entry.full_name} · {entry.unit_number}</p>) : <p className="empty">Queue is empty</p>}</div>{item.status === 'Available' ? <Button onClick={() => setStation(item)}>Reserve & pay <CreditCard size={15} /></Button> : <Button kind="outline" disabled={Boolean(item.in_my_queue)} onClick={() => queue(item.id)}>{item.in_my_queue ? 'In your queue' : 'Join queue'}</Button>}</article>)}</div>{data.payments.length > 0 && <section className="panel history"><PanelHead title="Recent charging sessions" />{data.payments.map((payment) => <div key={payment.id}><Zap size={16} /><span>Bay {payment.bay_code} · {payment.units} kWh</span><b>₹{payment.amount}</b></div>)}</section>}{station && <Modal title={`Reserve Bay ${station.bay_code}`} onClose={() => setStation(null)}><form className="form-stack" onSubmit={reserve}><p className="muted">{station.location} · ₹{station.rate_per_kwh} / kWh</p><Field label="Charging amount"><select value={units} onChange={(event) => setUnits(Number(event.target.value))}>{[5, 10, 15].map((value) => <option key={value} value={value}>{value} kWh · ₹{value * station.rate_per_kwh}</option>)}</select></Field><Field label="Payment method"><select value={method} onChange={(event) => setMethod(event.target.value)}><option>UPI</option><option>Card</option><option>Net Banking</option></select></Field><Button type="submit">Pay ₹{units * station.rate_per_kwh} & reserve</Button></form></Modal>}</>;
}

function BillsPage({ token, flash }) {
  const [data, load] = useData('/bills', token, flash); const [selected, setSelected] = useState(null); const [method, setMethod] = useState('UPI');
  async function pay(event) { event.preventDefault(); try { await api(`/bills/${selected.id}/pay`, { method: 'POST', body: JSON.stringify({ paymentMethod: method }) }, token); setSelected(null); load(); flash('Payment recorded'); } catch (error) { flash(error.message, 'error'); } }
  if (!data) return <Loading />;
  const due = data.bills.filter((bill) => bill.status === 'Due').reduce((sum, bill) => sum + Number(bill.amount), 0);
  return <><PageHeading title="Bills & utilities" description="Keep monthly expenses in one clean view." /><div className="metric-grid"><Metric icon={CreditCard} value={`₹${due.toLocaleString('en-IN')}`} label="Total due" /><Metric icon={CalendarDays} value={data.bills.filter((bill) => bill.status === 'Due').length} label="Bills due" /><Metric icon={Check} value={data.bills.filter((bill) => bill.status === 'Paid').length} label="Paid this month" /></div><div className="bill-grid">{data.bills.map((bill) => <article className="panel bill" key={bill.id}><div><span>{bill.category === 'Water' ? <Droplets size={19} /> : bill.category === 'Electricity' ? <Zap size={19} /> : <CreditCard size={19} />}</span><Status>{bill.status}</Status></div><small>{bill.category}</small><h2>{bill.title}</h2><p>{bill.usage_detail}</p><footer><div><small>{bill.status === 'Paid' ? 'Paid' : `Due ${formatDate(bill.due_date)}`}</small><b>₹{Number(bill.amount).toLocaleString('en-IN')}</b></div>{bill.status === 'Due' && <Button onClick={() => setSelected(bill)}>Pay now</Button>}</footer></article>)}</div>{data.payments.length > 0 && <section className="panel history"><PanelHead title="Payment history" />{data.payments.map((payment) => <div key={payment.id}><Check size={16} /><span>{payment.title} · {payment.payment_method}</span><b>₹{payment.amount}</b></div>)}</section>}{selected && <Modal title={`Pay ${selected.title}`} onClose={() => setSelected(null)}><form className="form-stack" onSubmit={pay}><div className="payment-total"><span>Total to pay</span><b>₹{selected.amount}</b></div><Field label="Payment method"><select value={method} onChange={(event) => setMethod(event.target.value)}><option>UPI</option><option>Card</option><option>Net Banking</option></select></Field><Button type="submit">Pay ₹{selected.amount}</Button></form></Modal>}</>;
}

function VisitorsPage({ token, flash }) {
  const [passes, loadPasses] = useData('/visitors', token, flash); const [deliveries] = useData('/deliveries', token, flash); const [form, setForm] = useState({ visitorName: '', visitorPhone: '', visitDate: '2026-12-16', purpose: '' });
  async function submit(event) { event.preventDefault(); try { await api('/visitors', { method: 'POST', body: JSON.stringify(form) }, token); setForm({ visitorName: '', visitorPhone: '', visitDate: '2026-12-16', purpose: '' }); loadPasses(); flash('Visitor pass created'); } catch (error) { flash(error.message, 'error'); } }
  return <><PageHeading title="Visitors & deliveries" description="Create a visitor pass and track deliveries." /><div className="two-column"><form className="panel visitor-form" onSubmit={submit}><h2>Create visitor pass</h2><Field label="Visitor name"><input value={form.visitorName} onChange={(event) => setForm({ ...form, visitorName: event.target.value })} required /></Field><Field label="Phone"><input value={form.visitorPhone} onChange={(event) => setForm({ ...form, visitorPhone: event.target.value })} /></Field><Field label="Visit date"><input type="date" value={form.visitDate} onChange={(event) => setForm({ ...form, visitDate: event.target.value })} required /></Field><Field label="Purpose"><input value={form.purpose} onChange={(event) => setForm({ ...form, purpose: event.target.value })} required /></Field><Button type="submit">Create pass <DoorOpen size={16} /></Button></form><section className="stack-section"><PanelHead title="Active visitor passes" />{(passes || []).map((pass) => <article className="panel pass" key={pass.id}><b>{pass.pass_code}</b><div><h3>{pass.visitor_name}</h3><p>{formatDate(pass.visit_date)} · {pass.purpose}</p></div><Status>{pass.status}</Status></article>)}</section></div><section className="panel delivery-list"><PanelHead title="Deliveries" />{(deliveries || []).map((delivery) => <div key={delivery.id}><span><Truck size={18} /></span><div><h3>{delivery.courier_name}</h3><p>{delivery.description} · {delivery.received_at}</p></div><Status>{delivery.status}</Status></div>)}</section></>;
}

function LostFoundPage({ token, flash }) {
  const [items, load] = useData('/lost-found', token, flash); const [show, setShow] = useState(false); const [form, setForm] = useState({ itemType: 'Lost', category: 'Keys', description: '', location: '' });
  async function submit(event) { event.preventDefault(); try { await api('/lost-found', { method: 'POST', body: JSON.stringify(form) }, token); setShow(false); setForm({ itemType: 'Lost', category: 'Keys', description: '', location: '' }); load(); flash('Report posted'); } catch (error) { flash(error.message, 'error'); } }
  return <><PageHeading title="Lost & found" description="Help a neighbour reunite with a missing item." action={<Button onClick={() => setShow(!show)}><Plus size={16} />Report item</Button>} />{show && <form className="panel form-panel" onSubmit={submit}><div className="form-grid"><Field label="Type"><select value={form.itemType} onChange={(event) => setForm({ ...form, itemType: event.target.value })}><option>Lost</option><option>Found</option></select></Field><Field label="Category"><input value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} required /></Field><Field label="Description"><input value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} required /></Field><Field label="Location"><input value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} required /></Field></div><Button type="submit">Post report</Button></form>}<div className="board-grid">{(items || []).map((item) => <article className="panel board-card" key={item.id}><Status>{item.item_type}</Status><h2>{item.category}</h2><p>{item.description}</p><footer><MapPin size={14} /> {item.location}<span>· {item.unit_number}</span></footer></article>)}</div></>;
}

function MarketplacePage({ token, flash, user }) {
  const [items, load] = useData('/marketplace', token, flash); const [show, setShow] = useState(false); const [form, setForm] = useState({ title: '', category: 'Furniture', price: '', itemCondition: 'Good', description: '' });
  async function submit(event) { event.preventDefault(); try { await api('/marketplace', { method: 'POST', body: JSON.stringify(form) }, token); setShow(false); setForm({ title: '', category: 'Furniture', price: '', itemCondition: 'Good', description: '' }); load(); flash('Listing published'); } catch (error) { flash(error.message, 'error'); } }
  async function interest(id) { try { await api(`/marketplace/${id}/interest`, { method: 'POST' }, token); load(); flash('Interest sent'); } catch (error) { flash(error.message, 'error'); } }
  return <><PageHeading title="Marketplace" description="Buy and sell within the community." action={<Button onClick={() => setShow(!show)}><Plus size={16} />Add listing</Button>} />{show && <form className="panel form-panel" onSubmit={submit}><div className="form-grid"><Field label="Item"><input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required /></Field><Field label="Price"><input type="number" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} required /></Field><Field label="Category"><select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{['Furniture', 'Books', 'Electronics', 'Home', 'Other'].map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Condition"><select value={form.itemCondition} onChange={(event) => setForm({ ...form, itemCondition: event.target.value })}>{['Like new', 'Good', 'Fair'].map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Description"><textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field></div><Button type="submit">Publish listing</Button></form>}<div className="listing-grid">{(items || []).map((item) => <article className="panel listing" key={item.id}><span><PackageOpen size={23} /></span><div><Status tone="soft">{item.category}</Status><h2>{item.title}</h2><p>{item.description || 'No additional details.'}</p><b>₹{Number(item.price).toLocaleString('en-IN')}</b><small>{item.item_condition} · {item.seller_name}, {item.seller_unit}</small><Button kind={item.interested ? 'soft' : 'outline'} disabled={Boolean(item.interested) || Number(item.seller_id) === Number(user.id)} onClick={() => interest(item.id)}>{Number(item.seller_id) === Number(user.id) ? 'Your listing' : item.interested ? 'Interested' : 'I’m interested'}</Button></div></article>)}</div></>;
}

function HelpPage({ token, flash, user }) {
  const [items, load] = useData('/help', token, flash); const [show, setShow] = useState(false); const [form, setForm] = useState({ title: '', description: '', urgency: 'Normal' });
  async function submit(event) { event.preventDefault(); try { await api('/help', { method: 'POST', body: JSON.stringify(form) }, token); setShow(false); setForm({ title: '', description: '', urgency: 'Normal' }); load(); flash('Help request posted'); } catch (error) { flash(error.message, 'error'); } }
  async function offer(id) { try { await api(`/help/${id}/offer`, { method: 'POST' }, token); load(); flash('Your offer to help has been sent'); } catch (error) { flash(error.message, 'error'); } }
  return <><PageHeading title="Community help" description="Small help goes a long way." action={<Button onClick={() => setShow(!show)}><Plus size={16} />Ask for help</Button>} />{show && <form className="panel form-panel" onSubmit={submit}><div className="form-grid"><Field label="Request"><input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required /></Field><Field label="Urgency"><select value={form.urgency} onChange={(event) => setForm({ ...form, urgency: event.target.value })}><option>Normal</option><option>Urgent</option></select></Field><Field label="Details"><textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} required /></Field></div><Button type="submit">Post request</Button></form>}<div className="board-grid">{(items || []).map((item) => <article className="panel board-card help-card" key={item.id}><div><Status>{item.urgency}</Status><span>{item.helper_count} helping</span></div><h2>{item.title}</h2><p>{item.description}</p><footer><span>{item.full_name} · {item.unit_number}</span>{Number(item.user_id) !== Number(user.id) && <Button kind={item.offered ? 'soft' : 'outline'} disabled={Boolean(item.offered)} onClick={() => offer(item.id)}>{item.offered ? 'Offering help' : 'I can help'}</Button>}</footer></article>)}</div></>;
}

function PetsPage({ token, flash }) {
  const [items, load] = useData('/pets', token, flash); const [show, setShow] = useState(false); const [form, setForm] = useState({ postType: 'Pet Walker', title: '', details: '' });
  async function submit(event) { event.preventDefault(); try { await api('/pets', { method: 'POST', body: JSON.stringify(form) }, token); setShow(false); setForm({ postType: 'Pet Walker', title: '', details: '' }); load(); flash('Pet post shared'); } catch (error) { flash(error.message, 'error'); } }
  return <><PageHeading title="Pet community" description="Care, recommendations and pet-friendly connections." action={<Button onClick={() => setShow(!show)}><Plus size={16} />Share post</Button>} />{show && <form className="panel form-panel" onSubmit={submit}><div className="form-grid"><Field label="Post type"><select value={form.postType} onChange={(event) => setForm({ ...form, postType: event.target.value })}><option>Pet Walker</option><option>Vet Recommendation</option><option>Playdate</option><option>Lost Pet</option></select></Field><Field label="Title"><input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required /></Field><Field label="Details"><textarea value={form.details} onChange={(event) => setForm({ ...form, details: event.target.value })} required /></Field></div><Button type="submit">Share post</Button></form>}<div className="board-grid">{(items || []).map((item) => <article className="panel board-card pet-card" key={item.id}><PawPrint size={23} /><Status tone="soft">{item.post_type}</Status><h2>{item.title}</h2><p>{item.details}</p><footer>{item.full_name} · {item.unit_number}</footer></article>)}</div></>;
}

function SafetyPage({ token, flash, user }) {
  const [items, load] = useData('/safety', token, flash); const [show, setShow] = useState(false); const [form, setForm] = useState({ category: 'Broken light', description: '', location: '', priority: 'Normal' });
  async function submit(event) { event.preventDefault(); try { await api('/safety', { method: 'POST', body: JSON.stringify(form) }, token); setShow(false); setForm({ category: 'Broken light', description: '', location: '', priority: 'Normal' }); load(); flash('Safety report posted'); } catch (error) { flash(error.message, 'error'); } }
  async function vote(id) { try { await api(`/safety/${id}/vote`, { method: 'POST' }, token); load(); } catch (error) { flash(error.message, 'error'); } }
  return <><PageHeading title="Safety reports" description="Report a hazard and help important issues get noticed." action={<Button onClick={() => setShow(!show)}><Plus size={16} />Report issue</Button>} />{show && <form className="panel form-panel" onSubmit={submit}><div className="form-grid"><Field label="Category"><input value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} required /></Field><Field label="Priority"><select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}><option>Normal</option><option>Urgent</option></select></Field><Field label="Location"><input value={form.location} onChange={(event) => setForm({ ...form, location: event.target.value })} required /></Field><Field label="Details"><textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} required /></Field></div><Button type="submit">Submit report</Button></form>}<div className="board-grid">{(items || []).map((item) => <article className="panel board-card safety-card" key={item.id}><div><Status>{item.priority}</Status><Status>{item.status}</Status></div><h2>{item.category}</h2><p>{item.description}</p><footer><span><MapPin size={14} /> {item.location}</span>{Number(item.user_id) !== Number(user.id) && <Button kind={item.voted ? 'soft' : 'outline'} disabled={Boolean(item.voted)} onClick={() => vote(item.id)}>{item.voted ? 'Supported' : `Support · ${item.vote_count}`}</Button>}</footer></article>)}</div></>;
}

function AmenitiesPage({ token, flash }) {
  const [facilities] = useData('/facilities', token, flash); const [bookings, loadBookings] = useData('/bookings', token, flash); const [facility, setFacility] = useState(null); const [form, setForm] = useState({ bookingDate: '2026-12-20', timeSlot: slots[0], purpose: '' });
  const icons = { Landmark, Trophy, Laptop: Building2 };
  async function reserve(event) { event.preventDefault(); try { await api('/bookings', { method: 'POST', body: JSON.stringify({ facilityId: facility.id, ...form }) }, token); setFacility(null); setForm({ ...form, purpose: '' }); loadBookings(); flash('Booking confirmed'); } catch (error) { flash(error.message, 'error'); } }
  return <><PageHeading title="Amenities" description="Reserve shared spaces with ease." /><div className="amenity-grid">{(facilities || []).map((item) => { const Icon = icons[item.icon_key] || Building2; return <article className="panel amenity" key={item.id}><span><Icon size={22} /></span><h2>{item.name}</h2><p>{item.description}</p><footer><small><MapPin size={13} /> {item.location}</small><small><Users size={13} /> {item.capacity} people</small></footer><Button kind="outline" onClick={() => setFacility(item)}>Reserve a slot</Button></article>; })}</div><section className="panel history"><PanelHead title="My bookings" />{(bookings || []).map((booking) => <div key={booking.id}><CalendarDays size={16} /><span>{booking.facility_name} · {formatDate(booking.booking_date)} · {booking.time_slot}</span><Status>{booking.status}</Status></div>)}</section>{facility && <Modal title={`Reserve ${facility.name}`} onClose={() => setFacility(null)}><form className="form-stack" onSubmit={reserve}><Field label="Date"><input type="date" value={form.bookingDate} onChange={(event) => setForm({ ...form, bookingDate: event.target.value })} required /></Field><Field label="Time slot"><select value={form.timeSlot} onChange={(event) => setForm({ ...form, timeSlot: event.target.value })}>{slots.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Purpose"><input value={form.purpose} onChange={(event) => setForm({ ...form, purpose: event.target.value })} required /></Field><Button type="submit">Confirm booking</Button></form></Modal>}</>;
}

function EventsPage({ token, flash }) {
  const [events, load] = useData('/events', token, flash);
  async function rsvp(id) { try { const result = await api(`/events/${id}/rsvp`, { method: 'POST' }, token); load(); flash(result.attending ? 'You are going' : 'RSVP removed'); } catch (error) { flash(error.message, 'error'); } }
  return <><PageHeading title="Events" description="What’s happening around the community." /><div className="event-grid">{(events || []).map((event, index) => <article className={`event-card theme-${index % 3}`} key={event.id}><div className="event-date"><span>{shortDate(event.event_date).split(' ')[1]}</span><b>{shortDate(event.event_date).split(' ')[0]}</b></div><div><div><Status tone="light">{event.rsvp_count} going</Status><small>{event.capacity} max</small></div><h2>{event.title}</h2><p>{event.description}</p><footer><span><Clock3 size={14} /> {event.start_time}</span><span><MapPin size={14} /> {event.venue}</span></footer><Button kind={event.attending ? 'light' : 'dark'} onClick={() => rsvp(event.id)}>{event.attending ? 'Going' : 'RSVP now'}</Button></div></article>)}</div></>;
}

function AppShell({ auth, logout }) {
  const location = useLocation(); const navigate = useNavigate(); const page = location.pathname.split('/')[1] || 'dashboard';
  const setPage = (nextPage) => navigate(`/${nextPage}`); const [theme, setTheme] = useState(() => localStorage.getItem('nestlink-theme') || 'light'); const [dashboard, setDashboard] = useState(null); const [poll, setPoll] = useState(null); const [toast, setToast] = useState(null); const [mobileOpen, setMobileOpen] = useState(false);
  const flash = useCallback((message, tone = 'success') => { setToast({ message, tone }); window.setTimeout(() => setToast(null), 3000); }, []);
  const loadDashboard = useCallback(async () => { try { const [summary, pollData] = await Promise.all([api('/dashboard', {}, auth.token), api('/poll', {}, auth.token)]); setDashboard({ ...summary, user: auth.user }); setPoll(pollData); } catch (error) { flash(error.message, 'error'); } }, [auth.token, auth.user, flash]);
  useEffect(() => { loadDashboard(); }, [loadDashboard]); useEffect(() => { localStorage.setItem('nestlink-theme', theme); }, [theme]);
  const toggleTheme = () => setTheme((current) => current === 'light' ? 'dark' : 'light');
  async function vote(optionId) { try { await api(`/poll/${poll.id}/vote`, { method: 'POST', body: JSON.stringify({ optionId }) }, auth.token); setPoll(await api('/poll', {}, auth.token)); } catch (error) { flash(error.message, 'error'); } }
  async function rsvp(id) { try { await api(`/events/${id}/rsvp`, { method: 'POST' }, auth.token); loadDashboard(); } catch (error) { flash(error.message, 'error'); } }
  async function readNotice(id) { try { await api(`/notices/${id}/read`, { method: 'POST' }, auth.token); loadDashboard(); } catch (error) { flash(error.message, 'error'); } }
  const shared = { token: auth.token, flash, user: auth.user };
  let content = <Dashboard data={dashboard} poll={poll} go={setPage} rsvp={rsvp} readNotice={readNotice} vote={vote} />;
  if (page === 'notices') content = <NoticesPage {...shared} />;
  if (page === 'maintenance') content = <MaintenancePage {...shared} />;
  if (page === 'status') content = <BuildingStatusPage {...shared} />;
  if (page === 'services') content = <ServicesPage {...shared} />;
  if (page === 'nearby') content = <NearbyPage {...shared} />;
  if (page === 'charging') content = <ChargingPage {...shared} />;
  if (page === 'bills') content = <BillsPage {...shared} />;
  if (page === 'visitors') content = <VisitorsPage {...shared} />;
  if (page === 'lostfound') content = <LostFoundPage {...shared} />;
  if (page === 'marketplace') content = <MarketplacePage {...shared} />;
  if (page === 'help') content = <HelpPage {...shared} />;
  if (page === 'pets') content = <PetsPage {...shared} />;
  if (page === 'safety') content = <SafetyPage {...shared} />;
  if (page === 'amenities') content = <AmenitiesPage {...shared} />;
  if (page === 'events') content = <EventsPage {...shared} />;
  return <div className="app" data-theme={theme}><Sidebar user={auth.user} page={page} setPage={setPage} theme={theme} toggleTheme={toggleTheme} onLogout={logout} mobileOpen={mobileOpen} closeMobile={() => setMobileOpen(false)} /><main><Topbar page={page} user={auth.user} onMenu={() => setMobileOpen(true)} theme={theme} toggleTheme={toggleTheme} onLogout={logout} /><div className="content">{content}</div></main>{toast && <div className={`toast ${toast.tone}`}><Check size={16} />{toast.message}</div>}</div>;
}

export default function App() {
  const [auth, setAuth] = useState(() => { try { return JSON.parse(localStorage.getItem('nestlink-auth-v2')); } catch { return null; } });
  function authenticated(result) { localStorage.removeItem('nestlink-auth'); localStorage.setItem('nestlink-auth-v2', JSON.stringify(result)); setAuth(result); }
  async function logout() { try { await api('/auth/logout', { method: 'POST' }, auth.token); } catch { /* Local sign-out is still safe. */ } localStorage.removeItem('nestlink-auth-v2'); setAuth(null); }
  if (!auth?.token) return <AuthScreen onAuthenticated={authenticated} />;
  return <BrowserRouter><Routes><Route path="/" element={<Navigate to="/dashboard" replace />} /><Route path="/:page" element={<AppShell auth={auth} logout={logout} />} /><Route path="*" element={<Navigate to="/dashboard" replace />} /></Routes></BrowserRouter>;
}
