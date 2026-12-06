import './App.css'
import Cse from './components/Cse'
import Navbar from './components/Navbar'
import Footer from './components/Footer'

function App() {

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar></Navbar>
      <main className="flex-1">
        <Cse></Cse>
      </main>
      <Footer></Footer>
    </div>
  )
}

export default App