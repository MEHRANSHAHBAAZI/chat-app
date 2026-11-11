import { Outlet } from 'react-router-dom'
import Sidebar from '../components/chat/Sidebar'

function MainLayout() {
  return (
    <div className="main-layout">
      <Sidebar />

      <div className="main-content">
        <Outlet />
      </div>
    </div>
  )
}

export default MainLayout
