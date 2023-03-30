import React, { useState } from "react";
import useLocalStorage from "use-local-storage";
import ConfigForm from "../Components/ConfigForm";
import pkg from "../../package.json";

pkg.api = pkg.apiURL

const Dashboard = (props) => {
  const [token, setToken] = useLocalStorage("token");
  const [id, setID] = useState(null);

  React.useEffect(() => {
    if (props.user.user) {
      setID(props.user.user.id);
    }
  }, [props.user]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    const form = event.target;

    var post = {data: {username: form[0].value,
    password: form[1].value,
  },
  headers: {
    "Content-type": "application/json",
    "x-access-token": token,
  },
};

var reqURL = `${pkg.api}/${form.id}`;

if (form.id === "login") {
  reqURL = `${pkg.api}user/${form.id}`;
}

try {
  const res = await fetch(reqURL, {
    headers: post.headers,
    method: "POST",
    body: JSON.stringify(post.data),
  });
  const data = await res.json();
  alert(data.message);
  if (data.token) {
    setToken(data.token);
  }
  window.location.reload();
} catch (err) {
  console.log(err);
}
};

const editPassword = async (event) => {
  if (id) {
    event.preventDefault();

    const form = event.target;

    const headers = {
      "Content-type": "application/json",
      "x-access-token": token,
    };

    var reqURL = `${pkg.api}user/${id}`;

    try {
      const res = await fetch(reqURL, {
        headers: headers,
        method: "put",
        body: JSON.stringify({ password: form[0].value }),
      });
      const data = await res.json();
      alert(data.message);
    } catch (err) {
      console.log(err);
    }
  }
};

document.title = `Dashboard - ${pkg.nameMaj}`;

return (
  <div className="dashboard">
  {!props.user.success ? (
    <form id="login" onSubmit={handleSubmit}>
    <h1 className="title">Connexion</h1>
    <div className="container-input">
    <input
    type="name"
    name="username"
    placeholder={"Nom d'utilisateur"}
    required
    />
    <input
    type="password"
    name="password"
    placeholder="Mot de passe"
    autoComplete="on"
    required
    />
    </div>
    <div className="container-button">
    <input type="submit" value={"Se connecter"} />
    </div>
    </form>
    ) : (
    <>
    <ConfigForm token={token} />
    <form id="user" onSubmit={editPassword}>
    <h1 className="title">Changer de mot de passe</h1>
    <div className="container-input">
    <input
    type="password"
    placeholder={"Mot de passe"}
    autoComplete="on"
    required
    />
    </div>
    <div className="container-button">
    <input type="submit" value={"Mettre à jour"} />
    </div>
    </form>
    <button
    className="logout"
    onClick={() => setToken("") + window.location.reload()}
    >
    Déconnexion
    </button>
    </>
    )}
    </div>
    );
};

export default Dashboard;
