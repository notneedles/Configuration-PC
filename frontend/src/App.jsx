import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import React, { useState } from "react";

import Home from "./Pages/Home";
import NotFound from "./Pages/NotFound";
import Nav from "./Layouts/Nav";
import Dashboard from "./Pages/Dashboard";
import Product from "./Components/Product";
import Legal from "./Pages/Legal";
import useLocalStorage from "use-local-storage";
import pkg from "../package.json";
import Search from "./Pages/Search";

export default function App() {
  const [user, setUser] = useState(false);
  const [token] = useLocalStorage("token");
  const [showButTop, setShowButTop] = useState(false);

  const scrollTop = () => {
    document.body.scrollTop = 0;
    document.documentElement.scrollTop = 0;
  };

  window.onscroll = () => {
    if (
      document.body.scrollTop > 20 ||
      document.documentElement.scrollTop > 20
    ) {
      setShowButTop(true);
    } else {
      setShowButTop(false);
    }
  };

  React.useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;

    fetch(pkg.api + "user/isloggedin", {
      signal,
      headers: { "x-access-token": token },
    })
      .then((res) => res.json())
      .then(setUser)
      .catch((err) => console.log(err));
    return () => controller.abort();
  }, [token]);

  document.title = `${pkg.nameMaj}`;

  return (
    <Router basename="/">
      <React.Fragment>
        <Nav logo={"/logo.png"} user={user} />
        <main className="container">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/legal" element={<Legal />} />
            <Route path="/dashboard" element={<Dashboard user={user} />} />
            <Route path="/search" element={<Search />} />
            <Route path="/item/:id" element={<Product />} />
            <Route path="/*" element={<NotFound />} />
          </Routes>
        </main>
        {showButTop ? (
          <div className="scrollTop" id="scrollTop">
            <button onClick={scrollTop} id="scrollTop-button">
              <span className="material-symbols-rounded">
                keyboard_arrow_up
              </span>
            </button>
          </div>
        ) : null}
      </React.Fragment>
    </Router>
  );
}
