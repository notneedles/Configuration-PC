import React from "react";
import { NavLink } from "react-router-dom";
// import useLocalStorage from "use-local-storage";

const Nav = (props) => {
  // const defaultDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

  // const [theme, setTheme] = useLocalStorage(
  //   "theme",
  //   defaultDark ? "dark" : "light"
  // );

  // const switchTheme = () => {
  //   const newTheme = theme === "light" ? "dark" : "light";
  //   setTheme(newTheme);
  // };

  const showMenu = () => {
    let mainNav = document.getElementById("main-menu");
    let navBarToggle = document.getElementById("js-navbar-toggle");
    mainNav.classList.toggle("active");
    let icon = navBarToggle.getElementsByClassName("icon")[0];
    if (icon.textContent === "close") {
      icon.textContent = "menu";
    } else {
      icon.textContent = "close";
    }
  };

  // document.body.setAttribute("data-theme", theme);

  return (
    <header>
      <nav className="navbar">
        <button className="navbar-toggle" id="js-navbar-toggle" onClick={showMenu}>
          <span className="material-symbols-outlined icon">menu</span>
        </button>
        <NavLink to="/" className="logo">
          Configuration-pc.com
        </NavLink>
        <div className="ul-header" id="main-menu">
          <ul className="main-nav" id="js-menu">
            <li>
              <NavLink to="/">Accueil</NavLink>
            </li>
            <li>
              <NavLink to="/search">Recherche</NavLink>
            </li>
            {localStorage.getItem("token") && (
              <li>
                <NavLink to="/dashboard">Dashboard</NavLink>
              </li>
            )}

            <li>
              <a href="https://discord.gg/tpTUYXRx3T" target="_blank" rel="noreferrer">
                Discord
              </a>
            </li>
            <li>
              <NavLink to="/legal">Légal</NavLink>
            </li>
          </ul>
        </div>
      </nav>
    </header>
  );
};

export default Nav;
