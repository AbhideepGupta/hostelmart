import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import { ToastProvider } from "./components/ui/Toast";
import Dashboard from "./pages/Dashboard";
import Home from "./pages/Home";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import PostForm from "./pages/PostForm";
import PostList from "./pages/PostList";
import Register from "./pages/Register";

function App() {
  return (
    <ToastProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/create-post" element={<PostForm />} />
          <Route path="/posts" element={<PostList />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Router>
    </ToastProvider>
  );
}

export default App;
