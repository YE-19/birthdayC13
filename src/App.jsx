
import { Route, Routes } from 'react-router-dom'
import BirthdayCake from './pages/BirthdayCake'
import Home from './pages/Home'
import Letter from './pages/Letter'
import Memories from './pages/Memories'
import MusicPlayer from './components/MusicPlayer'

function App() {
  return (
    <>
      {/* MusicPlayer برا الـ Routes عشان يفضل شغال في كل الصفحات */}
      <MusicPlayer />

      <Routes>
        <Route path='/' element={<Home/>}/>
        <Route path='/BirthdayCake' element={<BirthdayCake />}/>
        <Route path='/letter' element={<Letter />}/>
        <Route path='/memories' element={<Memories />}/>
      </Routes>
    </>
  )
}

export default App
