import React from "react";
import { Link } from "react-router-dom";
import pkg from "../../package.json";

const Notfound = () => {
  document.title = `Page introuvable - ${pkg.nameMaj}`;

  return (
    <div className="notfound" style={{ padding: "48px", textAlign: "center" }}>
      <h1 style={{ marginBottom: "48px", color: "var(--text-primary)" }}>
        Page introuvable.
      </h1>
      <Link
        to="/"
        style={{ color: "var(--interactive)", textDecoration: "none" }}
        onMouseOver={(event) =>
          (event.currentTarget.style.textDecoration = "underline")
        }
        onMouseOut={(event) =>
          (event.currentTarget.style.textDecoration = "none")
        }
      >
        Retour à la page d'accueil.
      </Link>
    </div>
  );
};

export default Notfound;
