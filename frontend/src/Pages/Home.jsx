import { Link } from "react-router-dom";
import pkg from "../../package.json";
import Card from "../Components/Card";
import { useFetchProducts } from "../Hooks/FetchProducts.jsx"

const Home = () => {
  const { products, loading } = useFetchProducts();

  const star = (starNum) => {
    const rows = [];

    for (let index = 1; index <= 5 - starNum; index++) {
      rows.push(<span className="star" key={index}>&#9734;</span>);
    }

    for (let index = 1; index <= starNum; index++) {
      rows.push(<span className="star" key={'fill-' + index}>&#9733;</span>);
    }

    return rows;
  };

  document.title = `Accueil - ${pkg.nameMaj}`;

  return (
    <div className="home">
      <div className="home-wrapper">
        <div className="cards-info" >
          <ul>
            <li id="1">
              <img src="/img/home_pc.png" alt="PC" />
              <h2>
                Nous avons créé ce site web pour aider au mieux ceux qui ne s'y
                connaissent pas, ceux qui veulent se faire des cadeaux, ou en
                faire.
              </h2>
            </li>
            <li id="2">
              <h2 className="two">
                Ce site sert à éviter les escrocs qui utilisent leur notoriété
                pour vous arnaquer, ou vous vendre des composants de mauvaise
                qualité ou de mauvais choix; en montant votre propre PC, vous
                économisez entre +100 et +400€, vous aurez de très bons
                composants, et vous saurez ce qu'il y aura à l'intérieur.
              </h2>
              <img src="/img/home_scammer.png" alt="Scam" />
            </li>
            <li id="3">
              <img src="/img/home3.webp" alt="Meilleur qualité" />
              <h2>
                Si les configurations mentionnées ci-dessous ne vous plaisent
                pas, nous vous invitons à rejoindre le{" "}
                <a
                  href="https://discord.gg/8dwgS4X66K"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Discord
                </a>{" "}
                partenaire du site web, et le staff pourra vous faire une
                configuration personnalisée selon tous vos critères.
              </h2>
            </li>
          </ul>
        </div>

        <div className="cards-wrapper" id="pc">
          {loading ? (
            <h1 id="loading">Chargement...</h1>
          ) : products.length === 0 ? (
            <p className="errNotFound pl-64">
              <strong>Aucun produit n'a été trouvée.</strong>
            </p>
          ) : (
            <div className="cards">
              {products.map((card, index) => {
                if (card.selected) {
                  return (
                    <Card key={index} card={card} star={star} />
                  );
                } else {
                  return null;
                }
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Home;
