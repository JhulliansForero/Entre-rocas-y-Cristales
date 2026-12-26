import { Outlet } from 'react-router-dom'
import DemoNotice from '../components/DemoNotice'
import Navbar from '../components/Navbar'

export default function MainLayout() {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-paper)', display: 'flex', flexDirection: 'column' }}>
      <DemoNotice />
      <Navbar />
      <main style={{ flex: 1 }}>
        <Outlet />
      </main>
    </div>
  )
}
