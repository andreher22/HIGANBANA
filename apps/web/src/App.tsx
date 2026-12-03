import { Route, Routes } from "react-router";
import { Inicio } from "./features/inicio/Inicio";

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Inicio />} />
    </Routes>
  );
}
